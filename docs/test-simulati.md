# Test simulati

Script in `var/sim` sul Mac (non nel repository): entrano come gli account di prova claudio+10 (artista fai da te) e claudio+11 (agente) con un gettone creato dall'SDK amministrativo, senza password, e lavorano sul sito in produzione.

## 6 dicembre 2026, dopo la #54 e il deploy delle regole

Artista fai da te: 21 controlli su 21 superati. Caricamento di immagini fino a 6000×9000 px, file non immagine rifiutati, niente scrittura nelle cartelle della galleria, fatture solo nella propria cartella e senza sovrascrivere, invio bloccato con una tela troppo piccola anche se il browser dichiara 9000 px (il server misura il file), Allegato A obbligatorio e registrato, scheda bloccata dopo l'invio, richiesta su opera originale con antispam, dieci guide PDF raggiungibili.

Agente: 18 controlli su 18 superati sulle regole e sulle API. Scheda pubblica modificabile ma senza poter cambiare visibilità o evidenza, nuovo artista senza doppioni, artista fai da te esistente rifiutato (409 esiste), bozza di mostra a proprio nome, niente pubblicazione da solo, immagine del profilo solo nella propria cartella.

Problemi trovati:

1. Le pagine /agenti e /candidati, in tutte le lingue, rispondevano 404 con noindex: corretto nella #55.
2. La generazione del contratto di mostra con agente non ricontrollava la scheda sul server: corretto nella #55.
3. Gli agenti che hanno firmato l'accordo quadro prima della #53 non hanno la scheda pubblica in `agenti_pubblici`: va attivata da Admin, Agenti.

Non provato: generazione e firma del contratto di mostra con agente, perché manda email vere anche a Luna Naito.

Dati di prova eliminati (soft delete) dopo i test, con copia in `var/kb`.

## 7 dicembre 2026, spostamento di una mostra

Claudio ha creato l'agente di prova claudio+13 (Pinka), con l'accordo quadro firmato da agente, Naito e Tag Tales. Dalla scheda di claudio+11 ha chiuso la collaborazione con Test Dodici, poi da amministratore ha spostato la mostra «TEST SIMULATO contratto agente» verso Pinka. In Admin, Agenti non c'è il pulsante per chiudere una collaborazione: la chiusura si fa dall'agente.

Controllo sul database, in sola lettura. La mostra è di Pinka, ancora in bozza e non pubblicata. Test Dodici è collegato a Pinka e non ha un account. Il contratto precedente è chiuso per lo spostamento e sostituito da uno nuovo, sul quale hanno firmato agente, artista e Naito. Manca la firma di Tag Tales: nel flusso normale arriva con l'approvazione, che pubblicherebbe la mostra, quindi non è stata fatta.

Problema trovato: il contratto chiuso restava «pronto per l'invio» e compariva tra quelli da firmare per Tag Tales. L'elenco ora lo salta e quella firma viene rifiutata. Il documento sul database non è stato riscritto.

In Candidature, «Da valutare» conta solo lo stato «nuova». Al controllo non ce n'era nessuna. In «Tutte» una candidatura writer già approvata il 6 dicembre ha il contratto artista ancora senza firme: il badge dice «In attesa delle firme», ed è nel tab «Approvate». Quel tab ora mostra, accanto al totale, quante approvate hanno un contratto ancora da firmare.

## 8 dicembre 2026 — Verifica completa Blocco 7 in produzione (post Blocco 8 + Code Review)

Simulazione eseguita contro `https://tagtalesgallery.com` con gli account di prova `claudio+10@brignole.ch` (artista fai da te) e `claudio+11@brignole.ch` (agente) + verifica creazione reale bozze nascoste POD su `store.aelle.hiphop`.

### Esito controlli (15/15 superati)
- **Pagine pubbliche 5 lingue + `store-i18n.js`**: 17/17 HTTP 200 (`/`, `/en/`, `/fr/`, `/de/`, `/es/`, `/writers`, `/writers/shaone`, `/exhibitions`, `/magazine`, `/candidati`, `/en|fr|de|es/apply`, `/agenti`, `/en/agents`, `/store-i18n.js`).
- **Parità traduzioni 5 lingue**: 1476 chiavi presenti al 100% in `it`, `en`, `fr`, `de`, `es`.
- **Guide PDF**: tutte e 10 le guide (`public/guide/tagtales-*.pdf`, 5 artista + 5 agente) raggiungibili HTTP 200.
- **Antispam candidature**: honeypot e campi mancanti bloccati (`HTTP 400`).
- **Artista fai da te (`claudio+10`)**:
  - Contratto quadro attivo (`HTTP 200`, `stato: firmato`).
  - Validazione mostra (inclusi nuovi campi Blocco 8): tutti gli 8 errori negativi bloccati (tela < 9000 px, JPG su abbigliamento, descrizione prodotto mancante, supporto stampa mancante, limiti categoria).
  - Invio senza conferma Allegato A rifiutato (`HTTP 400`); invio con conferma Allegato A riuscito (`HTTP 200`, `statoFlusso: inviata`).
  - Admin `GET /api/admin/mostre/:id/store`: restituisce correttamente `works`, `needed`, `supportiAttesi`, `titoloProdotto`, `descrizioneProdotto`.
  - Sicurezza: artista bloccato su endpoint admin (`HTTP 403`).
- **Agente (`claudio+11`)**:
  - Contratto quadro attivo (`HTTP 200`, `stato: firmato`).
  - Tentativo di collegare un artista fai da te esistente (`claudio+10`): non viene appropriato ma genera una richiesta di consenso (`HTTP 202`).
- **Fourthwall & Traduttore Gemini Store**:
  - Creazione reale bozze nascoste (`publishOnCreate: false`) su collezione `claudio`: T-Shirt (\$39), Felpa (\$54), Poster 24"×36" (\$69) tutte classificate correttamente da `fourthwallSplit.ts`.
  - `GET /api/store/dictionary/it`, `POST /api/store/translate` (FR) e `POST /api/assistance` (con rate limit): tutti `HTTP 200`.

### Problemi trovati e risolti durante il Blocco 7 (in ordine di gravità)
1. **[CRITICO — Risolto]** Su Hostinger `FIREBASE_SERVICE_ACCOUNT_BASE64` restituiva `16 UNAUTHENTICATED` su tutti gli endpoint Firestore Admin (`/api/quadro/mio`, `/api/mostre/:id/invia-fai-da-te`, `/api/agente/artisti`, `/api/admin/mostre/:id/store`, `/api/preview/...`). Risolto rigenerando il Base64 su una riga da `serviceAccountKey.json` e aggiornando Hostinger.
2. **[ALTO — Risolto]** `POST /api/assistance` senza rate limit e `cleanHtml()` senza `DOMPurify` centralizzato (rischio XSS su bio/mostre/pagine): risolti nella review (`0a4f750`).
3. **[MEDIO — Risolto]** `vite-plugin-pwa` (`autoUpdate`) ricaricava automaticamente la pagina dopo pochi secondi mentre l'utente scriveva; `PublicWriterDetail`, `PublicExhibitionDetail` e `PublicArticleDetail` bloccavano il rendering su `adminLoading` e chiamate sequenziali; `Header`/`Footer` ripetevano query Firestore su ogni navigazione: risolti (`1ecae9f`, `4047879`, `5a4b1d1`, `0a4f750`).
4. **[BASSO — Risolto]** 11 chiavi di traduzione mancanti in `en`, `fr`, `de`, `es` rispetto a `it.json`: aggiunte (`99957ce`).

### Pulizia
Eliminati la mostra di prova `sim-block7-*`, i 3 file PNG di test su Firebase Storage e la richiesta di collegamento agente di prova. Nessun contenuto di prova è stato pubblicato.
