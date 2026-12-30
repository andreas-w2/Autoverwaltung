import {
  cardStyles,
  categories,
  categoryLabel,
  displayValue,
  downloadCsv,
  errorMessage,
  escapeHtml,
  formatCurrency,
  fullWidthGridOptions,
  loadRecords,
  loadVehicles,
  notifyUpdated,
  numberValue,
  t,
  today,
  vehicleDisplayLabel,
  visibleVehicles,
} from "./autodaten-common.js";

class AutoDatenVorgangecard extends HTMLElement {
  constructor() {
    super();
    this._vehicles = [];
    this._records = [];
    this._filters = { vehicle_id: "", category: "", include_archived: false };
    this._showArchived = false;
    this._status = { message: "", error: false };
    this._onUpdated = this._onUpdated.bind(this);
  }

  static getStubConfig() {
    return {};
  }

  setConfig(config) {
    this._config = config || {};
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
    this.style.width = "100%";
    window.addEventListener("autodaten-updated", this._onUpdated);
  }

  disconnectedCallback() {
    window.removeEventListener("autodaten-updated", this._onUpdated);
  }

  getCardSize() {
    return 8;
  }

  getGridOptions() {
    return fullWidthGridOptions();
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
      this._render();
    } catch (error) {
      this._render();
      this._showStatus(errorMessage(this._hass, error), true);
    }
  }

  async _loadRecords() {
    try {
      this._records = await loadRecords(this._hass, this._filters);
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
      <style>${cardStyles}</style>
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
            <button class="autodaten-primary" type="submit">${escapeHtml(t(this._hass, "add_record"))}</button>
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

  _renderRecords() {
    const container = this.querySelector("#autodaten-records");
    if (!container) return;
    if (this._records.length === 0) {
      container.innerHTML = `<div class="autodaten-empty">${escapeHtml(t(this._hass, "no_records"))}</div>`;
      return;
    }
    const rows = this._records.map((record) => `
      <tr>
        <td>${escapeHtml(displayValue(record.date))}<span class="autodaten-record-vehicle">${escapeHtml(record.vehicle_label)}</span></td>
        <td>${escapeHtml(displayValue(record.odometer))}</td>
        <td>${escapeHtml(categoryLabel(this._hass, record.category))}</td>
        <td>${escapeHtml(displayValue(record.dealer))}</td>
        <td>${escapeHtml(displayValue(record.description))}</td>
        <td>${escapeHtml(formatCurrency(this._hass, record.amount))}</td>
        <td>${escapeHtml(displayValue(record.liters))}</td>
        <td>${escapeHtml(formatCurrency(this._hass, record.liter_price))}</td>
        <td>${escapeHtml(displayValue(record.notes))}</td>
      </tr>`).join("");
    container.innerHTML = `
      <div class="autodaten-table-wrap">
        <table class="autodaten-table">
          <thead><tr>
            <th>${escapeHtml(t(this._hass, "date"))}</th>
            <th>${escapeHtml(t(this._hass, "odometer"))}</th>
            <th>${escapeHtml(t(this._hass, "category"))}</th>
            <th>${escapeHtml(t(this._hass, "dealer"))}</th>
            <th>${escapeHtml(t(this._hass, "description"))}</th>
            <th>${escapeHtml(t(this._hass, "amount_eur"))}</th>
            <th>${escapeHtml(t(this._hass, "liters"))}</th>
            <th>${escapeHtml(t(this._hass, "liter_price"))}</th>
            <th>${escapeHtml(t(this._hass, "notes"))}</th>
          </tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>`;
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
    try {
      await this._hass.callWS({
        type: "autodaten/record_create",
        ...this._formData(),
      });
      this._showStatus(t(this._hass, "saved"));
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
  description: "Erfassung, Filter und CSV-Export der Vorgänge",
});
