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

  function renderSwitcher() {
    if (document.getElementById("tt-store-lang-switcher")) return;
    var wrap = document.createElement("div");
    wrap.id = "tt-store-lang-switcher";
    wrap.setAttribute("data-tt-no-translate", "1");
    wrap.style.cssText =
      "position:fixed;left:16px;bottom:16px;z-index:2147483000;display:flex;gap:4px;padding:6px 8px;" +
      "background:#121212;color:#fff;border:1px solid rgba(255,255,255,0.18);border-radius:9999px;" +
      "font-family:system-ui,-apple-system,sans-serif;font-size:11px;font-weight:700;letter-spacing:0.06em;" +
      "box-shadow:0 6px 20px rgba(0,0,0,0.28);";

    function updateButtons() {
      var btns = wrap.querySelectorAll("button");
      for (var i = 0; i < btns.length; i++) {
        var code = btns[i].getAttribute("data-lang");
        var active = code === currentLang;
        btns[i].style.background = active ? "#FF4F00" : "transparent";
        btns[i].style.color = active ? "#fff" : "rgba(255,255,255,0.75)";
      }
    }

    for (var i = 0; i < LANGS.length; i++) {
      (function (code) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.textContent = code.toUpperCase();
        btn.setAttribute("data-lang", code);
        btn.style.cssText =
          "border:none;border-radius:9999px;padding:4px 8px;cursor:pointer;font-size:11px;font-weight:700;text-transform:uppercase;";
        btn.addEventListener("click", function () {
          currentLang = code;
          try {
            localStorage.setItem(STORAGE_LANG, code);
          } catch (_) {}
          updateButtons();
          applyTranslations();
        });
        wrap.appendChild(btn);
      })(LANGS[i]);
    }

    updateButtons();
    document.body.appendChild(wrap);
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
