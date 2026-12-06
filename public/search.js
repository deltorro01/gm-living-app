// Header search: suggestions as you type, for every page.
//
// The search box (src/SiteHeader.jsx) is a plain form that goes to /areas, so
// it works without this script. With it, typing shows up to 8 matching areas,
// boroughs and cities from /search-index.json (written at build time by
// scripts/prerender.mjs, downloaded the first time someone uses the box).
// Arrow keys move through the suggestions, Enter opens one, Escape closes.
// Nothing typed here is sent anywhere: the matching happens in the browser.
//
// On the finder pages the app redraws the page after it loads, so this script
// listens on the whole document rather than on the box itself.
//
// On /areas?q=..., it also narrows the full list of areas to the search.

(function () {
  var MAX = 8;
  var index = null;
  var loading = null;
  var active = -1;
  var matches = [];

  // "Newton-le-Willows" and "newton le willows" match; "St." and "Saint" too.
  function norm(text) {
    return String(text)
      .toLowerCase()
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/\bsaint\b/g, "st")
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  }

  function load() {
    if (index) return Promise.resolve(index);
    if (!loading) {
      loading = fetch("/search-index.json")
        .then(function (res) {
          if (!res.ok) throw new Error("search index " + res.status);
          return res.json();
        })
        .then(function (items) {
          index = items.map(function (item) {
            return Object.assign({ key: norm(item.name), all: norm(item.name + " " + item.detail) }, item);
          });
          return index;
        })
        .catch(function () {
          loading = null; // try again next time
          return [];
        });
    }
    return loading;
  }

  // Best first: names that start with the search, then names with a word that
  // starts with it, then anything that mentions it (e.g. the borough).
  function search(query) {
    var q = norm(query);
    if (!q || !index) return [];
    var scored = [];
    for (var i = 0; i < index.length; i++) {
      var item = index[i];
      var score;
      if (item.key === q) score = 0;
      else if (item.key.indexOf(q) === 0) score = 1;
      else if ((" " + item.key).indexOf(" " + q) !== -1) score = 2;
      else if (item.key.indexOf(q) !== -1) score = 3;
      else if (item.all.indexOf(q) !== -1) score = 4;
      else continue;
      // Cities before boroughs before areas when equally good.
      var kind = item.kind === "City" ? 0 : item.kind === "Borough" ? 1 : 2;
      scored.push({ item: item, rank: score * 10 + kind });
    }
    scored.sort(function (a, b) {
      return a.rank - b.rank || a.item.name.localeCompare(b.item.name);
    });
    return scored.slice(0, MAX).map(function (s) {
      return s.item;
    });
  }

  function parts(input) {
    var form = input.closest("form");
    return { form: form, list: form && form.querySelector(".site-search-results") };
  }

  function close(input) {
    var list = parts(input).list;
    if (!list) return;
    list.hidden = true;
    list.innerHTML = "";
    input.setAttribute("aria-expanded", "false");
    input.removeAttribute("aria-activedescendant");
    active = -1;
    matches = [];
  }

  function render(input) {
    var list = parts(input).list;
    if (!list) return;
    list.innerHTML = "";
    if (!input.value.trim()) return close(input);
    if (!matches.length) {
      var empty = document.createElement("li");
      empty.className = "site-search-empty";
      empty.setAttribute("role", "option");
      empty.setAttribute("aria-disabled", "true");
      empty.textContent = "No matching areas. Try a city: Manchester, Liverpool, Leeds or Sheffield.";
      list.appendChild(empty);
    }
    matches.forEach(function (item, i) {
      var li = document.createElement("li");
      li.id = "site-search-option-" + i;
      li.setAttribute("role", "option");
      li.setAttribute("aria-selected", i === active ? "true" : "false");
      var a = document.createElement("a");
      a.href = item.url;
      a.tabIndex = -1;
      var name = document.createElement("span");
      name.className = "site-search-name";
      name.textContent = item.name;
      var detail = document.createElement("span");
      detail.className = "site-search-detail";
      detail.textContent = item.detail;
      a.appendChild(name);
      a.appendChild(detail);
      li.appendChild(a);
      list.appendChild(li);
    });
    list.hidden = false;
    input.setAttribute("aria-expanded", "true");
    if (active >= 0) input.setAttribute("aria-activedescendant", "site-search-option-" + active);
    else input.removeAttribute("aria-activedescendant");
  }

  function isSearchBox(el) {
    return el && el.classList && el.classList.contains("site-search-input");
  }

  document.addEventListener("focusin", function (e) {
    if (isSearchBox(e.target)) load();
  });

  document.addEventListener("input", function (e) {
    var input = e.target;
    if (!isSearchBox(input)) return;
    load().then(function () {
      matches = search(input.value);
      active = -1;
      render(input);
    });
  });

  document.addEventListener("keydown", function (e) {
    var input = e.target;
    if (!isSearchBox(input)) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (!matches.length) return;
      e.preventDefault();
      active = e.key === "ArrowDown" ? (active + 1) % matches.length : (active - 1 + matches.length) % matches.length;
      render(input);
    } else if (e.key === "Enter") {
      // Enter opens the highlighted suggestion, or the best match if there is one.
      var pick = matches[active >= 0 ? active : 0];
      if (pick) {
        e.preventDefault();
        window.location.href = pick.url;
      }
    } else if (e.key === "Escape") {
      close(input);
    }
  });

  // Close when clicking or tabbing away from the search.
  document.addEventListener("focusout", function (e) {
    if (!isSearchBox(e.target)) return;
    var input = e.target;
    setTimeout(function () {
      var form = parts(input).form;
      if (form && !form.contains(document.activeElement)) close(input);
    }, 150);
  });
  document.addEventListener("mousedown", function (e) {
    var open = document.querySelector(".site-search-input[aria-expanded='true']");
    if (open && !open.closest("form").contains(e.target)) close(open);
  });

  // /areas?q=...: narrow the full list to the search.
  function filterAllAreas() {
    if (window.location.pathname.replace(/\/$/, "") !== "/areas") return;
    var q = norm(new URLSearchParams(window.location.search).get("q") || "");
    var input = document.querySelector(".site-search-input");
    if (input && !input.value) input.value = new URLSearchParams(window.location.search).get("q") || "";
    if (!q) return;
    var shown = 0;
    document.querySelectorAll("[data-search-name]").forEach(function (li) {
      var hit = norm(li.getAttribute("data-search-name")).indexOf(q) !== -1;
      li.hidden = !hit;
      if (hit) shown++;
    });
    document.querySelectorAll("[data-search-group]").forEach(function (group) {
      group.hidden = !group.querySelector("[data-search-name]:not([hidden])");
    });
    var summary = document.querySelector("[data-search-summary]");
    if (summary) summary.textContent = shown + " " + (shown === 1 ? "area matches" : "areas match") + " “" + q + "”.";
    var none = document.querySelector(".search-no-results");
    if (none) none.hidden = shown > 0;
    if (!shown) document.querySelectorAll("[data-search-group]").forEach(function (g) { g.hidden = false; });
    if (!shown) document.querySelectorAll("[data-search-name]").forEach(function (li) { li.hidden = false; });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", filterAllAreas);
  else filterAllAreas();
})();
