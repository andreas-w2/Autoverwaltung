import {
  cardStyles,
  escapeHtml,
  applyCardConfig,
  cardGridOptions,
  inputValue,
  loadVehicles,
  errorMessage,
  notifyUpdated,
  numberValue,
  t,
  vehicleDisplayLabel,
  visibleVehicles,
} from "./autodaten-common.js";

const fields = [
  { name: "purchase_date", label: "purchase_date", type: "date" },
  { name: "sale_date", label: "sale_date", type: "date" },
  { name: "purchase_km", label: "purchase_km", type: "number" },
  { name: "sale_km", label: "sale_km", type: "number" },
  { name: "license_plate", label: "license_plate", type: "text" },
  { name: "holder", label: "holder", type: "text" },
  { name: "manufacturer", label: "manufacturer", type: "text" },
  { name: "model", label: "model", type: "text" },
  { name: "model_year", label: "model_year", type: "number", step: "1" },
  { name: "fin", label: "fin", type: "text" },
  { name: "fuel", label: "fuel", type: "text" },
  { name: "image", label: "image", type: "text" },
];

const vehicleStyles = `
  .autodaten-vehicle-image { display: block; max-width: 280px; max-height: 180px; margin: 8px 0 12px; border-radius: 6px; object-fit: cover; }
`;

function safeImageSource(value) {
  if (typeof value !== "string" || !value) return "";
  if (/^https?:\/\//i.test(value) || value.startsWith("/")) return value;
  if (/^data:image\/(png|jpeg|jpg|gif|webp);base64,/i.test(value)) return value;
  return "";
}

class AutoDatenFahrzeugeCard extends HTMLElement {
  constructor() {
    super();
    this._vehicles = [];
    this._selectedId = "new";
    this._selectionInitialized = false;
    this._showArchived = false;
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
    return 6;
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
      if (!this._selectionInitialized) {
        this._selectionInitialized = true;
        this._selectedId = "new";
      }
      this._ensureSelection();
      this._render();
    } catch (error) {
      this._render();
      this._showStatus(errorMessage(this._hass, error), true);
    }
  }

  _visibleVehicles() {
    return visibleVehicles(this._vehicles, this._showArchived);
  }

  _ensureSelection() {
    if (this._selectedId !== "new" && !this._selectedVehicle()) {
      const first = this._visibleVehicles()[0];
      this._selectedId = first ? String(first.id) : "new";
    }
  }

  _selectedVehicle() {
    return this._visibleVehicles().find((vehicle) => String(vehicle.id) === String(this._selectedId));
  }

  _render() {
    if (!this._hass) return;
    const selected = this._selectedVehicle();
    const values = selected || {};
    const options = [
      `<option value="new" ${this._selectedId === "new" ? "selected" : ""}>${escapeHtml(t(this._hass, "new_vehicle"))}</option>`,
      ...this._visibleVehicles().map((vehicle) => `
        <option value="${vehicle.id}" ${String(vehicle.id) === String(this._selectedId) ? "selected" : ""}>
          ${escapeHtml(vehicleDisplayLabel(this._hass, vehicle))}
        </option>`),
    ].join("");
    const formFields = fields.map((field) => `
      <div class="autodaten-field">
        <label for="autodaten-${field.name}">${escapeHtml(t(this._hass, field.label))}</label>
        <input id="autodaten-${field.name}" name="${field.name}" type="${field.type}"
          ${field.step ? `step="${field.step}"` : field.type === "number" ? 'step="any"' : ""}
          value="${escapeHtml(inputValue(values[field.name]))}">
      </div>`).join("");
    const title = this._config?.title || t(this._hass, "vehicles_title");
    const statusClass = this._status.error ? "autodaten-status autodaten-status-error" : "autodaten-status";
    const deleteButtons = selected ? `
      <button class="autodaten-danger" id="autodaten-delete-vehicle" type="button">${escapeHtml(t(this._hass, "delete"))}</button>
      ${selected.record_count > 0 ? `<button class="autodaten-danger" id="autodaten-delete-vehicle-records" type="button">${escapeHtml(t(this._hass, "delete_with_records"))}</button>` : ""}` : "";
    this.innerHTML = `
      <style>${cardStyles}${vehicleStyles}</style>
      <div class="autodaten-card">
        <div class="autodaten-header"><h2>${escapeHtml(title)}</h2></div>
        <div class="autodaten-toolbar">
          <div class="autodaten-field">
            <label for="autodaten-vehicle-select">${escapeHtml(t(this._hass, "select_vehicle"))}</label>
            <select id="autodaten-vehicle-select" class="autodaten-select">${options}</select>
          </div>
          <label class="autodaten-checkbox">
            <input id="autodaten-show-archived" type="checkbox" ${this._showArchived ? "checked" : ""}>
            ${escapeHtml(t(this._hass, "show_archived"))}
          </label>
        </div>
        ${this._visibleVehicles().length === 0 ? `<div class="autodaten-empty">${escapeHtml(t(this._hass, "no_vehicles"))}</div>` : ""}
        <img id="autodaten-vehicle-preview" class="autodaten-vehicle-image" ${safeImageSource(values.image) ? `src="${escapeHtml(safeImageSource(values.image))}"` : "hidden"} alt="${escapeHtml(selected ? vehicleDisplayLabel(this._hass, selected) : t(this._hass, "vehicle"))}">
        <form id="autodaten-vehicle-form" class="autodaten-form">
          ${formFields}
          <div class="autodaten-field">
            <label for="autodaten-image-upload">${escapeHtml(t(this._hass, "image_upload"))}</label>
            <input id="autodaten-image-upload" type="file" accept="image/png,image/jpeg,image/gif,image/webp">
          </div>
          <div class="autodaten-field">
            <label class="autodaten-checkbox">
              <input name="archived" type="checkbox" ${values.archived ? "checked" : ""}>
              ${escapeHtml(t(this._hass, "archived"))}
            </label>
          </div>
          <div class="autodaten-actions">
            <button class="autodaten-primary" type="submit">${escapeHtml(t(this._hass, "save"))}</button>
            ${deleteButtons}
          </div>
        </form>
        <div class="${statusClass}" role="status">${escapeHtml(this._status.message)}</div>
      </div>`;
    this._bindEvents();
  }

  _bindEvents() {
    this.querySelector("#autodaten-vehicle-select")?.addEventListener("change", (event) => {
      this._selectedId = event.target.value;
      this._status = { message: "", error: false };
      this._render();
    });
    this.querySelector("#autodaten-show-archived")?.addEventListener("change", (event) => {
      this._showArchived = event.target.checked;
      this._ensureSelection();
      this._render();
    });
    this.querySelector("#autodaten-vehicle-form")?.addEventListener("submit", (event) => {
      event.preventDefault();
      this._save();
    });
    this.querySelector("#autodaten-delete-vehicle")?.addEventListener("click", () => this._delete());
    this.querySelector("#autodaten-delete-vehicle-records")?.addEventListener("click", () => this._delete(true));
    this.querySelector('[name="image"]')?.addEventListener("input", (event) => this._updateVehiclePreview(event.target.value));
    this.querySelector("#autodaten-image-upload")?.addEventListener("change", (event) => this._uploadImage(event));
  }

  _updateVehiclePreview(source) {
    const preview = this.querySelector("#autodaten-vehicle-preview");
    if (!preview) return;
    const safeSource = safeImageSource(source);
    if (safeSource) {
      preview.src = safeSource;
      preview.hidden = false;
    } else {
      preview.hidden = true;
      preview.removeAttribute("src");
    }
  }

  _uploadImage(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      this._showStatus(t(this._hass, "image_too_large"), true);
      event.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const input = this.querySelector('[name="image"]');
      if (input) input.value = reader.result;
      this._updateVehiclePreview(reader.result);
    };
    reader.onerror = () => this._showStatus(t(this._hass, "error"), true);
    reader.readAsDataURL(file);
  }

  _formData() {
    const data = {};
    for (const field of fields) {
      const element = this.querySelector(`[name="${field.name}"]`);
      data[field.name] = field.type === "number" ? numberValue(element.value) : element.value.trim() || null;
    }
    data.archived = this.querySelector('[name="archived"]').checked;
    return data;
  }

  async _save() {
    const selected = this._selectedVehicle();
    const payload = this._formData();
    if (selected) payload.vehicle_id = selected.id;
    try {
      const saved = await this._hass.callWS({
        type: selected ? "autodaten/vehicle_update" : "autodaten/vehicle_create",
        ...payload,
      });
      this._selectedId = String(saved.id);
      this._selectionInitialized = true;
      this._showStatus(t(this._hass, "saved"));
      notifyUpdated(this);
      await this._load();
    } catch (error) {
      this._showStatus(errorMessage(this._hass, error), true);
    }
  }

  async _delete(deleteRecords = false) {
    const selected = this._selectedVehicle();
    if (!selected) return;
    const message = deleteRecords
      ? t(this._hass, "confirm_delete_records_final")
      : selected.record_count > 0
        ? t(this._hass, "confirm_delete_with_records")
        : t(this._hass, "confirm_delete");
    if (!window.confirm(message)) return;
    try {
      const result = await this._hass.callWS({
        type: "autodaten/vehicle_delete",
        vehicle_id: selected.id,
        confirm: true,
        delete_records: deleteRecords,
      });
      this._selectedId = "new";
      const statusKey = result.action === "archived"
        ? "archived_vehicle"
        : result.action === "deleted_with_records"
          ? "deleted_with_records"
          : "deleted";
      this._showStatus(t(this._hass, statusKey));
      notifyUpdated(this);
      await this._load();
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

customElements.define("autodaten-fahrzeuge-card", AutoDatenFahrzeugeCard);
window.customCards = window.customCards || [];
window.customCards.push({
  type: "autodaten-fahrzeuge-card",
  name: "Autodaten: Fahrzeuge",
  description: "Verwaltung der Kraftfahrzeuge",
});
