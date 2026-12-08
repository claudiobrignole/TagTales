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
  var DICT_URL = "https://tagtalesgallery.com/api/store/dictionary/";
  var LANGS = ["en", "it", "fr", "de", "es"];
  var STORAGE_LANG = "tt_store_lang";
  var STORAGE_CACHE_PREFIX = "tt_store_tr_v1_";
  var SESSION_DICT_PREFIX = "tt_store_dict_v1_";
  var SKIP_TAGS = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, CODE: 1, PRE: 1, TEXTAREA: 1, INPUT: 1, SELECT: 1, OPTION: 1, SVG: 1 };
  var SKIP_TEXT_RE = /^[\s\d.,€$£¥%+\-×x"'°/#:()]+$|^(XXS|XS|S|M|L|XL|XXL|2XL|3XL|4XL|5XL|USD|EUR|GBP|CHF)$/i;

  // Dizionario istantaneo (0ms) per le voci fisse dell'interfaccia Fourthwall
  var STATIC_UI = {
    it: {
      "Add to Cart": "Aggiungi al carrello",
      "Add to cart": "Aggiungi al carrello",
      "Shop the collection": "Scopri la collezione",
      "Shop now": "Acquista ora",
      "Shop All": "Tutti i prodotti",
      "Shop all": "Tutti i prodotti",
      "All Products": "Tutti i prodotti",
      "All products": "Tutti i prodotti",
      "View all": "Vedi tutto",
      "View details": "Vedi dettagli",
      "Collections": "Collezioni",
      "Search": "Cerca",
      "Cart": "Carrello",
      "Your cart": "Il tuo carrello",
      "Your cart is empty": "Il tuo carrello è vuoto",
      "Checkout": "Vai alla cassa",
      "Proceed to checkout": "Procedi al pagamento",
      "Continue shopping": "Continua gli acquisti",
      "Subtotal": "Subtotale",
      "Total": "Totale",
      "Shipping": "Spedizione",
      "Free shipping": "Spedizione gratuita",
      "Calculated at checkout": "Calcolata alla cassa",
      "Taxes and shipping calculated at checkout": "Tasse e spedizione calcolate alla cassa",
      "Quantity": "Quantità",
      "Size": "Taglia",
      "Sizes": "Taglie",
      "Color": "Colore",
      "Colour": "Colore",
      "Size guide": "Guida alle taglie",
      "Size Guide": "Guida alle taglie",
      "Sold out": "Esaurito",
      "Sold Out": "Esaurito",
      "Out of stock": "Non disponibile",
      "In stock": "Disponibile",
      "Description": "Descrizione",
      "Details": "Dettagli",
      "Product details": "Dettagli prodotto",
      "Related products": "Prodotti correlati",
      "You may also like": "Potrebbe piacerti anche",
      "Filter": "Filtra",
      "Sort by": "Ordina per",
      "Featured": "In evidenza",
      "Best selling": "Più venduti",
      "Price: Low to High": "Prezzo: crescente",
      "Price: High to Low": "Prezzo: decrescente",
      "Newest": "Più recenti",
      "Remove": "Rimuovi",
      "Apply": "Applica",
      "Promo code": "Codice sconto",
      "Order summary": "Riepilogo ordine",
      "Contact": "Contatti",
      "Contact us": "Contattaci",
      "Returns": "Resi",
      "Returns & Exchanges": "Resi e cambi",
      "Privacy Policy": "Privacy Policy",
      "Terms of Service": "Termini di servizio"
    },
    fr: {
      "Add to Cart": "Ajouter au panier",
      "Add to cart": "Ajouter au panier",
      "Shop the collection": "Découvrir la collection",
      "Shop now": "Acheter",
      "Shop All": "Tous les produits",
      "Shop all": "Tous les produits",
      "All Products": "Tous les produits",
      "All products": "Tous les produits",
      "View all": "Voir tout",
      "View details": "Voir les détails",
      "Collections": "Collections",
      "Search": "Rechercher",
      "Cart": "Panier",
      "Your cart": "Votre panier",
      "Your cart is empty": "Votre panier est vide",
      "Checkout": "Commander",
      "Proceed to checkout": "Passer à la caisse",
      "Continue shopping": "Continuer vos achats",
      "Subtotal": "Sous-total",
      "Total": "Total",
      "Shipping": "Livraison",
      "Free shipping": "Livraison gratuite",
      "Calculated at checkout": "Calculée à la caisse",
      "Taxes and shipping calculated at checkout": "Taxes et livraison calculées à la caisse",
      "Quantity": "Quantité",
      "Size": "Taille",
      "Sizes": "Tailles",
      "Color": "Couleur",
      "Colour": "Couleur",
      "Size guide": "Guide des tailles",
      "Size Guide": "Guide des tailles",
      "Sold out": "Épuisé",
      "Sold Out": "Épuisé",
      "Out of stock": "Rupture de stock",
      "In stock": "En stock",
      "Description": "Description",
      "Details": "Détails",
      "Product details": "Détails du produit",
      "Related products": "Produits associés",
      "You may also like": "Vous aimerez aussi",
      "Filter": "Filtrer",
      "Sort by": "Trier par",
      "Featured": "En vedette",
      "Best selling": "Meilleures ventes",
      "Price: Low to High": "Prix : croissant",
      "Price: High to Low": "Prix : décroissant",
      "Newest": "Nouveautés",
      "Remove": "Supprimer",
      "Apply": "Appliquer",
      "Promo code": "Code promo",
      "Order summary": "Récapitulatif",
      "Contact": "Contact",
      "Contact us": "Nous contacter",
      "Returns": "Retours",
      "Returns & Exchanges": "Retours et échanges",
      "Privacy Policy": "Politique de confidentialité",
      "Terms of Service": "Conditions d'utilisation"
    },
    de: {
      "Add to Cart": "In den Warenkorb",
      "Add to cart": "In den Warenkorb",
      "Shop the collection": "Kollektion entdecken",
      "Shop now": "Jetzt kaufen",
      "Shop All": "Alle Produkte",
      "Shop all": "Alle Produkte",
      "All Products": "Alle Produkte",
      "All products": "Alle Produkte",
      "View all": "Alle ansehen",
      "View details": "Details ansehen",
      "Collections": "Kollektionen",
      "Search": "Suchen",
      "Cart": "Warenkorb",
      "Your cart": "Dein Warenkorb",
      "Your cart is empty": "Dein Warenkorb ist leer",
      "Checkout": "Zur Kasse",
      "Proceed to checkout": "Zur Kasse gehen",
      "Continue shopping": "Weiter einkaufen",
      "Subtotal": "Zwischensumme",
      "Total": "Gesamt",
      "Shipping": "Versand",
      "Free shipping": "Kostenloser Versand",
      "Calculated at checkout": "Wird an der Kasse berechnet",
      "Taxes and shipping calculated at checkout": "Steuern und Versand werden an der Kasse berechnet",
      "Quantity": "Menge",
      "Size": "Größe",
      "Sizes": "Größen",
      "Color": "Farbe",
      "Colour": "Farbe",
      "Size guide": "Größentabelle",
      "Size Guide": "Größentabelle",
      "Sold out": "Ausverkauft",
      "Sold Out": "Ausverkauft",
      "Out of stock": "Nicht vorrätig",
      "In stock": "Auf Lager",
      "Description": "Beschreibung",
      "Details": "Details",
      "Product details": "Produktdetails",
      "Related products": "Ähnliche Produkte",
      "You may also like": "Das könnte dir auch gefallen",
      "Filter": "Filtern",
      "Sort by": "Sortieren nach",
      "Featured": "Empfohlen",
      "Best selling": "Bestseller",
      "Price: Low to High": "Preis: aufsteigend",
      "Price: High to Low": "Preis: absteigend",
      "Newest": "Neueste",
      "Remove": "Entfernen",
      "Apply": "Anwenden",
      "Promo code": "Gutscheincode",
      "Order summary": "Bestellübersicht",
      "Contact": "Kontakt",
      "Contact us": "Kontakt",
      "Returns": "Rückgaben",
      "Returns & Exchanges": "Rückgabe & Umtausch",
      "Privacy Policy": "Datenschutz",
      "Terms of Service": "Nutzungsbedingungen"
    },
    es: {
      "Add to Cart": "Añadir al carrito",
      "Add to cart": "Añadir al carrito",
      "Shop the collection": "Ver la colección",
      "Shop now": "Comprar ahora",
      "Shop All": "Todos los productos",
      "Shop all": "Todos los productos",
      "All Products": "Todos los productos",
      "All products": "Todos los productos",
      "View all": "Ver todo",
      "View details": "Ver detalles",
      "Collections": "Colecciones",
      "Search": "Buscar",
      "Cart": "Carrito",
      "Your cart": "Tu carrito",
      "Your cart is empty": "Tu carrito está vacío",
      "Checkout": "Finalizar compra",
      "Proceed to checkout": "Ir al pago",
      "Continue shopping": "Seguir comprando",
      "Subtotal": "Subtotal",
      "Total": "Total",
      "Shipping": "Envío",
      "Free shipping": "Envío gratis",
      "Calculated at checkout": "Calculado al pagar",
      "Taxes and shipping calculated at checkout": "Impuestos y envío calculados al pagar",
      "Quantity": "Cantidad",
      "Size": "Talla",
      "Sizes": "Tallas",
      "Color": "Color",
      "Colour": "Color",
      "Size guide": "Guía de tallas",
      "Size Guide": "Guía de tallas",
      "Sold out": "Agotado",
      "Sold Out": "Agotado",
      "Out of stock": "Sin stock",
      "In stock": "En stock",
      "Description": "Descripción",
      "Details": "Detalles",
      "Product details": "Detalles del producto",
      "Related products": "Productos relacionados",
      "You may also like": "También te puede gustar",
      "Filter": "Filtrar",
      "Sort by": "Ordenar por",
      "Featured": "Destacados",
      "Best selling": "Más vendidos",
      "Price: Low to High": "Precio: menor a mayor",
      "Price: High to Low": "Precio: mayor a menor",
      "Newest": "Más recientes",
      "Remove": "Eliminar",
      "Apply": "Aplicar",
      "Promo code": "Código promocional",
      "Order summary": "Resumen del pedido",
      "Contact": "Contacto",
      "Contact us": "Contáctanos",
      "Returns": "Devoluciones",
      "Returns & Exchanges": "Devoluciones y cambios",
      "Privacy Policy": "Política de privacidad",
      "Terms of Service": "Términos de servicio"
    }
  };

  var CHECKOUT_NOTICE = {
    it: "Nota: la pagina di pagamento (checkout) è disponibile solo in inglese.",
    fr: "Remarque : la page de paiement (checkout) est disponible uniquement en anglais.",
    de: "Hinweis: Die Bezahlseite (Checkout) ist nur auf Englisch verfügbar.",
    es: "Nota: la página de pago (checkout) solo está disponible en inglés."
  };

  var originals = new WeakMap();
  var memCache = {};
  var dictFetched = {};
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
    var base = Object.assign({}, STATIC_UI[lang] || {});
    try {
      var raw = localStorage.getItem(STORAGE_CACHE_PREFIX + lang);
      if (raw) Object.assign(base, JSON.parse(raw));
    } catch (_) {}
    memCache[lang] = base;
    return memCache[lang];
  }

  function preloadDictionary(lang, onDone) {
    if (lang === "en") {
      if (onDone) onDone();
      return;
    }
    var sessionKey = SESSION_DICT_PREFIX + lang;
    var already = dictFetched[lang];
    try {
      if (!already && sessionStorage.getItem(sessionKey) === "1") already = true;
    } catch (_) {}
    if (already) {
      dictFetched[lang] = true;
      if (onDone) onDone();
      return;
    }
    dictFetched[lang] = true;
    fetch(DICT_URL + encodeURIComponent(lang))
      .then(function (res) {
        return res.ok ? res.json() : null;
      })
      .then(function (data) {
        if (data && data.translations) {
          var merged = Object.assign({}, loadLangCache(lang), data.translations);
          saveLangCache(lang, merged);
          try {
            sessionStorage.setItem(sessionKey, "1");
          } catch (_) {}
        }
      })
      .catch(function () {})
      .finally(function () {
        if (onDone) onDone();
      });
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

  function renderCheckoutNotice() {
    var msg = CHECKOUT_NOTICE[currentLang] || "";
    var existing = document.querySelectorAll("[data-tt-checkout-notice]");
    if (!msg) {
      for (var i = 0; i < existing.length; i++) {
        existing[i].style.display = "none";
      }
      return;
    }

    var targets = document.querySelectorAll(
      'button[name="checkout"], .product-drawer__cta-item--checkout button[type="submit"], a[href*="/checkout"]'
    );
    for (var j = 0; j < targets.length; j++) {
      var btn = targets[j];
      var host = btn.closest(".product-drawer__cta-item--checkout, form") || btn.parentElement;
      if (!host) continue;
      var note = host.querySelector("[data-tt-checkout-notice]");
      if (!note) {
        note = document.createElement("p");
        note.setAttribute("data-tt-checkout-notice", "1");
        note.setAttribute("data-tt-no-translate", "1");
        note.style.cssText =
          "margin:8px 0 0 0;padding:8px 10px;border-radius:10px;" +
          "background:rgba(18,18,18,0.05);border:1px solid rgba(18,18,18,0.12);" +
          "color:inherit;font-size:12px;line-height:1.35;text-align:center;";
        host.appendChild(note);
      }
      note.textContent = msg;
      note.style.display = "block";
    }
  }

  function applyTranslations() {
    if (translating) return;
    if (Date.now() < backoffUntil) return;
    renderSwitcher();
    renderCheckoutNotice();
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
      preloadDictionary(currentLang, applyTranslations);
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
    // Applica subito (0ms) il dizionario UI integrato + cache locale, poi pre-carica il dizionario completo Firestore.
    applyTranslations();
    preloadDictionary(currentLang, applyTranslations);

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
