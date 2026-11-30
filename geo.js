/* Free Tools Hub — geo-adaptive display.
 * Tier 1 first (US default). If the visitor is elsewhere, adapt by locale:
 * currency (USD fallback), units (US = imperial default, others metric),
 * date format (US MM/DD/YYYY, most others DD/MM/YYYY).
 * Manual switcher overrides auto-detection and is saved in localStorage.
 * Money is NEVER converted by an exchange rate here — the visitor types
 * amounts in their own currency, and every tool formats results in the
 * selected currency via Intl.NumberFormat (formatMoney).
 */
(function () {
  "use strict";
  var LOCALES = {
    "en-US": { country: "United States", currency: "USD", units: "imperial", date: "MM/DD/YYYY", symbol: "$" },
    "en-GB": { country: "United Kingdom", currency: "GBP", units: "metric", date: "DD/MM/YYYY", symbol: "£" },
    "en-CA": { country: "Canada", currency: "CAD", units: "metric", date: "DD/MM/YYYY", symbol: "$" },
    "en-AU": { country: "Australia", currency: "AUD", units: "metric", date: "DD/MM/YYYY", symbol: "$" },
    "en-NZ": { country: "New Zealand", currency: "NZD", units: "metric", date: "DD/MM/YYYY", symbol: "$" },
    "en-IN": { country: "India", currency: "INR", units: "metric", date: "DD/MM/YYYY", symbol: "₹" },
    "en-IE": { country: "Ireland", currency: "EUR", units: "metric", date: "DD/MM/YYYY", symbol: "€" },
    "de-DE": { country: "Germany", currency: "EUR", units: "metric", date: "DD/MM/YYYY", symbol: "€" },
    "fr-FR": { country: "France", currency: "EUR", units: "metric", date: "DD/MM/YYYY", symbol: "€" },
    "es-ES": { country: "Spain", currency: "EUR", units: "metric", date: "DD/MM/YYYY", symbol: "€" },
    "it-IT": { country: "Italy", currency: "EUR", units: "metric", date: "DD/MM/YYYY", symbol: "€" },
    "nl-NL": { country: "Netherlands", currency: "EUR", units: "metric", date: "DD/MM/YYYY", symbol: "€" },
    "ja-JP": { country: "Japan", currency: "JPY", units: "metric", date: "YYYY/MM/DD", symbol: "¥" },
    "zh-CN": { country: "China", currency: "CNY", units: "metric", date: "YYYY/MM/DD", symbol: "¥" },
    "pt-BR": { country: "Brazil", currency: "BRL", units: "metric", date: "DD/MM/YYYY", symbol: "R$" },
    "en-ZA": { country: "South Africa", currency: "ZAR", units: "metric", date: "DD/MM/YYYY", symbol: "R" },
    "en-SG": { country: "Singapore", currency: "SGD", units: "metric", date: "DD/MM/YYYY", symbol: "$" },
    "en-AE": { country: "UAE", currency: "AED", units: "metric", date: "DD/MM/YYYY", symbol: "د.إ" }
  };
  var FALLBACK = { country: "United States", currency: "USD", units: "imperial", date: "MM/DD/YYYY", symbol: "$" };

  function detect() {
    try {
      var saved = JSON.parse(localStorage.getItem("fth-geo") || "null");
      if (saved && saved.locale) return saved;
    } catch (e) {}
    var lang = (navigator.language || navigator.userLanguage || "en-US");
    var entry = LOCALES[lang] || LOCALES[lang.slice(0, 2) + "-" + lang.slice(3).toUpperCase()] || null;
    if (!entry) {
      var base = lang.slice(0, 2);
      var match = Object.keys(LOCALES).filter(function (k) { return k.indexOf(base + "-") === 0; })[0];
      entry = match ? LOCALES[match] : FALLBACK;
    }
    return { locale: lang, country: entry.country, currency: entry.currency, units: entry.units, date: entry.date, symbol: entry.symbol };
  }

  var geo = detect();
  // Auto-switch unit toggles: mark metric defaults so calculators can pre-select them.
  function applyGeo() {
    document.documentElement.setAttribute("data-locale", geo.locale || "en-US");
    document.documentElement.setAttribute("data-currency", geo.currency);
    document.documentElement.setAttribute("data-units", geo.units);
    var els = document.querySelectorAll("[data-geo-country]");
    els.forEach(function (el) { el.textContent = geo.country; });
    var cur = document.querySelectorAll("[data-geo-currency]");
    cur.forEach(function (el) { el.textContent = geo.currency; });
    // Currency symbols in tool labels: <span class="cur-sym">$</span> shows the selected symbol.
    document.querySelectorAll(".cur-sym").forEach(function (el) { el.textContent = geo.symbol; });
    // Unit toggle defaults: any select[data-units-toggle] gets the locale default.
    document.querySelectorAll("select[data-units-toggle]").forEach(function (sel) {
      if (!sel.dataset.userChanged) sel.value = geo.units;
    });
    // Money display: keep USD visible as fallback next to local currency label.
    document.querySelectorAll(".money[data-amount]").forEach(function (el) {
      var amt = parseFloat(el.getAttribute("data-amount"));
      if (isNaN(amt)) return;
      try {
        var local = new Intl.NumberFormat(geo.locale || "en-US", { style: "currency", currency: geo.currency }).format(amt);
        el.textContent = geo.currency === "USD" ? local : local + " (USD " + amt.toLocaleString("en-US", { style: "currency", currency: "USD" }) + ")";
      } catch (e) { el.textContent = "$" + amt.toFixed(2); }
    });
  }

  function formatDate(d) {
    if (!(d instanceof Date) || isNaN(d)) return "";
    var dd = String(d.getDate()).padStart(2, "0");
    var mm = String(d.getMonth() + 1).padStart(2, "0");
    var yyyy = d.getFullYear();
    if (geo.date === "MM/DD/YYYY") return mm + "/" + dd + "/" + yyyy;
    if (geo.date === "YYYY/MM/DD") return yyyy + "/" + mm + "/" + dd;
    return dd + "/" + mm + "/" + yyyy;
  }

  /* Format a money amount in the visitor's selected currency (same number —
   * no exchange-rate conversion; the visitor types amounts in their own
   * currency). Every tool page's fmtMoney() delegates here. */
  function formatMoney(n) {
    var amt = Number(n);
    if (!isFinite(amt)) return "";
    try {
      return new Intl.NumberFormat(geo.locale || "en-US", { style: "currency", currency: geo.currency }).format(amt);
    } catch (e) {
      return (geo.symbol || "$") + amt.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }
  }

  function buildSwitcher(host) {
    if (!host) return;
    var label = document.createElement("label");
    label.className = "geo";
    label.innerHTML = "🌍 <span data-geo-country></span> · <span data-geo-currency></span> ";
    var sel = document.createElement("select");
    sel.setAttribute("aria-label", "Choose your country");
    Object.keys(LOCALES).forEach(function (k) {
      var o = document.createElement("option");
      o.value = k; o.textContent = LOCALES[k].country + " (" + LOCALES[k].currency + ")";
      if (LOCALES[k].country === geo.country) o.selected = true;
      sel.appendChild(o);
    });
    sel.addEventListener("change", function () {
      var e = LOCALES[sel.value] || FALLBACK;
      geo = { locale: sel.value, country: e.country, currency: e.currency, units: e.units, date: e.date, symbol: e.symbol };
      try { localStorage.setItem("fth-geo", JSON.stringify(geo)); } catch (err) {}
      applyGeo();
      /* Re-run the visible tool so its amounts re-render in the new currency.
       * Skip tools that speak (text-to-speech): re-running would replay audio. */
      try {
        var res = document.getElementById("result");
        if (res && res.classList.contains("show") && typeof runTool === "function" &&
            !(typeof calcTool === "function" && String(calcTool).indexOf("speechSynthesis") !== -1)) {
          runTool();
        }
      } catch (err2) {}
    });
    label.appendChild(sel);
    host.appendChild(label);
  }

  window.FreeToolsGeo = { geo: geo, formatDate: formatDate, formatMoney: formatMoney, applyGeo: applyGeo, locales: LOCALES };
  document.addEventListener("DOMContentLoaded", function () {
    buildSwitcher(document.getElementById("geo-switcher"));
    applyGeo();
  });
})();
