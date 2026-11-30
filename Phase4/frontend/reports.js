/* SmartStore — reports page (administrators only).
   Inventory (live), Sales, Customer activity. Charts are plain SVG: no libraries. */

const API = "/api/admin/reports";

/* ---------- translations ---------- */

const I18N = {
  en: {
    rp_title_page: "SmartStore | Reports", rp_h1: "Reports", rp_sub: "Inventory, sales and customer activity.",
    nav_home: "Home", nav_account: "My Account", rp_nav_inventory: "Inventory management",
    admin_denied: "This page is for administrators only.", go_login: "Log in",
    rp_tab_inventory: "Inventory", rp_tab_sales: "Sales", rp_tab_customers: "Customers",
    rp_p_today: "Today", rp_p_7: "Last 7 days", rp_p_30: "Last 30 days", rp_p_month: "This month", rp_p_lastmonth: "Last month",
    rp_from: "From", rp_to: "To", rp_day: "Single day", rp_category: "Category", rp_all_categories: "All categories",
    rp_refresh: "Refresh", rp_export_csv: "Export CSV", rp_export_pdf: "Save as PDF",
    rp_pdf_title: "PDF options", rp_pdf_sub: "Choose what goes into the report. Your choices are remembered.",
    rp_pdf_layout: "Layout", rp_pdf_orient: "Orientation", rp_pdf_landscape: "Landscape", rp_pdf_portrait: "Portrait",
    rp_pdf_paper: "Paper size", rp_pdf_letter: "Letter", rp_pdf_a4: "A4",
    rp_pdf_text: "Text size", rp_pdf_small: "Small", rp_pdf_normal: "Normal", rp_pdf_large: "Large",
    rp_pdf_colors: "Colors", rp_pdf_color: "Color", rp_pdf_bw: "Black and white (saves ink)",
    rp_pdf_content: "Include", rp_pdf_stats: "Summary cards", rp_pdf_charts: "Charts", rp_pdf_tables: "Tables",
    rp_pdf_daily: "Day-by-day table", rp_pdf_heading: "Title line (report name, period, date)",
    rp_pdf_only_low: "Only products that need restocking (low or out of stock)", rp_pdf_low_note: "Products to restock only",
    rp_pdf_reset: "Reset", rp_pdf_cancel: "Cancel", rp_pdf_go: "Save as PDF",
    rp_pdf_hint: "Your browser's print window opens next. Choose “Save as PDF” as the destination.",
    rp_none: "Nothing matches.", rp_loading_err: "Could not load the report.",
    rp_period: "{a} – {b}", rp_generated: "Generated {when}",
    /* inventory */
    rp_inv_levels: "Stock levels", rp_thr_title: "Low-stock alert thresholds",
    rp_thr_hint: "Set the number of units at or below which a product counts as low. “Moderate” is up to twice that number.",
    rp_thr_default: "All other categories", rp_thr_save: "Save", rp_thr_saved: "Threshold saved.",
    rp_thr_n_products: "{n} product(s)", rp_thr_invalid: "Enter a whole number, 0 or more.",
    rp_search_ph: "Search product…", rp_all_levels: "All levels",
    rp_lvl_ok: "OK", rp_lvl_moderate: "Moderate", rp_lvl_low: "Low", rp_lvl_out: "Out of stock",
    rp_col_product: "Product", rp_col_id: "Product ID", rp_col_category: "Category",
    rp_col_available: "Available quantity", rp_col_threshold: "Alert at", rp_col_restocked: "Last restocked",
    rp_st_products: "Products", rp_st_units: "Units in stock", rp_st_value: "Stock value",
    rp_st_ok: "Well stocked", rp_st_moderate: "Moderate", rp_st_low: "Low stock", rp_st_out: "Out of stock",
    rp_alert: "{n} product(s) need restocking: {names}", rp_alert_more: " and {n} more",
    rp_live_on: "Live · updated {time}", rp_live_off: "Connection lost, retrying…", rp_never: "Never",
    /* sales */
    rp_trend: "Sales trend", rp_by_day: "Daily", rp_by_week: "Weekly",
    rp_topbottom: "Top and bottom performers", rp_top_chart: "Units sold by product",
    rp_sold_by_product: "Sold items by product", rp_col_sold: "Sold quantity", rp_col_revenue: "Revenue", rp_col_period: "Period",
    rp_st_revenue: "Total sales (before tax)", rp_st_with_tax: "Total with taxes", rp_st_items: "Items sold",
    rp_st_orders: "Purchases", rp_st_avg: "Average purchase", rp_st_na: "n/a (category filter)",
    rp_most: "Most sold", rp_least: "Least sold", rp_units: "{n} unit(s) each",
    rp_no_sales: "No sales in this period.", rp_week_of: "Week of {d}", rp_revenue_on: "{d}: {m}",
    /* customers */
    rp_new_vs_ret: "New vs. returning customers",
    rp_new_def: "“New” means the customer's first purchase ever falls in this period. Guests (no account) are counted separately.",
    rp_busy: "Busiest and quietest days", rp_busiest: "Most crowded day", rp_quietest: "Least crowded day",
    rp_customers_n: "{n} customer(s)", rp_no_activity: "No customers in this period.",
    rp_days_empty: "{n} day(s) with no customers are not counted as quietest.",
    rp_daily_customers: "Customers per day", rp_overview: "Overview", rp_show_daily: "Show day by day",
    rp_col_range: "Date range", rp_col_date: "Date", rp_col_total_c: "Total customers",
    rp_col_new: "New customers", rp_col_ret: "Returning customers", rp_col_guests: "Guests",
    rp_st_total_c: "Customers who purchased", rp_st_new: "New customers", rp_st_ret: "Returning customers", rp_st_guests: "Guest checkouts",
    rp_lg_new: "New", rp_lg_ret: "Returning", rp_lg_guest: "Guests", rp_customers_short: "Customers",
    /* errors */
    err_invalid_date: "Dates must use YYYY-MM-DD format.", err_invalid_date_range: "The start date must be on or before the end date.",
    err_range_too_large: "Choose a period of at most two years.", err_invalid_threshold: "Threshold must be a whole number from 0 to 100000.",
    err_category_not_found: "Unknown category.", err_server_error: "Something went wrong on the server.",
  },
  fr: {
    rp_title_page: "SmartStore | Rapports", rp_h1: "Rapports", rp_sub: "Inventaire, ventes et activité des clients.",
    nav_home: "Accueil", nav_account: "Mon compte", rp_nav_inventory: "Gestion de l’inventaire",
    admin_denied: "Cette page est réservée aux administrateurs.", go_login: "Se connecter",
    rp_tab_inventory: "Inventaire", rp_tab_sales: "Ventes", rp_tab_customers: "Clients",
    rp_p_today: "Aujourd’hui", rp_p_7: "7 derniers jours", rp_p_30: "30 derniers jours", rp_p_month: "Ce mois-ci", rp_p_lastmonth: "Mois dernier",
    rp_from: "Du", rp_to: "Au", rp_day: "Journée précise", rp_category: "Catégorie", rp_all_categories: "Toutes les catégories",
    rp_refresh: "Actualiser", rp_export_csv: "Exporter en CSV", rp_export_pdf: "Enregistrer en PDF",
    rp_pdf_title: "Options du PDF", rp_pdf_sub: "Choisissez le contenu du rapport. Vos choix sont mémorisés.",
    rp_pdf_layout: "Mise en page", rp_pdf_orient: "Orientation", rp_pdf_landscape: "Paysage", rp_pdf_portrait: "Portrait",
    rp_pdf_paper: "Format du papier", rp_pdf_letter: "Lettre", rp_pdf_a4: "A4",
    rp_pdf_text: "Taille du texte", rp_pdf_small: "Petite", rp_pdf_normal: "Normale", rp_pdf_large: "Grande",
    rp_pdf_colors: "Couleurs", rp_pdf_color: "En couleur", rp_pdf_bw: "Noir et blanc (économise l’encre)",
    rp_pdf_content: "Contenu", rp_pdf_stats: "Cartes récapitulatives", rp_pdf_charts: "Graphiques", rp_pdf_tables: "Tableaux",
    rp_pdf_daily: "Tableau jour par jour", rp_pdf_heading: "Ligne de titre (nom du rapport, période, date)",
    rp_pdf_only_low: "Seulement les produits à réapprovisionner (stock bas ou épuisé)", rp_pdf_low_note: "Produits à réapprovisionner seulement",
    rp_pdf_reset: "Réinitialiser", rp_pdf_cancel: "Annuler", rp_pdf_go: "Enregistrer en PDF",
    rp_pdf_hint: "La fenêtre d’impression du navigateur s’ouvrira ensuite. Choisissez « Enregistrer au format PDF » comme destination.",
    rp_none: "Aucun résultat.", rp_loading_err: "Impossible de charger le rapport.",
    rp_period: "{a} – {b}", rp_generated: "Généré le {when}",
    rp_inv_levels: "Niveaux de stock", rp_thr_title: "Seuils d’alerte de stock bas",
    rp_thr_hint: "Indiquez le nombre d’unités à partir duquel (inclus) un produit est considéré comme bas. « Modéré » va jusqu’au double de ce nombre.",
    rp_thr_default: "Toutes les autres catégories", rp_thr_save: "Enregistrer", rp_thr_saved: "Seuil enregistré.",
    rp_thr_n_products: "{n} produit(s)", rp_thr_invalid: "Entrez un nombre entier, 0 ou plus.",
    rp_search_ph: "Rechercher un produit…", rp_all_levels: "Tous les niveaux",
    rp_lvl_ok: "Bon", rp_lvl_moderate: "Modéré", rp_lvl_low: "Bas", rp_lvl_out: "Épuisé",
    rp_col_product: "Produit", rp_col_id: "ID du produit", rp_col_category: "Catégorie",
    rp_col_available: "Quantité disponible", rp_col_threshold: "Alerte à", rp_col_restocked: "Dernier réapprovisionnement",
    rp_st_products: "Produits", rp_st_units: "Unités en stock", rp_st_value: "Valeur du stock",
    rp_st_ok: "Bien approvisionné", rp_st_moderate: "Modéré", rp_st_low: "Stock bas", rp_st_out: "Épuisé",
    rp_alert: "{n} produit(s) à réapprovisionner : {names}", rp_alert_more: " et {n} autre(s)",
    rp_live_on: "En direct · mis à jour à {time}", rp_live_off: "Connexion perdue, nouvelle tentative…", rp_never: "Jamais",
    rp_trend: "Tendance des ventes", rp_by_day: "Par jour", rp_by_week: "Par semaine",
    rp_topbottom: "Meilleurs et moins bons produits", rp_top_chart: "Unités vendues par produit",
    rp_sold_by_product: "Articles vendus par produit", rp_col_sold: "Quantité vendue", rp_col_revenue: "Revenu", rp_col_period: "Période",
    rp_st_revenue: "Ventes totales (avant taxes)", rp_st_with_tax: "Total avec taxes", rp_st_items: "Articles vendus",
    rp_st_orders: "Achats", rp_st_avg: "Achat moyen", rp_st_na: "s.o. (filtre de catégorie)",
    rp_most: "Les plus vendus", rp_least: "Les moins vendus", rp_units: "{n} unité(s) chacun",
    rp_no_sales: "Aucune vente pendant cette période.", rp_week_of: "Semaine du {d}", rp_revenue_on: "{d} : {m}",
    rp_new_vs_ret: "Nouveaux clients et clients fidèles",
    rp_new_def: "« Nouveau » signifie que le tout premier achat du client tombe dans cette période. Les invités (sans compte) sont comptés à part.",
    rp_busy: "Journées les plus et les moins achalandées", rp_busiest: "Journée la plus achalandée", rp_quietest: "Journée la moins achalandée",
    rp_customers_n: "{n} client(s)", rp_no_activity: "Aucun client pendant cette période.",
    rp_days_empty: "{n} journée(s) sans client ne comptent pas comme la plus calme.",
    rp_daily_customers: "Clients par jour", rp_overview: "Aperçu", rp_show_daily: "Afficher jour par jour",
    rp_col_range: "Période", rp_col_date: "Date", rp_col_total_c: "Total des clients",
    rp_col_new: "Nouveaux clients", rp_col_ret: "Clients fidèles", rp_col_guests: "Invités",
    rp_st_total_c: "Clients ayant acheté", rp_st_new: "Nouveaux clients", rp_st_ret: "Clients fidèles", rp_st_guests: "Achats en invité",
    rp_lg_new: "Nouveaux", rp_lg_ret: "Fidèles", rp_lg_guest: "Invités", rp_customers_short: "Clients",
    err_invalid_date: "Les dates doivent être au format AAAA-MM-JJ.", err_invalid_date_range: "La date de début doit précéder la date de fin.",
    err_range_too_large: "Choisissez une période d’au plus deux ans.", err_invalid_threshold: "Le seuil doit être un nombre entier de 0 à 100 000.",
    err_category_not_found: "Catégorie inconnue.", err_server_error: "Un problème est survenu sur le serveur.",
  },
};
SmartStore.addMessages(I18N);
const t = SmartStore.t;

/* ---------- helpers ---------- */

const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const money = v => SmartStore.money(v);
const axisMoney = { format: v => new Intl.NumberFormat(SmartStore.lang === "fr" ? "fr-CA" : "en-CA", { style: "currency", currency: "CAD", maximumFractionDigits: 0 }).format(v) };
const num = v => Number(v).toLocaleString(SmartStore.lang === "fr" ? "fr-CA" : "en-CA");

const pad = n => String(n).padStart(2, "0");
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseIso = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const prettyDate = s => parseIso(s).toLocaleDateString(SmartStore.lang === "fr" ? "fr-CA" : "en-CA", { month: "short", day: "numeric", year: "numeric" });
const shortDate = s => parseIso(s).toLocaleDateString(SmartStore.lang === "fr" ? "fr-CA" : "en-CA", { month: "short", day: "numeric" });
const periodText = (a, b) => (a === b ? prettyDate(a) : t("rp_period", { a: prettyDate(a), b: prettyDate(b) }));
const weekStart = s => { const d = parseIso(s); return iso(addDays(d, -((d.getDay() + 6) % 7))); };   // Monday

function toast(message, isError = false) { SmartStore.showToast(message, isError); }

async function api(path, options = {}) {
  const { headers, ...rest } = options;
  let response;

  try {
    response = await fetch(API + path, {
      credentials: "same-origin",
      ...rest,
      headers: {
        "Content-Type": "application/json",
        ...headers,
      },
    });
  } catch {
    const err = new Error(t("rp_loading_err"));
    err.status = 0;
    throw err;
  }

  const text = await response.text();
  let body = null;
  if (text) {
    try {
      body = JSON.parse(text);
    } catch {
      body = null;
    }
  }

  if (!response.ok) {
    const errKey = body?.code ? `err_${body.code}` : null;
    const message =
      (errKey && Object.prototype.hasOwnProperty.call(I18N.en, errKey) ? t(errKey) : null) ||
      body?.error ||
      t("err_server_error");

    const err = new Error(message);
    err.status = response.status;
    err.code = body?.code ?? null;
    err.body = body;
    throw err;
  }

  return body;
}

/* ---------- CSV + print ---------- */

function downloadCsv(name, headers, rows) {
  const cell = v => {
    let s = String(v ?? "");
    if (typeof v === "string" && /^[=+@\t\r]/.test(s)) s = "'" + s;     // stop spreadsheet formula injection
    return `"${s.replace(/"/g, '""')}"`;
  };
  const text = "\ufeff" + [headers, ...rows].map(r => r.map(cell).join(",")).join("\r\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }));
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

/* ---------- SVG charts ---------- */

function niceMax(max) {
  if (max <= 0) return 1;
  const mag = 10 ** Math.floor(Math.log10(max)), n = max / mag;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * mag;
}

function emptyChart(key) { return `<p class="rp-chart-empty">${esc(t(key))}</p>`; }

function lineChart(points, fmtValue) {
  if (!points.length || points.every(p => !p.v)) return emptyChart("rp_no_sales");
  const W = 720, H = 260, L = 62, R = 16, T = 14, B = 34;
  const top = niceMax(Math.max(...points.map(p => p.v)));
  const x = i => L + (points.length === 1 ? (W - L - R) / 2 : (i * (W - L - R)) / (points.length - 1));
  const y = v => T + (H - T - B) * (1 - v / top);
  let svg = `<svg class="rp-chart" viewBox="0 0 ${W} ${H}" role="img">`;
  for (let i = 0; i <= 4; i++) {
    const v = (top * i) / 4;
    svg += `<line class="grid" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${esc(fmtValue(v))}</text>`;
  }
  const step = Math.ceil(points.length / 7);
  points.forEach((p, i) => { if (i % step === 0) svg += `<text x="${x(i)}" y="${H - 10}" text-anchor="middle">${esc(p.label)}</text>`; });
  const path = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.v).toFixed(1)}`).join(" ");
  svg += `<path class="area" d="${path} L${x(points.length - 1)},${y(0)} L${x(0)},${y(0)} Z"/><path class="line" d="${path}"/>`;
  points.forEach((p, i) => { svg += `<circle class="dot" cx="${x(i)}" cy="${y(p.v)}" r="${points.length > 45 ? 2 : 4}"><title>${esc(p.tip)}</title></circle>`; });
  return svg + "</svg>";
}

function barChart(items) {
  if (!items.length) return emptyChart("rp_no_sales");
  const W = 560, row = 30, L = 150, R = 60, H = items.length * row + 8;
  const top = Math.max(...items.map(i => i.v)) || 1;
  let svg = `<svg class="rp-chart" viewBox="0 0 ${W} ${H}" role="img">`;
  items.forEach((item, i) => {
    const y = i * row + 4, w = Math.max(2, ((W - L - R) * item.v) / top);
    const label = item.label.length > 22 ? item.label.slice(0, 21) + "…" : item.label;
    svg += `<text x="${L - 8}" y="${y + 16}" text-anchor="end">${esc(label)}<title>${esc(item.label)}</title></text>
            <rect class="bar" x="${L}" y="${y + 3}" width="${w}" height="${row - 10}" rx="4"><title>${esc(item.label)}: ${esc(item.v)}</title></rect>
            <text class="val" x="${L + w + 6}" y="${y + 16}">${esc(item.v)}</text>`;
  });
  return svg + "</svg>";
}

function stackedColumns(days) {
  if (!days.some(d => d.total)) return emptyChart("rp_no_activity");
  const W = 720, H = 240, L = 36, R = 10, T = 12, B = 32;
  const top = Math.max(4, Math.ceil(Math.max(...days.map(d => d.total)) / 4) * 4);
  const slot = (W - L - R) / days.length, bw = Math.max(2, Math.min(28, slot * 0.7));
  const y = v => T + (H - T - B) * (1 - v / top);
  let svg = `<svg class="rp-chart" viewBox="0 0 ${W} ${H}" role="img">`;
  for (let i = 0; i <= 4; i++) {
    const v = (top * i) / 4;
    svg += `<line class="grid" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${Math.round(v)}</text>`;
  }
  const step = Math.ceil(days.length / 8);
  days.forEach((d, i) => {
    const cx = L + slot * i + slot / 2;
    let base = 0;
    [["bar-new", d.new], ["bar-ret", d.returning], ["bar-guest", d.guests]].forEach(([cls, v]) => {
      if (!v) return;
      svg += `<rect class="${cls}" x="${cx - bw / 2}" y="${y(base + v)}" width="${bw}" height="${y(base) - y(base + v)}"><title>${esc(prettyDate(d.date))}: ${v}</title></rect>`;
      base += v;
    });
    if (i % step === 0) svg += `<text x="${cx}" y="${H - 10}" text-anchor="middle">${esc(shortDate(d.date))}</text>`;
  });
  svg += `</svg><div class="rp-legend-row">
    <span><i style="background:var(--rp-new)"></i>${esc(t("rp_lg_new"))}</span>
    <span><i style="background:var(--rp-ret)"></i>${esc(t("rp_lg_ret"))}</span>
    <span><i style="background:var(--rp-guest)"></i>${esc(t("rp_lg_guest"))}</span></div>`;
  return svg;
}

function donut(segments, centerValue, centerLabel) {
  const total = segments.reduce((s, x) => s + x.v, 0);
  let svg = `<svg class="rp-donut" viewBox="0 0 42 42" role="img"><circle class="ring" cx="21" cy="21" r="15.9155" style="stroke:var(--surface-muted)"/>`;
  let offset = 25;
  if (total) segments.forEach(seg => {
    const pct = (seg.v / total) * 100;
    if (!pct) return;
    svg += `<circle class="ring" cx="21" cy="21" r="15.9155" style="stroke:${seg.color}" stroke-dasharray="${pct} ${100 - pct}" stroke-dashoffset="${offset}"><title>${esc(seg.label)}: ${seg.v}</title></circle>`;
    offset -= pct;
  });
  svg += `<text class="hub" x="21" y="22.5">${esc(centerValue)}</text><text class="hub-s" x="21" y="27">${esc(centerLabel)}</text></svg>`;
  const legend = segments.map(s => `<li><i style="background:${s.color}"></i>${esc(s.label)}<b>${s.v}</b></li>`).join("");
  return `<div class="rp-donut-wrap">${svg}<ul class="rp-legend">${legend}</ul></div>`;
}

/* ---------- state ---------- */

const state = {
  tab: "inventory", from: "", to: "", category: "", grain: "day",
  data: { inventory: null, sales: null, customers: null },
  stock: new Map(), lastJson: {}, timer: null,
};
const POLL_MS = { inventory: 5000, sales: 15000, customers: 15000 };

/* ---------- 2.1 inventory ---------- */

const LEVELS = ["low", "moderate", "ok", "out"];
const levelColor = { ok: "var(--rp-ok)", moderate: "var(--rp-mid)", low: "var(--rp-low)", out: "var(--rp-out)" };
const productCode = id => "P" + String(id).padStart(3, "0");
/* summary cards use the same .stats / .stat / .stat-warn / .stat-bad classes as admin.html */
const STAT_CLASS = { mid: "stat-warn", low: "stat-bad", out: "stat-bad" };
const stat = (cls, label, value, note = "") =>
  `<div class="stat ${STAT_CLASS[cls] || ""}"><span>${esc(label)}</span><strong>${esc(value)}</strong>${note ? `<small>${esc(note)}</small>` : ""}</div>`;

function renderInventory(changed = new Set()) {
  const d = state.data.inventory;
  if (!d) return;
  const s = d.summary, lv = s.levels;

  $("inv-stats").innerHTML =
    stat("", t("rp_st_products"), num(s.product_count)) +
    stat("", t("rp_st_units"), num(s.units_in_stock)) +
    stat("", t("rp_st_value"), money(s.stock_value)) +
    stat("mid", t("rp_st_moderate"), lv.moderate) +
    stat("low", t("rp_st_low"), lv.low) +
    stat("out", t("rp_st_out"), lv.out);

  const needs = d.products.filter(p => p.level === "low" || p.level === "out");
  const alert = $("inv-alert");
  alert.hidden = !needs.length;
  if (needs.length) {
    const names = needs.slice(0, 4).map(p => p.name).join(", ");
    alert.textContent = t("rp_alert", { n: needs.length, names }) + (needs.length > 4 ? t("rp_alert_more", { n: needs.length - 4 }) : "");
  }

  $("inv-donut").innerHTML = donut(
    LEVELS.map(k => ({ label: t("rp_lvl_" + k), v: lv[k], color: levelColor[k] })),
    s.product_count, t("rp_st_products"));

  renderCategorySelect($("inv-cat"), d.categories.map(c => c.category), $("inv-cat").value);
  renderThresholds(d);
  renderInventoryRows(changed);
}

function renderCategorySelect(select, categories, keep) {
  const previous = keep ?? select.value;
  select.innerHTML = `<option value="">${esc(t("rp_all_categories"))}</option>` +
    categories.map(c => `<option value="${esc(c)}">${esc(c || "—")}</option>`).join("");
  select.value = categories.includes(previous) ? previous : "";
}

function filteredProducts() {
  const q = $("inv-search").value.trim().toLowerCase(), level = $("inv-level").value, cat = $("inv-cat").value;
  return state.data.inventory.products.filter(p =>
    (!q || p.name.toLowerCase().includes(q) || productCode(p.product_id).toLowerCase().includes(q)) &&
    (!level || p.level === level) && (!cat || p.category === cat));
}

function renderInventoryRows(changed = new Set()) {
  const rows = filteredProducts();
  $("inv-empty").hidden = rows.length > 0;
  $("inv-rows").innerHTML = rows.map(p => {
    const limit = Math.max(p.threshold * 2, 1), pct = Math.min(100, (p.stock / limit) * 100);
    return `<tr class="rp-lvl-${p.level} ${changed.has(p.product_id) ? "rp-flash" : ""}">
      <td><strong>${esc(p.name)}</strong></td>
      <td>${productCode(p.product_id)}</td>
      <td>${esc(p.category || "—")}</td>
      <td><div class="rp-qty"><b>${p.stock}</b>
          <div class="rp-meter"><i style="width:${pct}%;background:${levelColor[p.level]}"></i></div>
          <span class="rp-pill ${p.level}">${esc(t("rp_lvl_" + p.level))}</span></div></td>
      <td class="num">≤ ${p.threshold}</td>
      <td>${p.last_restocked ? esc(prettyDate(p.last_restocked)) : esc(t("rp_never"))}</td></tr>`;
  }).join("");
}

function renderThresholds(d) {
  const box = $("thr-list");
  if (box.contains(document.activeElement)) return;          // don't rebuild while the admin is typing
  const row = (key, label, sub, value) => `
    <div class="rp-thr-row"><div class="rp-cat">${esc(label)}<small>${esc(sub)}</small></div>
      <input type="number" min="0" step="1" value="${value}" data-cat="${esc(key)}" aria-label="${esc(label)}">
      <button type="button" class="btn btn-outline btn-sm" data-save="${esc(key)}">${esc(t("rp_thr_save"))}</button></div>`;
  box.innerHTML = `<div class="rp-thr">` +
    row("__default__", t("rp_thr_default"), "", d.default_threshold) +
    d.categories.map(c => row(c.category, c.category || "—", t("rp_thr_n_products", { n: c.products }), c.threshold)).join("") + `</div>`;
  box.querySelectorAll("[data-save]").forEach(button => button.addEventListener("click", async () => {
    const category = button.dataset.save;
    const input = box.querySelector(`input[data-cat="${CSS.escape(category)}"]`);
    const value = Number(input.value);
    if (input.value === "" || !Number.isInteger(value) || value < 0) return toast(t("rp_thr_invalid"), true);
    try {
      await api("/thresholds", { method: "PUT", body: JSON.stringify({ category, threshold: value }) });
      toast(t("rp_thr_saved"));
      await load(true);
    } catch (e) { toast(e.message, true); }
  }));
}

function setLive(ok) {
  const el = $("inv-live");
  el.classList.toggle("off", !ok);
  el.textContent = ok ? t("rp_live_on", { time: new Date().toLocaleTimeString(SmartStore.lang === "fr" ? "fr-CA" : "en-CA") }) : t("rp_live_off");
}

/* ---------- 2.2 sales ---------- */

function renderSales() {
  const d = state.data.sales;
  if (!d) return;
  const s = d.summary;
  $("sales-stats").innerHTML =
    stat("ok", t("rp_st_revenue"), money(s.revenue)) +
    stat("", t("rp_st_with_tax"), s.total_with_tax === null ? "—" : money(s.total_with_tax), s.total_with_tax === null ? t("rp_st_na") : "") +
    stat("", t("rp_st_items"), num(s.items_sold)) +
    stat("", t("rp_st_orders"), num(s.orders)) +
    stat("", t("rp_st_avg"), money(s.average_order));

  renderCategorySelect($("rp-cat"), d.categories, state.category);

  // trend
  let series;
  if (state.grain === "week") {
    const weeks = new Map();
    d.daily.forEach(day => { const k = weekStart(day.date); weeks.set(k, (weeks.get(k) || 0) + day.revenue); });
    series = [...weeks].map(([k, v]) => ({ label: shortDate(k), v, tip: `${t("rp_week_of", { d: prettyDate(k) })}: ${money(v)}` }));
  } else {
    series = d.daily.map(day => ({ label: shortDate(day.date), v: day.revenue, tip: t("rp_revenue_on", { d: prettyDate(day.date), m: money(day.revenue) }) }));
  }
  $("sales-line").innerHTML = lineChart(series, v => axisMoney.format(v));

  // extremes
  const block = (cls, label, group) => group.products.length
    ? `<div class="rp-extreme ${cls}"><small>${esc(label)}</small><strong>${esc(group.products.join(", "))}</strong>
       <p>${esc(t("rp_units", { n: group.quantity }))} · ${esc(periodText(d.start_date, d.end_date))}</p></div>` : "";
  $("sales-extremes").innerHTML = (block("", t("rp_most"), d.most_sold) + block("bad", t("rp_least"), d.least_sold)) || emptyChart("rp_no_sales");

  $("sales-bars").innerHTML = barChart(d.products.filter(p => p.quantity > 0).slice(0, 10).map(p => ({ label: p.name, v: p.quantity })));

  $("sales-empty").hidden = d.products.length > 0;
  $("sales-rows").innerHTML = d.products.map(p => `<tr><td>${esc(p.name)}</td><td class="num">${p.quantity}</td>
    <td class="num">${money(p.revenue)}</td><td>${esc(periodText(d.start_date, d.end_date))}</td></tr>`).join("");
}

/* ---------- 2.3 customers ---------- */

function renderCustomers() {
  const d = state.data.customers;
  if (!d) return;
  const s = d.summary;
  $("cust-stats").innerHTML =
    stat("ok", t("rp_st_total_c"), num(s.total)) +
    stat("", t("rp_st_new"), num(s.new)) +
    stat("", t("rp_st_ret"), num(s.returning)) +
    stat("", t("rp_st_guests"), num(s.guests));

  $("cust-donut").innerHTML = s.total
    ? donut([
        { label: t("rp_lg_new"), v: s.new, color: "var(--rp-new)" },
        { label: t("rp_lg_ret"), v: s.returning, color: "var(--rp-ret)" },
        { label: t("rp_lg_guest"), v: s.guests, color: "var(--rp-guest)" },
      ], s.total, t("rp_customers_short"))
    : emptyChart("rp_no_activity");

  const dayBlock = (cls, label, group) => group.dates.length
    ? `<div class="rp-extreme ${cls}"><small>${esc(label)}</small>
       <strong>${esc(group.dates.map(prettyDate).join(" · "))}</strong>
       <p>${esc(t("rp_customers_n", { n: group.customers }))}</p></div>` : "";
  $("cust-extremes").innerHTML =
    (dayBlock("", t("rp_busiest"), d.busiest_day) + dayBlock("bad", t("rp_quietest"), d.quietest_day)) || emptyChart("rp_no_activity");
  if (s.days_without_customers && d.busiest_day.dates.length) {
    $("cust-extremes").insertAdjacentHTML("beforeend", `<p class="rp-hint">${esc(t("rp_days_empty", { n: s.days_without_customers }))}</p>`);
  }

  $("cust-columns").innerHTML = stackedColumns(d.daily);

  $("cust-overview").innerHTML = `<tr><td>${esc(periodText(d.start_date, d.end_date))}</td><td class="num">${s.total}</td>
    <td class="num">${s.new}</td><td class="num">${s.returning}</td><td class="num">${s.guests}</td></tr>`;
  $("cust-rows").innerHTML = d.daily.map(x => `<tr><td>${esc(prettyDate(x.date))}</td><td class="num">${x.total}</td>
    <td class="num">${x.new}</td><td class="num">${x.returning}</td><td class="num">${x.guests}</td></tr>`).join("");
}

/* ---------- loading ---------- */

function query() {
  const p = new URLSearchParams({ start_date: state.from, end_date: state.to });
  if (state.tab === "sales" && state.category) p.set("category", state.category);
  return "?" + p.toString();
}

let loadToken = 0;
async function load(silent = false) {
  const tab = state.tab, token = ++loadToken;
  const panel = $("panel-" + tab);
  if (!silent) panel.classList.add("rp-loading");
  try {
    const data = await api("/" + tab + (tab === "inventory" ? "" : query()));
    if (token !== loadToken || tab !== state.tab) return;                       // a newer request replaced this one
    const json = JSON.stringify(data);
    const unchanged = state.lastJson[tab] === json;
    state.lastJson[tab] = json;
    state.data[tab] = data;

    if (tab === "inventory") {
      const changed = new Set();
      data.products.forEach(p => { if (state.stock.has(p.product_id) && state.stock.get(p.product_id) !== p.stock) changed.add(p.product_id); });
      state.stock = new Map(data.products.map(p => [p.product_id, p.stock]));
      if (!unchanged || !silent) renderInventory(changed);
      setLive(true);
    } else if (!unchanged || !silent) {
      tab === "sales" ? renderSales() : renderCustomers();
    }
  } catch (err) {
    if (err.status === 401) { window.location.href = "login.html"; return; }
    if (err.status === 403) { $("rp-main").hidden = true; $("denied").hidden = false; return; }
    if (tab === "inventory" && silent) setLive(false);
    else if (!silent) toast(err.message, true);
  } finally {
    panel.classList.remove("rp-loading");
  }
}

function schedule() {
  clearInterval(state.timer);
  state.timer = setInterval(() => { if (!document.hidden) load(true); }, POLL_MS[state.tab]);
}

/* ---------- controls ---------- */

function setRange(from, to, preset) {
  state.from = from; state.to = to;
  $("rp-from").value = from; $("rp-to").value = to;
  $("rp-day").value = from === to ? from : "";
  document.querySelectorAll(".rp-chip").forEach(b => b.classList.toggle("on", b.dataset.preset === preset));
}

function applyPreset(name) {
  const today = new Date();
  if (name === "today") setRange(iso(today), iso(today), name);
  else if (name === "7") setRange(iso(addDays(today, -6)), iso(today), name);
  else if (name === "30") setRange(iso(addDays(today, -29)), iso(today), name);
  else if (name === "month") setRange(iso(new Date(today.getFullYear(), today.getMonth(), 1)), iso(today), name);
  else if (name === "lastmonth") setRange(iso(new Date(today.getFullYear(), today.getMonth() - 1, 1)), iso(new Date(today.getFullYear(), today.getMonth(), 0)), name);
  load();
}

function showTab(name) {
  state.tab = name;
  document.querySelectorAll(".rp-tab").forEach(b => b.setAttribute("aria-selected", String(b.dataset.tab === name)));
  ["inventory", "sales", "customers"].forEach(n => { $("panel-" + n).hidden = n !== name; });
  $("rp-filters").hidden = name === "inventory";
  $("rp-cat-wrap").hidden = name !== "sales";
  $("rp-print-title").textContent = "";
  schedule();
  load();
}

document.querySelectorAll(".rp-tab").forEach(b => b.addEventListener("click", () => showTab(b.dataset.tab)));
document.querySelectorAll(".rp-chip").forEach(b => b.addEventListener("click", () => applyPreset(b.dataset.preset)));

function onDates() {
  const from = $("rp-from").value, to = $("rp-to").value;
  if (!from || !to) return;
  if (from > to) return toast(t("err_invalid_date_range"), true);
  setRange(from, to, "");
  load();
}
$("rp-from").addEventListener("change", onDates);
$("rp-to").addEventListener("change", onDates);
$("rp-day").addEventListener("change", () => { const v = $("rp-day").value; if (v) { setRange(v, v, ""); load(); } });
$("rp-cat").addEventListener("change", () => { state.category = $("rp-cat").value; load(); });
$("sales-grain").addEventListener("click", e => {
  const b = e.target.closest("button[data-grain]");
  if (!b) return;
  state.grain = b.dataset.grain;
  document.querySelectorAll("#sales-grain button").forEach(x => x.classList.toggle("on", x === b));
  renderSales();
});

let filterTimer;
$("inv-search").addEventListener("input", () => { clearTimeout(filterTimer); filterTimer = setTimeout(() => renderInventoryRows(), 150); });
$("inv-level").addEventListener("change", () => renderInventoryRows());
$("inv-cat").addEventListener("change", () => renderInventoryRows());

$("btn-refresh").addEventListener("click", () => load());

$("btn-csv").addEventListener("click", () => {
  const d = state.data[state.tab];
  if (!d) return;
  const stamp = iso(new Date());
  if (state.tab === "inventory") {
    downloadCsv(`inventory-report-${stamp}.csv`,
      ["Product", "Product ID", "Category", "Available quantity", "Alert threshold", "Level", "Last restocked"],
      filteredProducts().map(p => [p.name, productCode(p.product_id), p.category, p.stock, p.threshold, p.level, p.last_restocked || ""]));
  } else if (state.tab === "sales") {
    downloadCsv(`sales-report-${d.start_date}_${d.end_date}.csv`,
      ["Product", "Category", "Sold quantity", "Revenue (before tax)", "Period"],
      d.products.map(p => [p.name, p.category, p.quantity, p.revenue.toFixed(2), `${d.start_date} to ${d.end_date}`]));
  } else {
    downloadCsv(`customer-activity-${d.start_date}_${d.end_date}.csv`,
      ["Date", "Total customers", "New customers", "Returning customers", "Guests"],
      d.daily.map(x => [x.date, x.total, x.new, x.returning, x.guests]));
  }
});

/* ---------- "Save as PDF" options ----------
   The button opens a small dialog; the chosen options are remembered (localStorage) and applied as
   "pr-*" classes on <html> only while printing. The print rules are in reports.css. */

const PDF_KEY = "smartstore-pdf-options";
const PDF_CHOICES = {
  orientation: ["landscape", "portrait"], paper: ["letter", "a4"],
  text: ["small", "normal", "large"], color: ["color", "bw"],
};
const PDF_FLAGS = { stats: true, charts: true, tables: true, daily: true, heading: true, onlyLow: false };
const PDF_DEFAULTS = { orientation: "landscape", paper: "letter", text: "normal", color: "color", ...PDF_FLAGS };

function cleanPdfOptions(raw) {            // never trust stored values
  const out = { ...PDF_DEFAULTS };
  if (!raw || typeof raw !== "object") return out;
  for (const [key, allowed] of Object.entries(PDF_CHOICES)) if (allowed.includes(raw[key])) out[key] = raw[key];
  for (const key of Object.keys(PDF_FLAGS)) if (typeof raw[key] === "boolean") out[key] = raw[key];
  return out;
}

let pdfOptions = (() => {
  try { return cleanPdfOptions(JSON.parse(localStorage.getItem(PDF_KEY))); } catch (e) { return { ...PDF_DEFAULTS }; }
})();

function fillPdfForm(o) {
  Object.keys(PDF_CHOICES).forEach(k => { $("pdf-" + k).value = o[k]; });
  Object.keys(PDF_FLAGS).forEach(k => { $("pdf-" + k).checked = o[k]; });
}

function readPdfForm() {
  const raw = {};
  Object.keys(PDF_CHOICES).forEach(k => { raw[k] = $("pdf-" + k).value; });
  Object.keys(PDF_FLAGS).forEach(k => { raw[k] = $("pdf-" + k).checked; });
  return cleanPdfOptions(raw);
}

function openPdfDialog() {
  fillPdfForm(pdfOptions);
  $("pdf-row-daily").hidden = state.tab !== "customers";      // only the Customers tab has this table
  $("pdf-row-onlyLow").hidden = state.tab !== "inventory";    // only the Inventory tab has stock levels
  $("dlg-pdf").showModal();
}

function applyPrintOptions() {
  const o = pdfOptions, root = document.documentElement;
  let style = $("pdf-page-style");
  if (!style) { style = document.createElement("style"); style.id = "pdf-page-style"; document.head.appendChild(style); }
  style.textContent = `@page { size: ${o.paper === "a4" ? "A4" : "letter"} ${o.orientation}; margin: 12mm; }`;
  root.classList.toggle("pr-hide-stats", !o.stats);
  root.classList.toggle("pr-hide-charts", !o.charts);
  root.classList.toggle("pr-hide-tables", !o.tables);
  root.classList.toggle("pr-no-daily", !o.daily);
  root.classList.toggle("pr-no-heading", !o.heading);
  root.classList.toggle("pr-only-low", o.onlyLow && state.tab === "inventory");
  root.classList.toggle("pr-bw", o.color === "bw");
  root.classList.remove("pr-text-small", "pr-text-large");
  if (o.text !== "normal") root.classList.add("pr-text-" + o.text);
}

function clearPrintOptions() {
  const root = document.documentElement;
  [...root.classList].filter(c => c.startsWith("pr-")).forEach(c => root.classList.remove(c));
  const style = $("pdf-page-style");
  if (style) style.textContent = "";
}

$("btn-pdf").addEventListener("click", openPdfDialog);
$("pdf-reset").addEventListener("click", () => fillPdfForm(PDF_DEFAULTS));
$("dlg-pdf").querySelectorAll("[data-close]").forEach(b => b.addEventListener("click", () => $("dlg-pdf").close()));
$("form-pdf").addEventListener("submit", event => {
  event.preventDefault();
  pdfOptions = readPdfForm();
  try { localStorage.setItem(PDF_KEY, JSON.stringify(pdfOptions)); } catch (e) { /* private mode: just don't remember */ }
  $("dlg-pdf").close();
  setTimeout(() => window.print(), 100);                       // let the dialog disappear first
});

window.addEventListener("beforeprint", () => {                  // also runs for Ctrl+P
  applyPrintOptions();
  const d = state.data[state.tab];
  const period = d && d.start_date ? " · " + periodText(d.start_date, d.end_date) : "";
  const note = pdfOptions.onlyLow && state.tab === "inventory" ? " · " + t("rp_pdf_low_note") : "";
  const when = new Date().toLocaleString(SmartStore.lang === "fr" ? "fr-CA" : "en-CA");
  $("rp-print-title").textContent = `SmartStore — ${t("rp_tab_" + state.tab)}${period}${note} · ${t("rp_generated", { when })}`;
  document.querySelectorAll(".rp-details").forEach(el => { el.open = pdfOptions.daily; });
});
window.addEventListener("afterprint", clearPrintOptions);

document.addEventListener("smartstore:languagechange", () => {
  SmartStore.apply();
  renderInventory(); renderSales(); renderCustomers();
  if (state.data.inventory) setLive(true);
  schedule();
});
document.addEventListener("visibilitychange", () => { if (!document.hidden) load(true); });

/* ---------- start ---------- */

(async function start() {
  SmartStore.apply();
  const today = new Date();
  setRange(iso(addDays(today, -29)), iso(today), "30");
  try {
    state.data.inventory = await api("/inventory");
  } catch (err) {
    if (err.status === 401) { window.location.href = "login.html"; return; }
    if (err.status === 403) { $("denied").hidden = false; return; }
    $("rp-main").hidden = false;
    toast(err.message, true);
    return;
  }
  $("rp-main").hidden = false;
  state.lastJson.inventory = JSON.stringify(state.data.inventory);
  state.stock = new Map(state.data.inventory.products.map(p => [p.product_id, p.stock]));
  showTab("inventory");
})();