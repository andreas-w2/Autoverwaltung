import {
  cardStyles,
  categories,
  categoryLabel,
  errorMessage,
  escapeHtml,
  formatCurrency,
  applyCardConfig,
  cardGridOptions,
  loadRecords,
  loadVehicles,
  t,
  vehicleDisplayLabel,
  visibleVehicles,
} from "./autodaten-common.js";

const uncategorized = "__uncategorized__";
const noDate = "__no_date__";
const palette = [
  "#03a9f4",
  "#4caf50",
  "#ff9800",
  "#9c27b0",
  "#e91e63",
  "#00bcd4",
  "#8bc34a",
  "#ff5722",
  "#3f51b5",
  "#795548",
];

const statisticsStyles = `
  .autodaten-statistics-summary { margin: 8px 0; font-weight: 500; }
  .autodaten-chart { display: block; width: 100%; height: auto; min-height: 240px; }
  .autodaten-chart text { fill: var(--primary-text-color, #212121); font-size: 12px; }
  .autodaten-chart .autodaten-grid { stroke: var(--divider-color, #e0e0e0); stroke-width: 1; }
  .autodaten-legend { display: flex; flex-wrap: wrap; gap: 8px 16px; margin-top: 8px; font-size: 13px; }
  .autodaten-legend-item { display: flex; align-items: center; gap: 6px; }
  .autodaten-legend-color { display: inline-block; width: 12px; height: 12px; border-radius: 2px; }
  .autodaten-chart-note { margin-top: 6px; font-size: 12px; opacity: .7; }
`;

export function amountOf(record) {
  const value = Number(record.amount);
  return Number.isFinite(value) ? value : 0;
}

export function categoryTotals(records) {
  const totals = new Map();
  for (const record of records) {
    const key = record.category || uncategorized;
    totals.set(key, (totals.get(key) || 0) + amountOf(record));
  }
  return [...totals.entries()]
    .map(([key, value]) => ({ key, value }))
    .sort((a, b) => b.value - a.value);
}

export function dateTotals(records) {
  const totals = new Map();
  for (const record of records) {
    const key = record.date || noDate;
    totals.set(key, (totals.get(key) || 0) + amountOf(record));
  }
  return [...totals.entries()]
    .map(([key, value]) => ({ key, value }))
    .sort((a, b) => {
      if (a.key === noDate) return 1;
      if (b.key === noDate) return -1;
      return a.key.localeCompare(b.key);
    });
}

function categoryName(hass, key) {
  return key === uncategorized ? t(hass, "no_category") : categoryLabel(hass, key);
}

function emptyChart(hass, key = "no_chart_data") {
  return `<div class="autodaten-empty">${escapeHtml(t(hass, key))}</div>`;
}

function valueRange(data) {
  const values = data.map((item) => item.value);
  const min = Math.min(0, ...values);
  const max = Math.max(0, ...values);
  return { min, max, range: max - min || 1 };
}

function barChart(hass, data) {
  if (!data.length) return emptyChart(hass);
  const width = 800;
  const height = 360;
  const left = 65;
  const right = 20;
  const top = 25;
  const bottom = 85;
  const plotWidth = width - left - right;
  const plotHeight = height - top - bottom;
  const { max, range } = valueRange(data);
  const zeroY = top + (max / range) * plotHeight;
  const yFor = (value) => top + ((max - value) / range) * plotHeight;
  const slot = plotWidth / data.length;
  const barWidth = Math.min(70, slot * 0.65);
  const bars = data.map((item, index) => {
    const x = left + index * slot + (slot - barWidth) / 2;
    const valueY = yFor(item.value);
    const y = Math.min(valueY, zeroY);
    const barHeight = Math.max(1, Math.abs(zeroY - valueY));
    const label = categoryName(hass, item.key);
    const valueLabel = formatCurrency(hass, item.value);
    const valueYLabel = item.value >= 0 ? Math.max(14, y - 6) : Math.min(height - bottom + 18, y + barHeight + 16);
    const labelX = x + barWidth / 2;
    const labelY = height - 45;
    return `
      <rect x="${x}" y="${y}" width="${barWidth}" height="${barHeight}" rx="3" fill="var(--primary-color, #03a9f4)">
        <title>${escapeHtml(label)}: ${escapeHtml(valueLabel)}</title>
      </rect>
      <text x="${labelX}" y="${valueYLabel}" text-anchor="middle">${escapeHtml(valueLabel)}</text>
      <text x="${labelX}" y="${labelY}" text-anchor="end" transform="rotate(-35 ${labelX} ${labelY})">${escapeHtml(label)}</text>`;
  }).join("");
  return `
    <svg class="autodaten-chart" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeHtml(t(hass, "chart_bar"))}">
      <line class="autodaten-grid" x1="${left}" y1="${zeroY}" x2="${width - right}" y2="${zeroY}" />
      ${bars}
    </svg>`;
}

function pointOnCircle(cx, cy, radius, angle) {
  const radians = ((angle - 90) * Math.PI) / 180;
  return {
    x: cx + radius * Math.cos(radians),
    y: cy + radius * Math.sin(radians),
  };
}

function slicePath(cx, cy, radius, start, end) {
  const startPoint = pointOnCircle(cx, cy, radius, start);
  const endPoint = pointOnCircle(cx, cy, radius, end);
  const largeArc = end - start > 180 ? 1 : 0;
  return `M ${cx} ${cy} L ${startPoint.x} ${startPoint.y} A ${radius} ${radius} 0 ${largeArc} 1 ${endPoint.x} ${endPoint.y} Z`;
}

function pieChart(hass, data) {
  const positive = data.filter((item) => item.value > 0);
  if (!positive.length) return emptyChart(hass, "no_positive_amounts");
  const total = positive.reduce((sum, item) => sum + item.value, 0);
  const cx = 400;
  const cy = 165;
  const radius = 115;
  let angle = 0;
  const slices = positive.map((item, index) => {
    const portion = item.value / total;
    const start = angle;
    angle += portion * 360;
    const color = palette[index % palette.length];
    const shape = portion > 0.999999
      ? `<circle cx="${cx}" cy="${cy}" r="${radius}" fill="${color}"><title>${escapeHtml(categoryName(hass, item.key))}: ${escapeHtml(formatCurrency(hass, item.value))}</title></circle>`
      : `<path d="${slicePath(cx, cy, radius, start, angle)}" fill="${color}"><title>${escapeHtml(categoryName(hass, item.key))}: ${escapeHtml(formatCurrency(hass, item.value))}</title></path>`;
    return shape;
  }).join("");
  const legend = positive.map((item, index) => {
    const color = palette[index % palette.length];
    const label = categoryName(hass, item.key);
    const percentage = ((item.value / total) * 100).toFixed(1);
    return `
      <div class="autodaten-legend-item">
        <span class="autodaten-legend-color" style="background:${color}"></span>
        <span>${escapeHtml(label)}: ${escapeHtml(formatCurrency(hass, item.value))} (${percentage} %)</span>
      </div>`;
  }).join("");
  const note = data.some((item) => item.value < 0)
    ? `<div class="autodaten-chart-note">${escapeHtml(t(hass, "negative_amounts_note"))}</div>`
    : "";
  return `
    <svg class="autodaten-chart" viewBox="0 0 800 330" role="img" aria-label="${escapeHtml(t(hass, "chart_pie"))}">
      ${slices}
    </svg>
    <div class="autodaten-legend">${legend}</div>${note}`;
}

function lineChart(hass, data) {
  const dated = data.filter((item) => item.key !== noDate);
  if (!dated.length) return emptyChart(hass, "no_dated_records");
  const width = 800;
  const height = 360;
  const left = 65;
  const right = 25;
  const top = 25;
  const bottom = 85;
  const plotWidth = width - left - right;
  const plotHeight = height - top - bottom;
  const { max, range } = valueRange(dated);
  const zeroY = top + (max / range) * plotHeight;
  const yFor = (value) => top + ((max - value) / range) * plotHeight;
  const xFor = (index) => dated.length === 1
    ? left + plotWidth / 2
    : left + (index * plotWidth) / (dated.length - 1);
  const points = dated.map((item, index) => ({
    ...item,
    x: xFor(index),
    y: yFor(item.value),
  }));
  const polyline = points.map((item) => `${item.x},${item.y}`).join(" ");
  const markers = points.map((item) => {
    const label = item.key;
    const valueLabel = formatCurrency(hass, item.value);
    return `
      <circle cx="${item.x}" cy="${item.y}" r="5" fill="var(--primary-color, #03a9f4)">
        <title>${escapeHtml(label)}: ${escapeHtml(valueLabel)}</title>
      </circle>
      <text x="${item.x}" y="${Math.max(14, item.y - 10)}" text-anchor="middle">${escapeHtml(valueLabel)}</text>
      <text x="${item.x}" y="${height - 45}" text-anchor="end" transform="rotate(-35 ${item.x} ${height - 45})">${escapeHtml(label)}</text>`;
  }).join("");
  const omitted = data.length - dated.length;
  const note = omitted
    ? `<div class="autodaten-chart-note">${escapeHtml(t(hass, "undated_excluded", { count: omitted }))}</div>`
    : "";
  return `
    <svg class="autodaten-chart" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeHtml(t(hass, "chart_line"))}">
      <line class="autodaten-grid" x1="${left}" y1="${zeroY}" x2="${width - right}" y2="${zeroY}" />
      <polyline points="${polyline}" fill="none" stroke="var(--primary-color, #03a9f4)" stroke-width="3" />
      ${markers}
    </svg>${note}`;
}

export function renderChart(hass, type, records) {
  if (type === "line") return lineChart(hass, dateTotals(records));
  if (type === "pie") return pieChart(hass, categoryTotals(records));
  return barChart(hass, categoryTotals(records));
}

class AutoDatenStatistikCard extends HTMLElement {
  constructor() {
    super();
    this._vehicles = [];
    this._records = [];
    this._filters = { vehicle_id: "", category: "", from: "", to: "", include_archived: false };
    this._showArchived = false;
    this._chartType = "bar";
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
      this._render();
    } catch (error) {
      this._render();
      this._showStatus(errorMessage(this._hass, error), true);
    }
  }

  async _loadRecords() {
    try {
      this._records = await loadRecords(this._hass, this._filters);
      this._renderStatistics();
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

  _vehicleOptions(selected) {
    const options = [`<option value="" ${!selected ? "selected" : ""}>${escapeHtml(t(this._hass, "all_vehicles"))}</option>`];
    options.push(...this._visibleVehicles().map((vehicle) => `
      <option value="${vehicle.id}" ${String(vehicle.id) === String(selected) ? "selected" : ""}>
        ${escapeHtml(vehicleDisplayLabel(this._hass, vehicle))}
      </option>`));
    return options.join("");
  }

  _categoryOptions(selected) {
    const options = [`<option value="" ${!selected ? "selected" : ""}>${escapeHtml(t(this._hass, "all_categories"))}</option>`];
    options.push(...categories.map((category) => `
      <option value="${escapeHtml(category)}" ${selected === category ? "selected" : ""}>
        ${escapeHtml(categoryLabel(this._hass, category))}
      </option>`));
    return options.join("");
  }

  _render() {
    if (!this._hass) return;
    const translatedTitle = t(this._hass, "statistics_title");
    const title = this._config?.title || (translatedTitle === "statistics_title" ? "Statistiken" : translatedTitle);
    const statusClass = this._status.error ? "autodaten-status autodaten-status-error" : "autodaten-status";
    this.innerHTML = `
      <style>${cardStyles}${statisticsStyles}</style>
      <div class="autodaten-card">
        <div class="autodaten-header"><h2>${escapeHtml(title)}</h2></div>
        <div class="autodaten-filters">
          <div class="autodaten-filter">
            <label for="autodaten-statistics-vehicle">${escapeHtml(t(this._hass, "filter_vehicle"))}</label>
            <select id="autodaten-statistics-vehicle">${this._vehicleOptions(this._filters.vehicle_id)}</select>
          </div>
          <div class="autodaten-filter">
            <label for="autodaten-statistics-from">${escapeHtml(t(this._hass, "period_from"))}</label>
            <input id="autodaten-statistics-from" type="date" value="${escapeHtml(this._filters.from)}">
          </div>
          <div class="autodaten-filter">
            <label for="autodaten-statistics-to">${escapeHtml(t(this._hass, "period_to"))}</label>
            <input id="autodaten-statistics-to" type="date" value="${escapeHtml(this._filters.to)}">
          </div>
          <div class="autodaten-filter">
            <label for="autodaten-statistics-category">${escapeHtml(t(this._hass, "filter_category"))}</label>
            <select id="autodaten-statistics-category">${this._categoryOptions(this._filters.category)}</select>
          </div>
          <div class="autodaten-filter">
            <label for="autodaten-statistics-chart-type">${escapeHtml(t(this._hass, "chart_type"))}</label>
            <select id="autodaten-statistics-chart-type">
              <option value="bar" ${this._chartType === "bar" ? "selected" : ""}>${escapeHtml(t(this._hass, "chart_bar"))}</option>
              <option value="line" ${this._chartType === "line" ? "selected" : ""}>${escapeHtml(t(this._hass, "chart_line"))}</option>
              <option value="pie" ${this._chartType === "pie" ? "selected" : ""}>${escapeHtml(t(this._hass, "chart_pie"))}</option>
            </select>
          </div>
          <label class="autodaten-checkbox">
            <input id="autodaten-statistics-show-archived" type="checkbox" ${this._showArchived ? "checked" : ""}>
            ${escapeHtml(t(this._hass, "show_archived"))}
          </label>
        </div>
        <div id="autodaten-statistics-chart"></div>
        <div class="${statusClass}" role="status">${escapeHtml(this._status.message)}</div>
      </div>`;
    this._bindEvents();
    this._renderStatistics();
  }

  _bindEvents() {
    this.querySelector("#autodaten-statistics-vehicle")?.addEventListener("change", (event) => {
      this._filters.vehicle_id = event.target.value ? Number(event.target.value) : "";
      this._loadRecords();
    });
    this.querySelector("#autodaten-statistics-from")?.addEventListener("change", (event) => {
      this._filters.from = event.target.value;
      this._renderStatistics();
    });
    this.querySelector("#autodaten-statistics-to")?.addEventListener("change", (event) => {
      this._filters.to = event.target.value;
      this._renderStatistics();
    });
    this.querySelector("#autodaten-statistics-category")?.addEventListener("change", (event) => {
      this._filters.category = event.target.value;
      this._loadRecords();
    });
    this.querySelector("#autodaten-statistics-chart-type")?.addEventListener("change", (event) => {
      this._chartType = event.target.value;
      this._renderStatistics();
    });
    this.querySelector("#autodaten-statistics-show-archived")?.addEventListener("change", (event) => {
      this._showArchived = event.target.checked;
      this._filters.include_archived = this._showArchived;
      this._ensureVisibleFilter();
      this._load();
    });
  }

  _filteredRecords() {
    const { from, to } = this._filters;
    if (!from && !to) return this._records;
    return this._records.filter((record) => {
      if (!record.date) return false;
      return (!from || record.date >= from) && (!to || record.date <= to);
    });
  }

  _renderStatistics() {
    const container = this.querySelector("#autodaten-statistics-chart");
    if (!container) return;
    const records = this._filteredRecords();
    const total = records.reduce((sum, record) => sum + amountOf(record), 0);
    const summary = `${records.length} ${t(this._hass, "records")} · ${formatCurrency(this._hass, total)}`;
    container.innerHTML = `
      <div class="autodaten-statistics-summary">${escapeHtml(summary)}</div>
      ${renderChart(this._hass, this._chartType, records)}`;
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

customElements.define("autodaten-statistik-card", AutoDatenStatistikCard);
window.customCards = window.customCards || [];
window.customCards.push({
  type: "autodaten-statistik-card",
  name: "Autodaten: Statistiken",
  description: "Statistiken mit Säulen-, Linien- und Tortendiagramm",
});
