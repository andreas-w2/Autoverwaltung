import {
  cardStyles,
  categories,
  categoryLabel,
  displayValue,
  downloadCsv,
  errorMessage,
  escapeHtml,
  formatCurrency,
  applyCardConfig,
  cardGridOptions,
  loadRecords,
  loadVehicles,
  notifyUpdated,
  numberValue,
  t,
  today,
  vehicleDisplayLabel,
  visibleVehicles,
} from "./autodaten-common.js";

const pencilIcon = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M13 5l4 4"/></svg>`;
const trashIcon = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="M6 7l1 14h10l1-14"/><path d="M10 11v6M14 11v6"/></svg>`;
const copyIcon = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`;

const sortColumns = [
  { key: "date", label: "date" },
  { key: "odometer", label: "odometer" },
  { key: "category", label: "category" },
  { key: "dealer", label: "dealer" },
  { key: "description", label: "description" },
  { key: "amount", label: "amount_eur" },
  { key: "liters", label: "liters" },
  { key: "liter_price", label: "liter_price" },
  { key: "notes", label: "notes" },
];

const recordStyles = `
  .autodaten-sort-button { padding: 0; border: 0; background: transparent; color: inherit; font: inherit; font-weight: inherit; text-align: left; cursor: pointer; }
  .autodaten-sort-arrow { display: inline-block; margin-left: 4px; font-size: 11px; }
  .autodaten-row-actions { white-space: nowrap; }
  .autodaten-icon-button { display: inline-flex; align-items: center; justify-content: center; min-width: 32px; min-height: 32px; padding: 4px; border: 0; border-radius: 4px; background: transparent; color: var(--primary-color, #03a9f4); cursor: pointer; }
  .autodaten-icon-button:hover { background: var(--secondary-background-color, #eee); }
  .autodaten-delete-record { color: var(--error-color, #b00020); }
  .autodaten-bulk-actions { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; margin: 8px 0; }
  .autodaten-select-cell { width: 36px; text-align: center !important; }
  .autodaten-select-cell input { margin: 0; }
  .autodaten-danger:disabled { opacity: .5; cursor: not-allowed; }
`;

class AutoDatenVorgangecard extends HTMLElement {
  constructor() {
    super();
    this._vehicles = [];
    this._records = [];
    this._filters = { vehicle_id: "", category: "", include_archived: false };
    this._showArchived = false;
    this._sort = { key: "date", direction: "desc" };
    this._editingRecordId = null;
    this._selectedRecordIds = new Set();
    this._status = { message: "", error: false };
    this._onUpdated = this._onUpdated.bind(this);
  }

  static getStubConfig() {
    return {};
  }

  setConfig(config) {
    this._config = config || {};
    applyCardConfig(this, this._config);
  }

  set hass(hass) {
    this._hass = hass;
    if (!this._loadStarted) {
      this._loadStarted = true;
      this._load();
    }
  }

  connectedCallback() {
    this.style.display = "block";
    applyCardConfig(this, this._config);
    window.addEventListener("autodaten-updated", this._onUpdated);
  }

  disconnectedCallback() {
    window.removeEventListener("autodaten-updated", this._onUpdated);
  }

  getCardSize() {
    return 8;
  }

  getGridOptions() {
    return cardGridOptions(this._config);
  }

  _onUpdated(event) {
    if (event.detail?.source !== this) this._load();
  }

  async _load() {
    if (!this._hass) return;
    try {
      this._vehicles = await loadVehicles(this._hass);
      this._ensureVisibleFilter();
      this._records = await loadRecords(this._hass, this._filters);
      this._selectedRecordIds.clear();
      this._render();
    } catch (error) {
      this._render();
      this._showStatus(errorMessage(this._hass, error), true);
    }
  }

  async _loadRecords() {
    try {
      this._records = await loadRecords(this._hass, this._filters);
      this._selectedRecordIds.clear();
      this._renderRecords();
    } catch (error) {
      this._showStatus(errorMessage(this._hass, error), true);
    }
  }

  _visibleVehicles() {
    return visibleVehicles(this._vehicles, this._showArchived);
  }

  _ensureVisibleFilter() {
    if (
      this._filters.vehicle_id &&
      !this._visibleVehicles().some((vehicle) => String(vehicle.id) === String(this._filters.vehicle_id))
    ) {
      this._filters.vehicle_id = "";
    }
  }

  _vehicleOptions(selected, includeAll) {
    const options = [];
    if (includeAll) {
      options.push(`<option value="" ${!selected ? "selected" : ""}>${escapeHtml(t(this._hass, "all_vehicles"))}</option>`);
    } else {
      options.push(`<option value="" ${!selected ? "selected" : ""}>${escapeHtml(t(this._hass, "no_vehicle"))}</option>`);
    }
    options.push(...this._visibleVehicles().map((vehicle) => `
      <option value="${vehicle.id}" ${String(vehicle.id) === String(selected) ? "selected" : ""}>
        ${escapeHtml(vehicleDisplayLabel(this._hass, vehicle))}
      </option>`));
    return options.join("");
  }

  _categoryOptions(selected, includeAll) {
    const options = [];
    options.push(`<option value="" ${!selected ? "selected" : ""}>${escapeHtml(t(this._hass, includeAll ? "all_categories" : "no_category"))}</option>`);
    options.push(...categories.map((category) => `
      <option value="${escapeHtml(category)}" ${selected === category ? "selected" : ""}>
        ${escapeHtml(categoryLabel(this._hass, category))}
      </option>`));
    return options.join("");
  }

  _render() {
    if (!this._hass) return;
    const title = this._config?.title || t(this._hass, "records_title");
    const statusClass = this._status.error ? "autodaten-status autodaten-status-error" : "autodaten-status";
    this.innerHTML = `
      <style>${cardStyles}${recordStyles}</style>
      <div class="autodaten-card">
        <div class="autodaten-header">
          <h2>${escapeHtml(title)}</h2>
          <button class="autodaten-secondary" id="autodaten-export" type="button">${escapeHtml(t(this._hass, "export_csv"))}</button>
        </div>
        <form id="autodaten-record-form" class="autodaten-form">
          <div class="autodaten-field">
            <label for="autodaten-record-vehicle">${escapeHtml(t(this._hass, "vehicle"))}</label>
            <select id="autodaten-record-vehicle" name="vehicle_id">${this._vehicleOptions("", false)}</select>
          </div>
          <div class="autodaten-field">
            <label for="autodaten-record-date">${escapeHtml(t(this._hass, "date"))}</label>
            <input id="autodaten-record-date" name="date" type="date" value="${today()}">
          </div>
          <div class="autodaten-field">
            <label for="autodaten-record-odometer">${escapeHtml(t(this._hass, "odometer"))}</label>
            <input id="autodaten-record-odometer" name="odometer" type="number" step="any">
          </div>
          <div class="autodaten-field">
            <label for="autodaten-record-category">${escapeHtml(t(this._hass, "category"))}</label>
            <select id="autodaten-record-category" name="category">${this._categoryOptions("", false)}</select>
          </div>
          <div class="autodaten-field">
            <label for="autodaten-record-dealer">${escapeHtml(t(this._hass, "dealer"))}</label>
            <input id="autodaten-record-dealer" name="dealer" type="text">
          </div>
          <div class="autodaten-field">
            <label for="autodaten-record-description">${escapeHtml(t(this._hass, "description"))}</label>
            <input id="autodaten-record-description" name="description" type="text">
          </div>
          <div class="autodaten-field">
            <label for="autodaten-record-amount">${escapeHtml(t(this._hass, "amount_eur"))}</label>
            <input id="autodaten-record-amount" name="amount" type="number" step="any">
          </div>
          <div class="autodaten-field">
            <label for="autodaten-record-liters">${escapeHtml(t(this._hass, "liters"))}</label>
            <input id="autodaten-record-liters" name="liters" type="number" step="any">
          </div>
          <div class="autodaten-field">
            <label for="autodaten-record-notes">${escapeHtml(t(this._hass, "notes"))}</label>
            <input id="autodaten-record-notes" name="notes" type="text">
          </div>
          <div class="autodaten-actions">
            <button id="autodaten-record-submit" class="autodaten-primary" type="submit">${escapeHtml(t(this._hass, "add_record"))}</button>
            <button id="autodaten-cancel-edit" class="autodaten-secondary" type="button" hidden>${escapeHtml(t(this._hass, "cancel"))}</button>
          </div>
        </form>
        <div class="autodaten-filters">
          <div class="autodaten-filter">
            <label for="autodaten-filter-vehicle">${escapeHtml(t(this._hass, "filter_vehicle"))}</label>
            <select id="autodaten-filter-vehicle">${this._vehicleOptions(this._filters.vehicle_id, true)}</select>
          </div>
          <div class="autodaten-filter">
            <label for="autodaten-filter-category">${escapeHtml(t(this._hass, "filter_category"))}</label>
            <select id="autodaten-filter-category">${this._categoryOptions(this._filters.category, true)}</select>
          </div>
          <label class="autodaten-checkbox">
            <input id="autodaten-show-archived" type="checkbox" ${this._showArchived ? "checked" : ""}>
            ${escapeHtml(t(this._hass, "show_archived"))}
          </label>
        </div>
        <div id="autodaten-records"></div>
        <div class="${statusClass}" role="status">${escapeHtml(this._status.message)}</div>
      </div>`;
    this._bindEvents();
    this._renderRecords();
  }

  _bindEvents() {
    this.querySelector("#autodaten-record-form")?.addEventListener("submit", (event) => {
      event.preventDefault();
      this._save();
    });
    this.querySelector("#autodaten-cancel-edit")?.addEventListener("click", () => this._resetForm());
    this.querySelector("#autodaten-export")?.addEventListener("click", () => this._export());
    this.querySelector("#autodaten-show-archived")?.addEventListener("change", (event) => {
      this._showArchived = event.target.checked;
      this._filters.include_archived = this._showArchived;
      this._ensureVisibleFilter();
      this._load();
    });
    this.querySelector("#autodaten-filter-vehicle")?.addEventListener("change", (event) => {
      this._filters.vehicle_id = event.target.value ? Number(event.target.value) : "";
      this._loadRecords();
    });
    this.querySelector("#autodaten-filter-category")?.addEventListener("change", (event) => {
      this._filters.category = event.target.value;
      this._loadRecords();
    });
  }

  _sortHeader(key, label) {
    const active = this._sort.key === key;
    const arrow = active ? (this._sort.direction === "asc" ? "▲" : "▼") : "↕";
    return `<th><button type="button" class="autodaten-sort-button" data-sort="${key}">${escapeHtml(label)} <span class="autodaten-sort-arrow" aria-hidden="true">${arrow}</span></button></th>`;
  }

  _sortedRecords() {
    const { key, direction } = this._sort;
    const isEmpty = (value) => value === null || value === undefined || value === "";
    return [...this._records].sort((a, b) => {
      const aValue = key === "category" ? categoryLabel(this._hass, a[key]) : a[key];
      const bValue = key === "category" ? categoryLabel(this._hass, b[key]) : b[key];
      if (isEmpty(aValue) && isEmpty(bValue)) return 0;
      if (isEmpty(aValue)) return 1;
      if (isEmpty(bValue)) return -1;
      const comparison = typeof aValue === "number" && typeof bValue === "number"
        ? aValue - bValue
        : String(aValue).localeCompare(String(bValue), undefined, { numeric: true, sensitivity: "base" });
      return direction === "asc" ? comparison : -comparison;
    });
  }

  _changeSort(key) {
    if (this._sort.key === key) {
      this._sort.direction = this._sort.direction === "asc" ? "desc" : "asc";
    } else {
      this._sort = { key, direction: "asc" };
    }
    this._renderRecords();
  }

  _pruneSelection() {
    const recordIds = new Set(this._records.map((record) => String(record.id)));
    for (const id of [...this._selectedRecordIds]) {
      if (!recordIds.has(id)) this._selectedRecordIds.delete(id);
    }
  }

  _renderRecords() {
    const container = this.querySelector("#autodaten-records");
    if (!container) return;
    this._pruneSelection();
    const records = this._sortedRecords();
    if (records.length === 0) {
      this._selectedRecordIds.clear();
      container.innerHTML = `<div class="autodaten-empty">${escapeHtml(t(this._hass, "no_records"))}</div>`;
      return;
    }
    const selectedCount = records.filter((record) => this._selectedRecordIds.has(String(record.id))).length;
    const allSelected = selectedCount === records.length;
    const someSelected = selectedCount > 0 && !allSelected;
    const rows = records.map((record) => `
      <tr>
        <td class="autodaten-select-cell"><input type="checkbox" data-record-select="${record.id}" ${this._selectedRecordIds.has(String(record.id)) ? "checked" : ""} aria-label="${escapeHtml(t(this._hass, "select_record"))}"></td>
        <td>${escapeHtml(displayValue(record.date))}<span class="autodaten-record-vehicle">${escapeHtml(record.vehicle_label)}</span></td>
        <td>${escapeHtml(displayValue(record.odometer))}</td>
        <td>${escapeHtml(categoryLabel(this._hass, record.category))}</td>
        <td>${escapeHtml(displayValue(record.dealer))}</td>
        <td>${escapeHtml(displayValue(record.description))}</td>
        <td>${escapeHtml(formatCurrency(this._hass, record.amount))}</td>
        <td>${escapeHtml(displayValue(record.liters))}</td>
        <td>${escapeHtml(formatCurrency(this._hass, record.liter_price))}</td>
        <td>${escapeHtml(displayValue(record.notes))}</td>
        <td class="autodaten-row-actions">
          <button type="button" class="autodaten-icon-button autodaten-copy-record" data-record-action="copy" data-record-id="${record.id}" title="${escapeHtml(t(this._hass, "copy_record"))}" aria-label="${escapeHtml(t(this._hass, "copy_record"))}">${copyIcon}</button>
          <button type="button" class="autodaten-icon-button autodaten-edit-record" data-record-action="edit" data-record-id="${record.id}" title="${escapeHtml(t(this._hass, "edit"))}" aria-label="${escapeHtml(t(this._hass, "edit"))}">${pencilIcon}</button>
          <button type="button" class="autodaten-icon-button autodaten-delete-record" data-record-action="delete" data-record-id="${record.id}" title="${escapeHtml(t(this._hass, "delete"))}" aria-label="${escapeHtml(t(this._hass, "delete"))}">${trashIcon}</button>
        </td>
      </tr>`).join("");
    const headers = sortColumns.map((column) => this._sortHeader(column.key, t(this._hass, column.label))).join("");
    container.innerHTML = `
      <div class="autodaten-bulk-actions">
        <span>${escapeHtml(t(this._hass, "selected_records", { count: selectedCount }))}</span>
        <button class="autodaten-danger" id="autodaten-delete-selected" type="button" ${selectedCount === 0 ? "disabled" : ""}>${escapeHtml(t(this._hass, "delete_selected"))}</button>
      </div>
      <div class="autodaten-table-wrap">
        <table class="autodaten-table">
          <thead><tr><th class="autodaten-select-cell"><input id="autodaten-select-all" type="checkbox" ${allSelected ? "checked" : ""} aria-label="${escapeHtml(t(this._hass, "select_all"))}"></th>${headers}<th>${escapeHtml(t(this._hass, "actions"))}</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>`;
    const selectAll = container.querySelector("#autodaten-select-all");
    if (selectAll) selectAll.indeterminate = someSelected;
    this._bindRecordActions();
  }

  _bindRecordActions() {
    this.querySelectorAll("[data-sort]").forEach((button) => {
      button.addEventListener("click", () => this._changeSort(button.dataset.sort));
    });
    this.querySelector("#autodaten-select-all")?.addEventListener("change", (event) => {
      for (const record of this._records) {
        if (event.target.checked) {
          this._selectedRecordIds.add(String(record.id));
        } else {
          this._selectedRecordIds.delete(String(record.id));
        }
      }
      this._renderRecords();
    });
    this.querySelectorAll("[data-record-select]").forEach((checkbox) => {
      checkbox.addEventListener("change", (event) => {
        const id = event.target.dataset.recordSelect;
        if (event.target.checked) {
          this._selectedRecordIds.add(id);
        } else {
          this._selectedRecordIds.delete(id);
        }
        this._renderRecords();
      });
    });
    this.querySelector("#autodaten-delete-selected")?.addEventListener("click", () => this._deleteSelected());
    this.querySelectorAll("[data-record-action]").forEach((button) => {
      button.addEventListener("click", () => {
        const record = this._records.find((item) => String(item.id) === button.dataset.recordId);
        if (!record) return;
        if (button.dataset.recordAction === "edit") {
          this._editRecord(record);
        } else if (button.dataset.recordAction === "copy") {
          this._copyRecord(record);
        } else {
          this._deleteRecord(record);
        }
      });
    });
  }

  _editRecord(record, copy = false) {
    this._editingRecordId = copy ? null : record.id;
    const form = this.querySelector("#autodaten-record-form");
    const values = {
      vehicle_id: record.vehicle_id,
      date: record.date,
      odometer: record.odometer,
      category: record.category,
      dealer: record.dealer,
      description: record.description,
      amount: record.amount,
      liters: record.liters,
      notes: record.notes,
    };
    for (const [name, value] of Object.entries(values)) {
      const element = form.elements.namedItem(name);
      if (element) element.value = value ?? "";
    }
    const submit = this.querySelector("#autodaten-record-submit");
    if (submit) submit.textContent = t(this._hass, copy ? "add_record" : "save");
    const cancel = this.querySelector("#autodaten-cancel-edit");
    if (cancel) cancel.hidden = false;
    if (copy) this._showStatus(t(this._hass, "copied_to_form"));
    form.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  _copyRecord(record) {
    this._editRecord(record, true);
  }

  _resetForm() {
    this._editingRecordId = null;
    const form = this.querySelector("#autodaten-record-form");
    if (form) {
      form.reset();
      form.elements.namedItem("date").value = today();
    }
    const submit = this.querySelector("#autodaten-record-submit");
    if (submit) submit.textContent = t(this._hass, "add_record");
    const cancel = this.querySelector("#autodaten-cancel-edit");
    if (cancel) cancel.hidden = true;
  }

  _formData() {
    const form = this.querySelector("#autodaten-record-form");
    const value = (name) => form.elements.namedItem(name).value;
    const text = (name) => value(name).trim() || null;
    return {
      vehicle_id: numberValue(value("vehicle_id")),
      date: text("date"),
      odometer: numberValue(value("odometer")),
      category: text("category"),
      dealer: text("dealer"),
      description: text("description"),
      amount: numberValue(value("amount")),
      liters: numberValue(value("liters")),
      notes: text("notes"),
    };
  }

  async _save() {
    const editingId = this._editingRecordId;
    const payload = this._formData();
    try {
      if (editingId) {
        await this._hass.callWS({
          type: "autodaten/record_update",
          record_id: editingId,
          ...payload,
        });
      } else {
        await this._hass.callWS({
          type: "autodaten/record_create",
          ...payload,
        });
      }
      this._editingRecordId = null;
      this._showStatus(t(this._hass, "saved"));
      notifyUpdated(this);
      await this._load();
    } catch (error) {
      this._showStatus(errorMessage(this._hass, error), true);
    }
  }

  async _deleteRecord(record) {
    if (!window.confirm(t(this._hass, "confirm_delete_record"))) return;
    try {
      await this._hass.callWS({
        type: "autodaten/record_delete",
        record_id: record.id,
        confirm: true,
      });
      if (this._editingRecordId === record.id) this._resetForm();
      this._showStatus(t(this._hass, "deleted_record"));
      notifyUpdated(this);
      await this._load();
    } catch (error) {
      this._showStatus(errorMessage(this._hass, error), true);
    }
  }

  async _deleteSelected() {
    const ids = this._records
      .filter((record) => this._selectedRecordIds.has(String(record.id)))
      .map((record) => record.id);
    if (ids.length === 0) return;
    if (!window.confirm(t(this._hass, "confirm_delete_records", { count: ids.length }))) return;
    try {
      const result = await this._hass.callWS({
        type: "autodaten/records_delete",
        record_ids: ids,
        confirm: true,
      });
      if (ids.some((id) => String(id) === String(this._editingRecordId))) this._resetForm();
      this._selectedRecordIds.clear();
      this._showStatus(t(this._hass, "deleted_records", { count: result.record_count ?? ids.length }));
      notifyUpdated(this);
      await this._load();
    } catch (error) {
      this._showStatus(errorMessage(this._hass, error), true);
    }
  }

  async _export() {
    try {
      const result = await this._hass.callWS({
        type: "autodaten/export_csv",
        vehicle_id: this._filters.vehicle_id || null,
        category: this._filters.category || null,
        include_archived: this._showArchived,
      });
      downloadCsv(result.filename, result.content, result.content_type);
      this._showStatus(t(this._hass, "export_started"));
    } catch (error) {
      this._showStatus(errorMessage(this._hass, error), true);
    }
  }

  _showStatus(message, error = false) {
    this._status = { message, error };
    const element = this.querySelector(".autodaten-status");
    if (element) {
      element.textContent = message;
      element.className = error ? "autodaten-status autodaten-status-error" : "autodaten-status";
    }
  }
}

customElements.define("autodaten-vorgangecard", AutoDatenVorgangecard);
window.customCards = window.customCards || [];
window.customCards.push({
  type: "autodaten-vorgangecard",
  name: "Autodaten: Vorgänge",
  description: "Erfassung, Filter, Sortierung, Kopieren, Einzel- und Stapel-Löschen sowie CSV-Export",
});
