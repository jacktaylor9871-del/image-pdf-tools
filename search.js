/* Free Tools Hub — live search over tools-index.json (all 1540 tools).
 * Type to see up to 8 suggestions; Enter / "View all" shows every match.
 * Matches tool name and category. No tracking, runs fully in the browser.
 */
(function () {
  "use strict";
  var index = null;
  var input = null, sugg = null, results = null, countEl = null;

  function loadIndex() {
    if (index) return Promise.resolve(index);
    var base = (document.querySelector('meta[name="fth-base"]') || {}).content || "";
    return fetch(base + "tools-index.json")
      .then(function (r) { return r.json(); })
      .then(function (j) { index = j; return j; })
      .catch(function () { index = []; return index; });
  }

  function search(q) {
    q = (q || "").trim().toLowerCase();
    if (!q || !index) return [];
    var words = q.split(/\s+/);
    var scored = [];
    index.forEach(function (t) {
      var name = t.name.toLowerCase();
      var hay = (t.name + " " + t.category + " " + t.slug).toLowerCase();
      var nameWords = name.split(/[^a-z0-9]+/);
      var ok = words.every(function (w) { return hay.indexOf(w) !== -1; });
      if (!ok) return;
      // Rank whole-word name matches first ("age" must not rank "mortgage" above "age calculator").
      var score = 0;
      if (name === q) score += 5;
      else if (name.indexOf(q) === 0) score += 2;
      words.forEach(function (w) {
        if (nameWords.indexOf(w) !== -1) score += 3;
        else if (name.indexOf(w) === 0) score += 2;
        else score += 1;
      });
      // Built tools (real local pages) rank above unbuilt "coming soon" entries
      // with the same name, e.g. base64-encoder over base64-encoder-developer-seo.
      if (t.url && t.url.indexOf("tools/") === 0) score += 10;
      scored.push({ t: t, score: score });
    });
    scored.sort(function (a, b) { return b.score - a.score || a.t.name.localeCompare(b.t.name); });
    return scored.map(function (x) { return x.t; });
  }

  function toolUrl(t) {
    if (/^https?:\/\//.test(t.url)) return t.url; // live external tool
    var base = (document.querySelector('meta[name="fth-base"]') || {}).content || "";
    return base + t.url; // tools/<slug>.html relative to hub root
  }

  function renderSuggestions(matches) {
    if (!sugg) return;
    if (!matches.length) { sugg.classList.remove("open"); sugg.innerHTML = ""; return; }
    sugg.innerHTML = "";
    matches.slice(0, 8).forEach(function (t) {
      var li = document.createElement("li");
      var a = document.createElement("a");
      a.href = toolUrl(t);
      a.textContent = t.name + " — " + t.category + (t.status === "existing" ? " ✓" : "");
      li.appendChild(a);
      sugg.appendChild(li);
    });
    sugg.classList.add("open");
  }

  function renderResults(matches, q) {
    if (!results) return;
    results.innerHTML = "";
    if (countEl) countEl.textContent = matches.length + (matches.length === 1 ? " tool found" : " tools found") + (q ? ' for "' + q + '"' : "");
    matches.slice(0, 60).forEach(function (t) {
      var a = document.createElement("a");
      a.className = "toolcard";
      a.href = toolUrl(t);
      var b = document.createElement("b"); b.textContent = t.name;
      var s = document.createElement("span");
      s.textContent = t.category + (t.status === "existing" ? " · Live" : (t.url && t.url.indexOf("tools/") === 0 ? " · Ready" : " · Coming soon in this build"));
      a.appendChild(b); a.appendChild(s);
      results.appendChild(a);
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    input = document.getElementById("tool-search");
    sugg = document.getElementById("search-suggestions");
    results = document.getElementById("search-results");
    countEl = document.getElementById("search-count");
    if (!input) return;
    loadIndex();
    input.addEventListener("input", function () {
      loadIndex().then(function () {
        var matches = search(input.value);
        renderSuggestions(matches);
        if (results) renderResults(matches, input.value);
      });
    });
    input.addEventListener("focus", function () {
      if (input.value.trim()) loadIndex().then(function () { renderSuggestions(search(input.value)); });
    });
    document.addEventListener("click", function (e) {
      if (sugg && !sugg.contains(e.target) && e.target !== input) sugg.classList.remove("open");
    });
    input.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && sugg) sugg.classList.remove("open");
    });
    // Category filter buttons
    document.querySelectorAll("[data-filter-cat]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        loadIndex().then(function () {
          var cat = btn.getAttribute("data-filter-cat");
          var matches = cat === "All" ? index : index.filter(function (t) { return t.category === cat; });
          if (results) renderResults(matches, "");
          if (countEl) countEl.textContent = matches.length + " tools in " + cat;
          var grid = document.getElementById("all-tools-grid");
          if (grid) grid.style.display = "none";
        });
      });
    });
  });
})();
