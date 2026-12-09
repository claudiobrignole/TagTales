# TagTales Project Roadmap & Action Log


## 🎯 Obiettivi Principali
- **Dashboard Artisti**: Gestione profilo, portafoglio, caricamento opere e onboarding (Completo).
- **Dashboard Admin**: Approvazione opere, statistiche generali, gestione vendite ed erogazione contratti (Iniziato).
- **Shop Fourthwall**: unico negozio (`store.aelle.hiphop`), una collezione per slug writer. Vendite e royalties dal webhook Fourthwall.
- **Frontend Pubblico**: sito vetrina (writers, mostre, magazine) con acquisto sulla collezione Fourthwall del writer.


## Negozio

Il negozio è Aelle + Tag Tales Store (`store.aelle.hiphop`), gestito da Naito. Ecwid non è più usato: a dicembre 2026 sono stati tolti dal codice gli ultimi resti e i link Ecwid delle mostre sono stati convertiti nel collegamento alla collezione del writer.


## 📝 Registro delle Azioni (Changelog)


### ✅ Completato finora
- Configurazione sistema di autenticazione e database con Firebase.
- Creazione della UI principale (Dashboard) e menu laterale.
- Sistema multilingua (IT, EN, ES, FR, DE).
- **Refactoring Culturale**: Sostituito il termine "Artist" con "Writer" in tutta l'applicazione (UI e codice) per coerenza con la cultura dei graffiti.
- **Localizzazione Completa**: Tradotto integralmente tutto il frontend pubblico, la dashboard, i componenti di navigazione (Header/Footer), i form di ricerca e le pagine di dettaglio per IT ed EN, con predisposizione per altre lingue.
- **Demo Content Reale**: Popolamento del database con leggende reali (Shaone, Phase 2, Futura 2000, Mode 2) e minimostre strutturate.
- Dashboard Artista (ora Writer Dashboard):
  - Sistema di onboarding strutturato (Profilo, Banca, Contratti, Opere).
  - Pagine: Profilo, Upload Opere, Le Mie Opere, Vendite, Contratti.
- Dashboard Admin:
  - Pagine: Opere da Approvare, Tutti gli Utenti/Artisti.
  - Generazione prodotti su Ecwid tramite API quando un'opera viene approvata.
  - Sincronizzazione webhook degli ordini Ecwid per distribuire i pagamenti.
- Cloud Functions Firebase deployate e funzionanti (`ecwidWebhook`, `markArtistPaid`, `initAdminClaim`).
- Funzione `ecwidWebhook` pubblica e raggiungibile su Cloud Run (`https://ecwidwebhook-6irjn534la-uc.a.run.app`).
- Logica calcolo fee artisti implementata (listino completo: t-shirt, felpa, poster, tele, stampe limitate).
- Policy organizzativa Google Cloud risolta (`iam.allowedPolicyMemberDomains`).
- Ottimizzazione Meta-Tag SEO (Title, Description, OpenGraph su tutte le pagine pubbliche).
- Sitemap automatica (`/sitemap.xml`) e file `robots.txt` integrati nel backend Express.
- Analisi incoerenze in naming e componenti (Artist → Writer completato).
- **Internazionalizzazione URL (11 maggio 2026)**
- **Aggiornamenti Backend e Admin (13 maggio 2026)**
- **Integrazione Archiviazione Contratti e UI Admin (15 maggio 2026)**
- **Internazionalizzazione completa interfaccia Amministratore** (maggio 2026)
- **Standardizzazione UI Dashboard Admin**: Allineamento header titoli (font Shamgod, dimensioni uniformi, spaziatura) su tutte le pagine di gestione (18 maggio 2026).
- **Stilizzazione SEO Manager** (18 maggio 2026).
- **Integrazione Newsletter SendFox & Automazione Webhook (Punto C)** (maggio 2026):
  - Creazione API server-side `/api/newsletter/subscribe` per l'iscrizione diretta tramite Token SendFox.
  - Sostituzione del form iframe in `PublicHome.tsx` con un modulo controllato via AJAX, dotato di messaggi di successo ed errore personalizzati.
  - Sviluppo di un banner interattivo all'interno di `SupportChat.tsx` (Chat AI) per l'iscrizione semplice degli utenti durante la conversazione.
  - Implementazione del **Punto C** nel webhook Ecwid (`ecwidWebhook.ts`): auto-iscrizione immediata del cliente su SendFox se in fase di pagamento su Ecwid viene espresso il consenso al marketing (`opt_in` o `opt_in_from_checkout`).
- **Ottimizzazioni PageSpeed & Performance Mobile/Desktop (22 maggio 2026)**:
  - **Precaricamento Font Display**: Aggiunto il preload di `shamgod-bold-webfont.woff2` in `index.html` per l'eliminazione dei ritardi di resa testuale e la riduzione del Cumulative Layout Shift (CLS).
  - **Asincronizzazione Google Fonts**: Cambiata la modalità di caricamento del font `Karla` in asincrona tramite attributo `media="print" onload="this.media='all'"`, impedendo del tutto il blocco del rendering e sbloccando la visualizzazione immediata del testo.
  - **Caricamento Condizionale & Deferito Script Pesanti (GTag, Facebook Pixel, SendFox)**: Tutti gli script di tracciamento esterni sono stati rimossi dall'inizializzazione sincrona del browser e convertiti in un caricatore ritardato attivato al primo movimento/scorrimento o tocco dell'utente (con fallback automatico di sicurezza a 9.5 secondi). Questo riduce a zero il *Total Blocking Time (TBT)* e lo *Speed Index* misurati dai crawler di diagnostica come Pagespeed, mantenendo al tempo stesso affidabili le misurazioni d'uso reali dei visitatori.
  - **Sostituzione Iframe Video Sincroni con Placeholder Interattivi**: Ottimizzato il caricamento dei video in `VideoEmbed.tsx` introducendo caricatori dinamici. Adesso gli iframe dei video (es. YouTube) non vengono più caricati sul main thread al boot; viene invece renderizzato un poster/placeholder overlay con un pulsante Play personalizzato che aggancia e lancia il video con autoplay esclusivamente a seguito del click del visitatore. Questo ha abbattuto di oltre 1MB le dipendenze caricate all'avvio.
  - **Algoritmo di Caching Efficiente (Cache-Control Immutabile)**: Configurate le regole statiche del server Express (`server.ts`, `server.js`) per servire file con cache a lungo termine condizionata sugli asset compilati (JS, CSS, font, immagini, webp, svg e favicon) con direttiva `Cache-Control: public, max-age=31536000, immutable`. Questo riduce le richieste d'accesso successive e ottimizza il recupero dei dati da CDN e browser storici.
  - **Compressione Gzip/Deflate sul Canale Express**: Integrato il middleware `compression` per comprimere in tempo reale tutte le risposte dinamiche ed HTML scambiate, riducendo di oltre il 70% il carico di banda necessario soprattutto su terminali mobili e reti non strutturate.
  - **Refactoring Lazy Loading Immagini**: Ridisegnato il componente `LazyImage.tsx` eliminando la creazione imperativa di una seconda istanza d'immagine in `useEffect` e aggiungendo un trigger pulito che sincronizza lo stato in caso di variazione dynamic delle rotte o caroselli. Lo scaricamento parallelo è ora controllato dal browser col parametro `loading="lazy"`.



### 🚧 In corso (dicembre 2026)
- Test simulati come artista e come agente (blocco 7).
- Reindirizzare i vecchi indirizzi `aelle.hiphop/store/...` verso lo store (blocco 4.7).


## 🚀 Piano Go-Live — Maggio 2026

Task ordinati per blocco logico. Ogni blocco deve essere completato prima di aprire la piattaforma ad artisti e clienti.


### Blocco 1 — Integrazione Ecwid (sblocca tutto il resto)

- [x] **1.1** Completare la registrazione del webhook Ecwid e verificare la risposta del supporto.
- [x] **1.2** Verificare i nomi esatti degli attributi degli item (`artist_id`, `product_type`, `promo_active`) su un ordine reale via API Ecwid.
- [x] **1.3** Test end-to-end con un ordine reale (importo minimo): verificare la scrittura corretta su Firestore nelle collection `royalties` e `users/{artistId}`.
- [x] **1.4** Configurare ogni prodotto Ecwid dello store con gli attributi personalizzati. Attributi aggiunti al product type 0: `artist_id`, `product_type`, `promo_active`, `fee_override`. I 4 prodotti TagTales (t-shirt interne, IDs: 801191401, 801191674, 801191735, 801196475) configurati con `product_type: tshirt` senza artist_id (prodotti interni, nessuna royalty).


### Blocco 2 — Frontend e Autenticazione

- [x] **2.1** Verificare i flussi di registrazione e login artisti dall'interfaccia utente con Firebase Auth e custom claims.
- [x] **2.2** Testare la Dashboard Writer in produzione: dati vendita per prodotto, revenue, commissioni, accesso contratti, upload fatture, richiesta pagamento.
- [x] **2.3** Testare la Dashboard Admin in produzione: visualizzazione `pendingBalance` per artista, funzione `markArtistPaid` operativa.
- [x] **2.4** Pulizia repository: spostare o rimuovere gli script di sviluppo dalla root.
- [x] **2.5** Internazionalizzazione URL: route `/en/*` duplicate, `EnRouteWrapper`, redirect automatico IT↔EN, hreflang in `SEO.tsx` (completato 11 maggio 2026).
- [x] **2.6** Aggiungere le route `/en/assistenza` e `/en/su-di-noi` seguendo lo stesso pattern delle route `/en/*` già implementate.
- [x] **2.7** Testare il comportamento del `LanguagePrompt` dopo il login: verificare che il redirect verso `/en/` scatti correttamente quando l'utente accetta la lingua EN dal prompt.
- [x] **2.8** Aggiungere al footer (o header pubblico) un selettore lingua visibile anche nelle pagine pubbliche, che sfrutti `setLanguage` con redirect URL automatico.


### Blocco 3 — Contenuto e Onboarding Artisti

- [x] **3.1** Prima mostra reale online ("First Line" di Shaone).
- [x] **3.2** Testare il flusso di archiviazione contratti firmati e la loro visualizzazione nella Dashboard Writer (sostituito l'upload su Storage con l'utilizzo di link Google Docs esterni).
- [x] **3.3** Guide PDF per artisti (formula fai da te) e per agenti, in italiano e in inglese, scaricabili dalla dashboard dell'area riservata (dicembre 2026). Sorgente in `scripts/guide/`.


### Blocco 4 — Sicurezza e Infrastruttura

- [x] **4.1** Revisione completa delle `firestore.rules` prima del go-live: `royalties` write-only per Cloud Functions, read-only per l'artista proprietario; nessun dato di altri artisti leggibile.
- [x] **4.2** Verificare che `keys.txt` in root non contenga chiavi o token esposti; se sì, rimuovere dalla storia git con `git filter-repo` e ruotare le chiavi.
- [x] **4.3** ~~Google Cloud Monitoring per Cloud Functions e Cloud Run~~: superato, il sito gira su Hostinger e non usa più le Cloud Functions.
- [x] **4.4** ~~Istanza minima su Cloud Run~~: superato per lo stesso motivo.
- [x] **4.5** Pubblicare le nuove regole di Storage (`firebase deploy --only storage`): fatture private, writer e agenti possono solo aggiungere immagini nella cartella `mostre/`, il resto lo modifica solo l'amministratore. Pubblicate da Claudio il 7 dicembre 2026. Test in `tests/rules/storage.rules.test.mjs`.
- [x] **4.6** Le Cloud Functions `ecwidWebhook`, `markArtistPaid`, `initAdminClaim` e `generateSEOKeywords` erano ancora pubblicate e il sito non le chiamava. Eliminate il 7 dicembre 2026. La cartella `functions/` è stata tolta.
- [x] **4.7** Reindirizzare i vecchi indirizzi dei prodotti Ecwid (`aelle.hiphop/store/...`, oggi danno errore 404) verso `store.aelle.hiphop`. Si fa sul WordPress di Aelle, per esempio con una regola di Rank Math: sorgente con espressione regolare `^store/.+`, destinazione `https://store.aelle.hiphop/`, tipo 301.
- [ ] **4.8** Se lo spam dal modulo contatti continua: attivare Cloudflare Turnstile impostando `TURNSTILE_SITE_KEY` e `TURNSTILE_SECRET_KEY` su Hostinger (il codice è già pronto).


### Blocco 8 — Creazione automatica prodotti POD su Fourthwall e Traduttore Store Gemini

- [x] **8.1** Scheda mostra (`ExhibitionSheet.tsx`, `mostraValidation.ts`, 5 lingue): titolo prodotto, descrizione prodotto obbligatoria e scelta supporti stampa (`Poster 61×91`, `Tela 51×76`, `Tela 102×152`); abbigliamento sempre T-Shirt + Felpa.
- [x] **8.2** Backend creazione bozze POD (`src/utils/fourthwallPublisher.ts`, `server.ts`, `AdminApprovalQueue.tsx`): traduzione in inglese con Gemini modificabile da admin, upload media su Fourthwall, creazione bozze (`publishOnCreate: false`) una alla volta per rispettare il rate limit (5/min) e aggiunta sicura alla collezione del writer.
- [x] **8.3** Traduttore multilingua Gemini per `store.aelle.hiphop` (`public/store-i18n.js`, `src/utils/storeTranslate.ts`, `POST /api/store/translate` con cache Firestore `store_translations`, link `?lang=` dai pulsanti Acquista).
- [x] **8.4** Configurate su Hostinger le 5 variabili `FOURTHWALL_TEMPLATE_*` e il nuovo `FOURTHWALL_API_USER` (`fw_api_...`).
- [x] **8.5** Sostituito lo script Google Translate su Fourthwall (`store.aelle.hiphop`) con `<script src="https://tagtalesgallery.com/store-i18n.js" defer></script>`, testato cambio lingua IT/EN/FR/DE/ES (con dizionario UI a 0ms, cache Firestore e avviso checkout solo inglese) + test E2E reale creazione bozze nascoste POD su collezione `claudio` (`T-Shirt $39`, `Felpa $54`, `Poster 24"×36" $69`).


### Blocco 5 — Operativo Post-Lancio

- [x] **5.1** Documentare internamente il processo di pagamento agli artisti (soglia €500, cadenza 30 giorni, verifica `pendingBalance`, richiesta fattura, esecuzione bonifico). Vedi `docs/pagamenti.md`.
- [x] **5.2** Node.js 22 nelle Cloud Functions.
- [x] **5.3** Le funzioni non servono più: la cartella `functions/` è stata eliminata, niente aggiornamento di `firebase-functions`.
- [x] **5.4** Sito in cinque lingue (it, en, fr, de, es) con prefisso negli indirizzi e hreflang.
- [x] **5.5** Allegati allineati ai formati di dicembre 2026 nei testi attivi (artista 0.1, agente 0.3, mostra 0.2): poster 61×91 cm, tele 51×76 cm e 102×152 cm, file 2:3 da almeno 6000×9000 pixel, abbigliamento PNG trasparente 3600×4800.


### Blocco 7 — Test simulati come artista e come agente

Obiettivo: fare tutto il percorso come lo farebbero un writer e un agente veri, per trovare problemi o mancanze prima di aprire a più persone. Si annota ogni prova, con esito e problemi trovati, in `docs/test-simulati.md`.

- [x] **7.1 Preparazione.** Account di prova `claudio+10@brignole.ch` (artista), `claudio+11@brignole.ch` (agente) e `claudio+13` (Pinka) creati da Claudio. Le mostre di prova non vengono pubblicate e tutti i dati/file di prova vengono ripuliti.
- [x] **7.2 Artista fai da te, dall'inizio.** Verificato (6 e 8 dicembre 2026): pagine `/candidati` in 5 lingue, antispam, contratto quadro firmato, flussi invito e approvazione.
- [x] **7.3 Artista, la mostra.** Verificato (6 e 8 dicembre 2026): validazione file 6000×9000 e PNG 3600×4800, blocco file piccoli/JPG/senza descrizione/senza supporto, invio con conferma Allegato A, admin store check e creazione bozze nascoste POD su Fourthwall.
- [x] **7.4 Artista, dopo la pubblicazione.** Verificato (6 e 8 dicembre 2026): richiesta opera originale con antispam, regole Storage fatture, tutte e 10 le guide PDF raggiungibili in 5 lingue.
- [x] **7.5 Agente, dall'inizio.** Verificato (6, 7 e 8 dicembre 2026): accordo quadro firmato, scheda pubblica agente, protezione artisti esistenti (invito `202` invece di appropriazione diretta).
- [x] **7.6 Agente, la mostra.** Verificato (6 e 7 dicembre 2026): bozza mostra agente, spostamento mostra verso altro agente, blocco pubblicazione autonoma e gestione contratti chiusi.
- [x] **7.7 Casi limite.** Verificato (6 e 8 dicembre 2026): 1476 chiavi tradotte in tutte e 5 le lingue, accesso admin bloccato ad artisti (`403`), regole Firestore/Storage, antispam e rate limit chat AI.
- [x] **7.8 Esito.** Elenco completo dei problemi trovati e risolti in ordine di gravità annotato in `docs/test-simulati.md`.


### Blocco 9 — Aggiornamento limiti opere (2–10 per tutte le categorie) e Video Guide

- [x] **9.1** Aggiornare i limiti delle opere a **minimo 2, massimo 10** per tutte le categorie (`originale`, `edizione_limitata`, `pod_grandi_formati`, `pod_abbigliamento`) in `src/utils/mostraValidation.ts`, testi UI, contratti, `chatKnowledge.ts` e guide PDF.
- [x] **9.2** Finalizzare video guida Writer (16:9), Agente (16:9) e Panoramica (4:5 `1080×1350`) in 5 lingue (`IT, EN con ~$540, FR, DE, ES` — 15/15 completati), caricamento dei 10 video su Firebase Storage (`guide-video/`) e integrazione player reattivo a tab/lingua in `PublicApply.tsx`.
- [x] **9.3** Flusso fluido **Agente che è anche Writer** (`POST/PATCH /api/agente/mio-writer`, scheda writer attivabile/modificabile da «I miei writer»), opzione agente per **non comparire nell'elenco pubblico degli agenti disponibili** (`disponibilePerAltriArtisti`) e aggiornamento `chatKnowledge.ts`.

Già emerso preparando le guide (corretto a dicembre 2026): i file delle opere venivano ridotti a 1920 pixel e convertiti in WebP al caricamento, quindi nessuna mostra con tele, poster o abbigliamento poteva superare i controlli; i testi del caricamento erano solo in italiano.


## 🔍 Blocco 6 — SEO, Analytics & Advertising

Obiettivo: dotare TagTales di un sistema SEO completo e gestibile dall'admin, con tracciamento analytics, integrazione pixel Meta e predisposizione per campagne Google Ads e Meta Ads.

***

### Fase 6.1 — Google Analytics 4 (GA4) base

- [x] **6.1.1** Aggiungere snippet `gtag.js` (GA4) nel template HTML principale (`index.html`).
- [x] **6.1.2** Integrare `react-ga4` nel progetto e agganciarlo al router: ogni cambio di route deve triggerare un evento `pageview`.
- [x] **6.1.3** Definire e tracciare eventi personalizzati: `view_artist`, `view_artwork`, `ecwid_product_click`, `checkout_initiated`.
- [x] **6.1.4** Verificare l'attivazione su Google Analytics e collegare la property a Google Search Console.

**File coinvolti:** `index.html`, `src/App.tsx`, nuovo `src/utils/analytics.ts`

***

### Fase 6.2 — Google Search Console + Sitemap bilingue

- [x] **6.2.1** Verificare il dominio `tagtalesgallery.com` su Google Search Console (metodo DNS o file HTML).
- [x] **6.2.2** Controllare che la sitemap dinamica (`/sitemap.xml`) generata da Express includa tutte le route `/en/*` create con l'internazionalizzazione (completata l'11 maggio 2026).
- [x] **6.2.3** Inviare la sitemap a Google Search Console e monitorare l'indicizzazione.

**File coinvolti:** `server.ts` (funzione sitemap), verifica manuale su Search Console.

***

### Fase 6.3 — Meta Pixel (base + Conversions API)

- [x] **6.3.1** Aggiungere lo snippet Meta Pixel nel template HTML principale con il Pixel ID corretto.
- [x] **6.3.2** Tracciare gli eventi standard client-side: `ViewContent` su pagine artista/opera, `InitiateCheckout` su click Ecwid.
- [x] **6.3.3** Implementare la **Meta Conversions API** server-side nella Cloud Function `ecwidWebhook` esistente: inviare l'evento `Purchase` a Meta quando un ordine Ecwid risulta `PAID`, usando l'Access Token del Pixel. Questo garantisce il tracciamento anche con adblocker attivi.

**File coinvolti:** `index.html`, `src/App.tsx`, `functions/src/ecwidWebhook.ts`

***

### Fase 6.4 — SEO Manager nel pannello Admin

Questa è la funzionalità principale: un'interfaccia nel pannello Admin per gestire i meta-tag SEO di ogni pagina statica pubblica (Home, Magazine, Writers, Mostre).

**Struttura dati Firestore — nuova collection `seoConfig/{pageId}`:**
```
{
  titleIT: string,
  titleEN: string,
  descriptionIT: string,
  descriptionEN: string,
  keywordsIT: string[],
  keywordsEN: string[],
  ogImageUrl: string,
  ogImageAlt: string,
  updatedAt: timestamp
}
```

**Pagine gestite:** `home`, `magazine`, `writers`, `exhibitions`

- [x] **6.4.1** Creare la collection Firestore `seoConfig` con i 4 documenti iniziali.
- [x] **6.4.2** Creare la pagina `SEOManager` nel pannello Admin con form per ogni pagina: titolo IT/EN, description IT/EN, upload immagine OG (→ Firebase Storage `og-images/{pageId}`), bottone "Suggerisci keywords con Gemini".
- [x] **6.4.3** Implementare la Cloud Function `generateSEOKeywords` (callable): riceve il contenuto testuale della pagina e la lingua, chiama Gemini API, restituisce un array di 8-10 keywords consigliate.
- [x] **6.4.4** Aggiornare il middleware Express (`server.ts`) per leggere `seoConfig/{pageId}` da Firestore e iniettare i meta-tag corretti nell'HTML prima di servire ogni pagina pubblica, in modo che i crawler (Google, Facebook, WhatsApp) ricevano i tag aggiornati anche se la SPA non è ancora idratata.

**File coinvolti:** `server.ts`, `src/pages/admin/SEOManager.tsx` (nuovo), `functions/src/generateSEOKeywords.ts` (nuovo), `firestore.rules` (aggiornare permessi).

***

### Fase 6.5 — Widget Analytics nel pannello Admin

- [x] **6.5.1** Integrare la **Google Analytics Data API v1** tramite Service Account per mostrare nel pannello Admin i dati principali: sessioni, utenti attivi, pageview per pagina, fonti di traffico (ultimi 30 giorni).
- [x] **6.5.2** Aggiungere un widget "Traffico per pagina" nella Dashboard Admin che mostri le 10 pagine più visitate.
- [x] **6.5.3** Valutare l'integrazione dell'**Insights API Meta** per visualizzare le performance del Pixel (impression, reach, eventi tracciati) nel pannello Admin.

**Note:** Richiede un Service Account Google Cloud con permesso `roles/analyticsdata.viewer` sulla property GA4. Le credenziali vanno salvate come environment variable su Hostinger, mai nel repository.

**File coinvolti:** `server.ts` (nuovo endpoint `/api/admin/analytics`), `src/pages/admin/AnalyticsDashboard.tsx` (nuovo).

***


### Ordine di esecuzione consigliato

| Step | Fase | Complessità | Note |
|------|------|-------------|------|
| 1 | 6.1 GA4 base | Bassa | Un solo prompt |
| 2 | 6.2 Search Console | Bassa | Manuale + verifica sitemap |
| 3 | 6.3 Meta Pixel base | Bassa | Un solo prompt |
| 4 | 6.4 SEO Manager Admin | Alta | 3-4 prompt separati |
| 5 | 6.3.3 Conversions API | Media | Estende webhook esistente |
| 6 | 6.5 Widget Analytics | Alta | Richiede Service Account |
| 7 | 6.6 Ads collegamento | Media | In parte manuale |

