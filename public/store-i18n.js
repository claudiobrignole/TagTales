/**
 * TagTales Store Translator (Gemini API + Firestore cache)
 * Sostituisce Google Translate su https://store.aelle.hiphop
 *
 * Installazione su Fourthwall (Settings -> Site Design / Custom Code -> Footer):
 *   <script src="https://tagtalesgallery.com/store-i18n.js" defer></script>
 */
(function () {
  "use strict";

  var API_URL = "https://tagtalesgallery.com/api/store/translate";
  var LANGS = ["en", "it", "fr", "de", "es"];
  var STORAGE_LANG = "tt_store_lang";
  var STORAGE_CACHE_PREFIX = "tt_store_tr_v1_";
  var SKIP_TAGS = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, CODE: 1, PRE: 1, TEXTAREA: 1, INPUT: 1, SELECT: 1, OPTION: 1, SVG: 1 };
  var SKIP_TEXT_RE = /^[\s\d.,€$£¥%+\-×x"'°/#:()]+$|^(XXS|XS|S|M|L|XL|XXL|2XL|3XL|4XL|5XL|USD|EUR|GBP|CHF)$/i;

  var originals = new WeakMap();
  var memCache = {};
  var currentLang = "en";
  var pendingTimer = null;
  var translating = false;
  var backoffUntil = 0;

  function detectInitialLang() {
    try {
      var params = new URLSearchParams(window.location.search);
      var q = (params.get("lang") || "").toLowerCase().slice(0, 2);
      if (LANGS.indexOf(q) !== -1) {
        localStorage.setItem(STORAGE_LANG, q);
        return q;
      }
      var saved = (localStorage.getItem(STORAGE_LANG) || "").toLowerCase();
      if (LANGS.indexOf(saved) !== -1) return saved;
    } catch (_) {}
    var nav = ((navigator.language || "en").toLowerCase()).slice(0, 2);
    return LANGS.indexOf(nav) !== -1 ? nav : "en";
  }

  function loadLangCache(lang) {
    if (memCache[lang]) return memCache[lang];
    try {
      var raw = localStorage.getItem(STORAGE_CACHE_PREFIX + lang);
      memCache[lang] = raw ? JSON.parse(raw) : {};
    } catch (_) {
      memCache[lang] = {};
    }
    return memCache[lang];
  }

  function saveLangCache(lang, map) {
    memCache[lang] = map;
    try {
      var keys = Object.keys(map);
      if (keys.length > 600) {
        var trimmed = {};
        for (var i = keys.length - 500; i < keys.length; i++) trimmed[keys[i]] = map[keys[i]];
        map = trimmed;
        memCache[lang] = map;
      }
      localStorage.setItem(STORAGE_CACHE_PREFIX + lang, JSON.stringify(map));
    } catch (_) {}
  }

  function isSkippableNode(node) {
    var parent = node.parentElement;
    if (!parent) return true;
    if (SKIP_TAGS[parent.tagName]) return true;
    if (parent.closest && parent.closest("[data-tt-no-translate]")) return true;
    return false;
  }

  function collectTextNodes() {
    var nodes = [];
    if (!document.body) return nodes;
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null);
    var node;
    while ((node = walker.nextNode())) {
      if (isSkippableNode(node)) continue;
      var raw = originals.has(node) ? originals.get(node) : node.nodeValue;
      if (!raw) continue;
      var trimmed = raw.trim();
      if (trimmed.length < 2 || trimmed.length > 1800) continue;
      if (SKIP_TEXT_RE.test(trimmed)) continue;
      if (!originals.has(node)) originals.set(node, raw);
      nodes.push({ node: node, raw: raw, trimmed: trimmed });
    }
    return nodes;
  }

  function replacePreservingWhitespace(raw, translated) {
    var lead = raw.match(/^\s*/)[0];
    var tail = raw.match(/\s*$/)[0];
    return lead + translated + tail;
  }

  function applyTranslations() {
    if (translating) return;
    if (Date.now() < backoffUntil) return;
    renderSwitcher();
    var items = collectTextNodes();
    if (currentLang === "en") {
      for (var i = 0; i < items.length; i++) {
        if (items[i].node.nodeValue !== items[i].raw) {
          items[i].node.nodeValue = items[i].raw;
        }
      }
      return;
    }

    var cache = loadLangCache(currentLang);
    var missingSet = {};
    var missingList = [];

    for (var j = 0; j < items.length; j++) {
      var item = items[j];
      var hit = cache[item.trimmed];
      if (hit) {
        var nextVal = replacePreservingWhitespace(item.raw, hit);
        if (item.node.nodeValue !== nextVal) item.node.nodeValue = nextVal;
      } else if (!missingSet[item.trimmed]) {
        missingSet[item.trimmed] = true;
        missingList.push(item.trimmed);
      }
    }

    if (missingList.length === 0) return;

    translating = true;
    var targetLang = currentLang;
    var batch = missingList.slice(0, 50);

    fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lang: targetLang, texts: batch }),
    })
      .then(function (res) {
        if (!res.ok) {
          backoffUntil = Date.now() + 30000;
          return null;
        }
        return res.json();
      })
      .then(function (data) {
        if (!data || !data.translations) return;
        var updated = loadLangCache(targetLang);
        var keys = Object.keys(data.translations);
        for (var k = 0; k < keys.length; k++) {
          updated[keys[k]] = data.translations[keys[k]];
        }
        saveLangCache(targetLang, updated);
      })
      .catch(function () {})
      .finally(function () {
        translating = false;
        if (currentLang === targetLang) {
          var freshItems = collectTextNodes();
          var latestCache = loadLangCache(targetLang);
          for (var m = 0; m < freshItems.length; m++) {
            var tr = latestCache[freshItems[m].trimmed];
            if (tr) {
              freshItems[m].node.nodeValue = replacePreservingWhitespace(freshItems[m].raw, tr);
            }
          }
          if (missingList.length > 50) scheduleApply(400);
        }
      });
  }

  function scheduleApply(delay) {
    if (pendingTimer) clearTimeout(pendingTimer);
    pendingTimer = setTimeout(applyTranslations, delay || 250);
  }

  function buildLangSelect() {
    var select = document.createElement("select");
    select.setAttribute("aria-label", "Language");
    select.setAttribute("data-tt-no-translate", "1");
    select.setAttribute("data-tt-lang-select", "1");
    var arrowSvg = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' viewBox='0 0 10 6'%3E%3Cpath fill='%23121212' d='M0 .8L1 0l4 4 4-4 1 .8-5 5z'/%3E%3C/svg%3E\")";
    select.style.cssText =
      "appearance:none;-webkit-appearance:none;background-color:rgba(18,18,18,0.06);" +
      "background-image:" + arrowSvg + ";background-repeat:no-repeat;background-position:right 6px center;" +
      "color:inherit;border:1px solid rgba(18,18,18,0.18);border-radius:9999px;" +
      "padding:3px 18px 3px 8px;font-family:inherit;font-size:11px;font-weight:700;" +
      "letter-spacing:0.05em;text-transform:uppercase;cursor:pointer;line-height:1.2;margin:0;";

    for (var i = 0; i < LANGS.length; i++) {
      var opt = document.createElement("option");
      opt.value = LANGS[i];
      opt.textContent = LANGS[i].toUpperCase();
      opt.style.color = "#121212";
      opt.style.backgroundColor = "#ffffff";
      select.appendChild(opt);
    }
    select.value = currentLang;

    select.addEventListener("change", function () {
      currentLang = select.value;
      try {
        localStorage.setItem(STORAGE_LANG, currentLang);
      } catch (_) {}
      var allSelects = document.querySelectorAll("select[data-tt-lang-select]");
      for (var j = 0; j < allSelects.length; j++) {
        if (allSelects[j].value !== currentLang) allSelects[j].value = currentLang;
      }
      applyTranslations();
    });

    return select;
  }

  function renderSwitcher() {
    var allSelects = document.querySelectorAll("select[data-tt-lang-select]");
    for (var s = 0; s < allSelects.length; s++) {
      if (allSelects[s].value !== currentLang) allSelects[s].value = currentLang;
    }

    var placed = false;

    // Mobile: a sinistra accanto al menu hamburger (.header__mobile-menu ha già hidden@sm di Fourthwall)
    var mobileMenu = document.querySelector(".header__mobile-menu");
    if (mobileMenu) {
      placed = true;
      if (!document.getElementById("tt-store-lang-style")) {
        var style = document.createElement("style");
        style.id = "tt-store-lang-style";
        style.textContent =
          "@media (max-width: 767px) { .header__mobile-menu { display: flex !important; flex-direction: row !important; align-items: center !important; flex-wrap: nowrap !important; gap: 10px !important; } .header__mobile-menu > .header__icon { flex: 0 0 auto; } }";
        document.head.appendChild(style);
      }
      if (!document.getElementById("tt-store-lang-mobile")) {
        var mWrap = document.createElement("span");
        mWrap.id = "tt-store-lang-mobile";
        mWrap.setAttribute("data-tt-no-translate", "1");
        mWrap.style.cssText = "display:inline-flex;align-items:center;flex:0 0 auto;";
        mWrap.appendChild(buildLangSelect());
        mobileMenu.appendChild(mWrap);
      }
    }

    // Desktop: a destra nella barra icone (solo visible@sm come il selettore valuta USD)
    var headerList = document.querySelector(".header__icons ul.header__list, .header__icons ul");
    if (headerList) {
      placed = true;
      if (!document.getElementById("tt-store-lang-desktop")) {
        var li = document.createElement("li");
        li.id = "tt-store-lang-desktop";
        li.className = "header__list-item visible@sm";
        li.setAttribute("data-tt-no-translate", "1");
        li.style.cssText = "align-items:center;margin-right:4px;";
        li.appendChild(buildLangSelect());
        headerList.insertBefore(li, headerList.firstChild);
      }
    }

    if (placed) return;

    // Fallback se una pagina non ha l'header standard
    if (!document.getElementById("tt-store-lang-fallback")) {
      var wrap = document.createElement("div");
      wrap.id = "tt-store-lang-fallback";
      wrap.setAttribute("data-tt-no-translate", "1");
      wrap.style.cssText =
        "position:fixed;top:12px;right:12px;z-index:2147483000;background:#ffffff;color:#121212;" +
        "border-radius:9999px;box-shadow:0 4px 14px rgba(0,0,0,0.15);";
      wrap.appendChild(buildLangSelect());
      document.body.appendChild(wrap);
    }
  }

  function boot() {
    currentLang = detectInitialLang();
    renderSwitcher();
    applyTranslations();

    var observer = new MutationObserver(function () {
      if (currentLang !== "en") scheduleApply(350);
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
