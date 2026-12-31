export const categories = [
  "Kauf",
  "Verkauf",
  "Wartung",
  "Tanken",
  "Versicherung",
  "Steuer",
  "Reparatur",
  "TÜV",
  "Zubehör",
  "Sonstiges",
];

const categoryKeys = {
  Kauf: "purchase",
  Verkauf: "sale",
  Wartung: "maintenance",
  Tanken: "refueling",
  Versicherung: "insurance",
  Steuer: "tax",
  Reparatur: "repair",
  TÜV: "tuv",
  Zubehör: "accessories",
  Sonstiges: "other",
};

const translations = {
  de: {
    vehicles_title: "Fahrzeuge",
    records_title: "Vorgänge",
    statistics_title: "Statistiken",
    period_from: "Von",
    period_to: "Bis",
    chart_type: "Diagramm",
    chart_bar: "Säulendiagramm",
    chart_line: "Liniendiagramm",
    chart_pie: "Tortendiagramm",
    no_chart_data: "Keine Daten für diese Auswahl.",
    no_positive_amounts: "Keine positiven Beträge für das Tortendiagramm.",
    no_dated_records: "Keine datierten Vorgänge für das Liniendiagramm.",
    negative_amounts_note: "Negative Beträge werden im Tortendiagramm nicht als Anteil dargestellt.",
    undated_excluded: "{count} Vorgänge ohne Datum sind im Liniendiagramm nicht enthalten.",
    new_vehicle: "Neues Fahrzeug",
    select_vehicle: "Fahrzeug auswählen",
    no_vehicle: "Kein Fahrzeug",
    all_vehicles: "Alle Fahrzeuge",
    all_categories: "Alle Kategorien",
    save: "Speichern",
    delete: "Löschen",
    edit: "Bearbeiten",
    cancel: "Abbrechen",
    actions: "Aktionen",
    confirm_delete_record: "Vorgang wirklich löschen?",
    deleted_record: "Vorgang gelöscht.",
    copy: "Kopieren",
    copy_record: "Vorgang kopieren",
    copied_to_form: "Vorgang in das Formular kopiert. Speichern erzeugt einen neuen Eintrag.",
    select_record: "Vorgang markieren",
    select_all: "Alle markieren",
    selected_records: "{count} Vorgänge markiert",
    delete_selected: "Markierte löschen",
    confirm_delete_records: "{count} markierte Vorgänge wirklich endgültig löschen?",
    deleted_records: "{count} Vorgänge gelöscht.",
    add_record: "Eintrag speichern",
    export_csv: "CSV exportieren",
    filter_vehicle: "Fahrzeug filtern",
    filter_category: "Kategorie filtern",
    purchase_date: "Kaufdatum",
    sale_date: "Verkaufdatum",
    purchase_km: "KM-Stand bei Kauf",
    sale_km: "KM-Stand bei Verkauf",
    license_plate: "Kennzeichen",
    holder: "Halter",
    manufacturer: "Hersteller",
    model: "Modell",
    model_year: "Baujahr",
    fin: "FIN",
    fuel: "Kraftstoff",
    archived: "Archiviert",
    show_archived: "Archivierte anzeigen",
    image: "Bild-URL",
    image_upload: "Bild hochladen (max. 2 MB)",
    image_too_large: "Das Bild ist größer als 2 MB.",
    delete_with_records: "Fahrzeug und Vorgänge löschen",
    confirm_delete_records_final: "Fahrzeug und alle zugehörigen Vorgänge endgültig löschen? Dies kann nicht rückgängig gemacht werden.",
    deleted_with_records: "Fahrzeug und zugehörige Vorgänge gelöscht.",
    date: "Datum",
    odometer: "KM-Stand",
    category: "Kategorie",
    no_category: "Keine Kategorie",
    dealer: "Händler",
    description: "Vorgang",
    amount: "Betrag",
    amount_eur: "Betrag (EUR)",
    liters: "Liter",
    liter_price: "Literpreis (EUR)",
    notes: "Zusatzinfo",
    vehicle: "Fahrzeug",
    records: "Vorgänge",
    no_vehicles: "Keine Fahrzeuge vorhanden.",
    no_records: "Keine Einträge vorhanden.",
    loading: "Lade …",
    saved: "Gespeichert.",
    deleted: "Fahrzeug gelöscht.",
    archived_vehicle: "Fahrzeug archiviert.",
    export_started: "CSV-Download wurde gestartet.",
    confirm_delete: "Fahrzeug wirklich löschen?",
    confirm_delete_with_records: "Das Fahrzeug hat Vorgänge und wird archiviert. Fortfahren?",
    error: "Fehler",
    category_purchase: "Kauf",
    category_sale: "Verkauf",
    category_maintenance: "Wartung",
    category_refueling: "Tanken",
    category_insurance: "Versicherung",
    category_tax: "Steuer",
    category_repair: "Reparatur",
    category_tuv: "TÜV",
    category_accessories: "Zubehör",
    category_other: "Sonstiges",
  },
  en: {
    vehicles_title: "Vehicles",
    records_title: "Transactions",
    statistics_title: "Statistics",
    period_from: "From",
    period_to: "To",
    chart_type: "Chart",
    chart_bar: "Bar chart",
    chart_line: "Line chart",
    chart_pie: "Pie chart",
    no_chart_data: "No data for this selection.",
    no_positive_amounts: "No positive amounts for the pie chart.",
    no_dated_records: "No dated transactions for the line chart.",
    negative_amounts_note: "Negative amounts are not shown as shares in the pie chart.",
    undated_excluded: "{count} transactions without a date are not included in the line chart.",
    new_vehicle: "New vehicle",
    select_vehicle: "Select vehicle",
    no_vehicle: "No vehicle",
    all_vehicles: "All vehicles",
    all_categories: "All categories",
    save: "Save",
    delete: "Delete",
    edit: "Edit",
    cancel: "Cancel",
    actions: "Actions",
    confirm_delete_record: "Delete this transaction?",
    deleted_record: "Transaction deleted.",
    copy: "Copy",
    copy_record: "Copy transaction",
    copied_to_form: "Transaction copied to the form. Saving creates a new entry.",
    select_record: "Select transaction",
    select_all: "Select all",
    selected_records: "{count} transactions selected",
    delete_selected: "Delete selected",
    confirm_delete_records: "Permanently delete {count} selected transactions?",
    deleted_records: "{count} transactions deleted.",
    add_record: "Save entry",
    export_csv: "Export CSV",
    filter_vehicle: "Filter by vehicle",
    filter_category: "Filter by category",
    purchase_date: "Purchase date",
    sale_date: "Sale date",
    purchase_km: "Odometer at purchase",
    sale_km: "Odometer at sale",
    license_plate: "License plate",
    holder: "Owner",
    manufacturer: "Manufacturer",
    model: "Model",
    model_year: "Model year",
    fin: "VIN",
    fuel: "Fuel",
    archived: "Archived",
    show_archived: "Show archived",
    image: "Image URL",
    image_upload: "Upload image (max. 2 MB)",
    image_too_large: "The image is larger than 2 MB.",
    delete_with_records: "Delete vehicle and transactions",
    confirm_delete_records_final: "Permanently delete the vehicle and all associated transactions? This cannot be undone.",
    deleted_with_records: "Vehicle and associated transactions deleted.",
    date: "Date",
    odometer: "Odometer",
    category: "Category",
    no_category: "No category",
    dealer: "Dealer",
    description: "Transaction",
    amount: "Amount",
    amount_eur: "Amount (EUR)",
    liters: "Liters",
    liter_price: "Liter price (EUR)",
    notes: "Additional info",
    vehicle: "Vehicle",
    records: "Transactions",
    no_vehicles: "No vehicles available.",
    no_records: "No entries available.",
    loading: "Loading …",
    saved: "Saved.",
    deleted: "Vehicle deleted.",
    archived_vehicle: "Vehicle archived.",
    export_started: "CSV download started.",
    confirm_delete: "Delete this vehicle?",
    confirm_delete_with_records: "This vehicle has transactions and will be archived. Continue?",
    error: "Error",
    category_purchase: "Purchase",
    category_sale: "Sale",
    category_maintenance: "Maintenance",
    category_refueling: "Refueling",
    category_insurance: "Insurance",
    category_tax: "Tax",
    category_repair: "Repair",
    category_tuv: "TÜV",
    category_accessories: "Accessories",
    category_other: "Other",
  },
};

export function language(hass) {
  const value = hass?.language || hass?.locale?.language || "de";
  const lang = String(value).toLowerCase().split("-")[0];
  return translations[lang] ? lang : "de";
}

export function t(hass, key, variables = {}) {
  const lang = language(hass);
  let value = translations[lang]?.[key] || translations.de[key] || key;
  for (const [name, replacement] of Object.entries(variables)) {
    value = value.replaceAll(`{${name}}`, String(replacement));
  }
  return value;
}

export function categoryLabel(hass, category) {
  if (!category) return "";
  return t(hass, `category_${categoryKeys[category] || "other"}`);
}

export function vehicleLabel(vehicle) {
  if (!vehicle) return "";
  if (vehicle.license_plate) return vehicle.license_plate;
  const label = [vehicle.manufacturer, vehicle.model].filter(Boolean).join(" ");
  return label || `#${vehicle.id}`;
}

export function vehicleDisplayLabel(hass, vehicle) {
  const label = vehicleLabel(vehicle);
  return vehicle.archived ? `${label} (${t(hass, "archived")})` : label;
}

export function visibleVehicles(vehicles, showArchived) {
  return vehicles.filter((vehicle) => showArchived || !vehicle.archived);
}

export function formatCurrency(hass, value) {
  if (value === null || value === undefined || value === "") return "";
  const amount = Number(value);
  if (!Number.isFinite(amount)) return String(value);
  return new Intl.NumberFormat(language(hass), {
    style: "currency",
    currency: "EUR",
  }).format(amount);
}

export function fullWidthGridOptions() {
  return { columns: "full", rows: "auto" };
}

export function applyCardConfig(card, config = {}) {
  const background = config.background_color ?? config.backgroundColor;
  if (background) {
    card.style.setProperty("--autodaten-background", background);
    card.style.backgroundColor = background;
  } else {
    card.style.removeProperty("--autodaten-background");
    card.style.removeProperty("background-color");
  }
  const width = config.width ?? config.card_width ?? "100%";
  card.style.width = width === "full" ? "100%" : String(width);
}

export function cardGridOptions(config = {}) {
  const columns = config.grid_columns ?? config.gridColumns;
  if (columns !== undefined && columns !== null && columns !== "") {
    return { columns, rows: "auto" };
  }
  const width = config.width ?? config.card_width;
  if (typeof width === "string" && width.endsWith("%")) {
    const percent = Number.parseFloat(width);
    if (percent > 0 && percent < 100) {
      return {
        columns: Math.max(1, Math.min(12, Math.round((percent / 100) * 12))),
        rows: "auto",
      };
    }
  }
  return fullWidthGridOptions();
}

export function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function displayValue(value) {
  return value === null || value === undefined ? "" : String(value);
}

export function inputValue(value) {
  return value === null || value === undefined ? "" : String(value);
}

export function numberValue(value) {
  if (value === "" || value === null || value === undefined) return null;
  return Number(value);
}

export function today() {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

export async function loadVehicles(hass) {
  return hass.callWS({ type: "autodaten/vehicles_list" });
}

export async function loadRecords(hass, filters = {}) {
  return hass.callWS({
    type: "autodaten/records_list",
    vehicle_id: filters.vehicle_id || null,
    category: filters.category || null,
    include_archived: filters.include_archived === true,
  });
}

export function errorMessage(hass, error) {
  return error?.message || error?.error?.message || t(hass, "error");
}

export function notifyUpdated(source) {
  window.dispatchEvent(new CustomEvent("autodaten-updated", { detail: { source } }));
}

export function downloadCsv(filename, content, contentType) {
  const blob = new Blob([content], { type: contentType || "text/csv; charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename || "autodaten_export.csv";
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

export const cardStyles = `
  .autodaten-card { display: block; width: 100%; background: var(--autodaten-background, var(--card-background-color, #fff)); }
  .autodaten-header { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 12px; }
  .autodaten-header h2 { margin: 0; font-size: 20px; font-weight: 500; }
  .autodaten-toolbar, .autodaten-actions, .autodaten-filters { display: flex; flex-wrap: wrap; gap: 8px; align-items: end; }
  .autodaten-toolbar { margin-bottom: 12px; }
  .autodaten-form { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 10px; margin-bottom: 12px; }
  .autodaten-field { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
  .autodaten-field label, .autodaten-filter label { font-size: 12px; opacity: .75; }
  .autodaten-field input, .autodaten-field select, .autodaten-filter select, .autodaten-select {
    box-sizing: border-box; width: 100%; min-height: 40px; padding: 8px; border: 1px solid var(--divider-color, #bdbdbd);
    border-radius: 4px; background: var(--card-background-color, #fff); color: var(--primary-text-color, #212121); font: inherit;
  }
  .autodaten-checkbox { display: flex; align-items: center; gap: 8px; min-height: 40px; }
  .autodaten-actions { margin-top: 4px; }
  .autodaten-filters { margin: 12px 0; }
  .autodaten-filter { display: flex; flex-direction: column; gap: 4px; min-width: 180px; flex: 1; }
  button { min-height: 40px; padding: 8px 14px; border: 0; border-radius: 4px; cursor: pointer; font: inherit; }
  .autodaten-primary { background: var(--primary-color, #03a9f4); color: var(--text-primary-color, #fff); }
  .autodaten-secondary { background: var(--secondary-background-color, #eee); color: var(--primary-text-color, #212121); }
  .autodaten-danger { background: var(--error-color, #b00020); color: #fff; }
  .autodaten-status { min-height: 20px; margin: 8px 0; font-size: 13px; }
  .autodaten-status-error { color: var(--error-color, #b00020); }
  .autodaten-table-wrap { overflow-x: auto; }
  .autodaten-table { width: 100%; border-collapse: collapse; font-size: 13px; }
  .autodaten-table th, .autodaten-table td { padding: 8px; border-bottom: 1px solid var(--divider-color, #e0e0e0); text-align: left; vertical-align: top; }
  .autodaten-table th { opacity: .75; white-space: nowrap; }
  .autodaten-record-vehicle { display: block; margin-top: 3px; font-size: 11px; opacity: .65; }
  .autodaten-empty { padding: 16px 0; opacity: .7; }
  @media (max-width: 600px) { .autodaten-form { grid-template-columns: 1fr; } }
`;
