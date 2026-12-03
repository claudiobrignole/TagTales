# Blocco interfaccia: specifica per Grok Build

Scritta il 3 dicembre 2026 da Claude dopo le fasi B1, B2, B3 e le correzioni di sicurezza. Questo blocco contiene il lavoro di interfaccia "semplice ma lungo" del piano Tag Tales 2027. Al termine Claude rivede le modifiche prima dell'unione.

## Regole di lavoro (vincolanti)

1. Leggi e rispetta `AGENTS.md` (tipografia Shamgod e Karla, `PublicLayout`, `cleanHtml`, nessun `window.confirm` o `window.alert`, soft delete degli utenti, padding delle pagine admin).
2. Non cambiare mai `build` e `start` in `package.json` né l'entry `dist/server.js` (regola 7).
3. Lavora su un solo ramo, `blocco-interfaccia`, partito da `main` aggiornato. Un commit per parte (A, B, C...), poi una sola richiesta di unione.
4. **Non modificare** questi file, che contengono logica dei soldi, firme e sicurezza: `firestore.rules`, `src/utils/contractSigning.ts`, `src/server/contractRoutes.ts`, `src/utils/apiAuthServer.ts`, `src/utils/fourthwall*.ts`, `tests/rules/*`, `tests/integration/*`. Se ti serve una modifica lì, descrivila nella richiesta di unione e fermati: la fa Claude.
5. Ogni chiamata a `/api/...` che richiede un utente registrato usa `authFetch` da `src/utils/apiAuthClient.ts`.
6. Ogni testo nuovo visibile va in italiano e inglese, in `src/locales/it.json` e `src/locales/en.json`.
7. Prima di aprire la richiesta di unione: `npx vitest run` tutto verde, `npm run build` riuscita, `npx tsc --noEmit` con un numero di errori non superiore a oggi (40; obiettivo della parte H: 0).

## Riferimenti

Tipi dei dati nuovi: `src/types/agentModel.ts`. Specifiche già realizzate: `docs/plans/B2-ruoli-e-dati.md`, `docs/plans/B3-firma-digitale.md`. Ruoli in `users/{uid}.role`: `admin`, `writer` (sinonimi storici `artista`, `artist`), `agente`.

## Parte A. Rimozione di Ecwid

Ecwid non è più usato: tutte le vendite passano da Fourthwall.

1. Elimina `src/components/EcwidBuyButton.tsx`, `EcwidConnectionModal.tsx`, `EcwidPreviewModal.tsx` e i loro usi.
2. In `server.ts` elimina le route `/api/ecwid/*` e `/api/sales` e le funzioni di supporto usate solo da loro. Non toccare la route `/api/fourthwall/webhook`.
3. In `functions/src/index.ts` togli l'export di `ecwidWebhook` ed elimina `functions/src/ecwidWebhook.ts`. Le altre funzioni restano.
4. `src/pages/AdminWriters.tsx`: togli la sincronizzazione `ecwidProductIds`. Il blocco dello slug resta com'è.
5. `src/pages/Dashboard.tsx`, `src/pages/Sales.tsx`, `src/pages/AdminUsers.tsx`, `src/components/ConnectionBanner.tsx`, `src/components/CookieBanner.tsx`, `src/utils/analytics.ts`: togli riferimenti e stati legati a Ecwid.
6. `src/utils/ecwidStoreLinks.ts` è usato da `ModularExhibitionLayout` e `AdminExhibitionBlocksEditor` per i pulsanti di acquisto delle mostre vecchie: lascialo, ma nel layout pubblico i pulsanti devono puntare solo a Fourthwall (`src/utils/fourthwallStore.ts`). Se un link Ecwid non ha corrispondenza Fourthwall, il pulsante non si mostra.
7. Aggiorna `PRD.md`, `SPEC.md`, `docs/DEPLOY.md`, `ROADMAP.md`: Fourthwall come unico negozio, via le variabili e i controlli Ecwid.

## Parte B. Navigazione per ruolo

`src/components/Layout.tsx` oggi distingue solo admin e writer. Aggiungi il ruolo agente (`role` uguale a `agente` o `agent`).

| Ruolo | Voci di menu |
|---|---|
| Writer | Come oggi, più "Le mie mostre" (mostre fai da te) |
| Agente | Le mie mostre, I miei writer, Vendite, Pagamenti, Contratti, Profilo agente, Aiuto |
| Admin | Come oggi, più "Mostre da approvare" con il numero di mostre in stato `inviata` e "Agenti" |

Pagine nuove sotto `/app`: `/app/mostre` (elenco e creazione), `/app/mostre/:id` (scheda), `/app/writer-agente` (writer con `agenteId` uguale all'utente, sola lettura), `/app/profilo-agente` (documento `agenti/{uid}`: modificabili solo nome, realtà, paese, città, telefono, Instagram, dati fiscali), `/app/admin/agenti` (elenco, creazione, stato, fiducia, collegamento writer-agente tramite `scrittori.agenteId`). L'assegnazione del ruolo `agente` a un utente si fa in `AdminUsers`.

## Parte C. Template di mostra (fase B4)

Le mostre nuove (`formula` uguale a `fai_da_te` o `agente`) non usano l'editor a blocchi: si compilano con una scheda strutturata e si mostrano con un template. Le mostre esistenti (senza `formula`) restano con `ModularExhibitionLayout` e l'editor attuale, invariati.

**Scheda (pagina `/app/mostre/:id`)**, campi salvati nel documento `mostre/{id}`:

| Campo | Note |
|---|---|
| `titolo`, `sottotitolo`, `testoIntroduttivo` | Testo semplice; l'introduzione passa da `cleanHtml` se è rich text |
| `scrittoreId` | Writer fai da te: se stesso. Agente: scelta tra i writer con `agenteId` uguale al suo uid |
| `template` | `classica`, `galleria` o `racconto` (vedi sotto) |
| `immagineCopertina` | Caricamento con i componenti esistenti (`ImageUpload`) |
| `opereContratto` | Elenco opere: titolo, anno, tecnica, categoria (`originale`, `edizione_limitata`, `pod_grandi_formati`, `pod_abbigliamento`), immagine, prezzo netto per le edizioni limitate |
| `edizioneLimitata` | `tipo` fissa (con `tiratura` da 20 a 100) o a_tempo (con `fineVendita`) |
| `libro` | `modalita` nessuno, spedito, stampa_su_richiesta; `quotaTagTalesEur` solo in lettura per l'agente (la fissa l'admin) |
| `pianoComunicazione`, `spedisce` (`agente` o `artista`), `dataPubblicazione` | Per il contratto di mostra |
| `archivioDopoFine` | Casella "Dopo la fine del contratto la mostra resta visibile come archivio, senza vendita". Scelta dell'artista, predefinita su no, riportata nel contratto (art. 9.3) |

Al primo salvataggio la mostra si crea con `creatoDa` uguale all'uid, `formula` (`agente` per gli agenti, `fai_da_te` per i writer), `agenteId` (solo agenti), `statoFlusso: "bozza"`, `published: false`. Le regole Firestore accettano solo questa forma.

**Controlli prima dell'invio** (bloccanti, con messaggio chiaro): limiti per categoria come nel contratto (originali 1-3, edizioni limitate 0-10, grandi formati 2-10, abbigliamento 2-10); immagini con lato lungo di almeno 3000 px per le stampe e 3600 px per l'abbigliamento, che deve essere PNG; tutti i campi del contratto compilati.

**Flusso nella scheda**, sempre visibile in alto:

1. Bozza: modifica libera.
2. "Genera contratto" (solo mostre con agente): `authFetch("/api/contracts/mostra/" + id, { method: "POST", body: { artistaNome, artistaEmail } })`. Se il writer non ha email, la scheda le chiede.
3. Stato delle firme: `GET /api/contracts/{contrattoMostraId}` mostra chi ha firmato. L'agente firma da qui con `POST /api/contracts/{id}/sign` (`nome`, `accetto: true`, `documentoHash` letto dalla GET), dopo aver visto il testo completo.
4. "Invia a Tag Tales": aggiorna solo `statoFlusso: "inviata"`, `inviataAt`, `updatedAt`. Attivo solo con contratto `pronto_per_invio` (le regole lo impongono comunque).
5. Dopo l'invio la scheda è in sola lettura.

**Template pubblici**: tre componenti in `src/components/exhibitionTemplates/` che ricevono il documento mostra e disegnano la pagina in `PublicExhibitionDetail` quando `template` è presente. Tutti con: titolo in Shamgod maiuscolo, introduzione, griglia opere con pulsanti verso la collection Fourthwall del writer, sezione edizioni limitate con copie disponibili o data di fine, libro, dicitura "a cura di" (parte G), sigillo "Fatto a mano" (parte G).

| Template | Impostazione |
|---|---|
| `classica` | Copertina a tutta larghezza, opere in griglia regolare |
| `galleria` | Una opera per schermata, scorrimento verticale, testi brevi accanto |
| `racconto` | Testo lungo alternato alle opere, per mostre storiche o d'archivio |

## Parte D. Approvazione per l'admin

In `AdminExhibitions` aggiungi la scheda "Da approvare" con le mostre `statoFlusso: "inviata"`. Il dettaglio mostra l'anteprima con il template scelto, il contratto con il suo stato e questa lista di controllo da spuntare: opere fatte a mano senza intelligenza artificiale; immagini e file adatti alla stampa; testi e prezzi corretti; coerenza con writing e street art.

**"Approva, firma e pubblica"**, attivo solo con tutte le spunte:

1. `authFetch("/api/contracts/" + contrattoMostraId + "/sign", { method: "POST", body: { ruolo: "tagtales", nome: "Claudio Brignole", accetto: true, documentoHash } })`. Le mostre fai da te non hanno contratto di mostra: salta questo passo.
2. Aggiorna la mostra: `statoFlusso: "pubblicata"`, `published: true`, `approvataAt`, `approvataDa`, `sigilloNumero` (formato `TT-<anno>-<prime 6 lettere dell'id in maiuscolo>`), `agentePubblico: { nome, realta }` copiato da `agenti/{agenteId}`.
3. Imposta in Firestore `fourthwall_product_config/{productId}.bookPlatformFeeEur` per il prodotto libro, se presente.

**"Rimanda in bozza"** con motivo obbligatorio: `statoFlusso: "bozza"`, `noteRevisione`. Un modale React, non `window.confirm`.

Elenco contratti in `AdminContracts`: aggiungi i contratti con `tipo`, il loro stato e il PDF (`GET /api/contracts/{id}/pdf` con `authFetch`, salvato come file).

## Parte E. Email dal server

Oggi le notifiche partono dal browser con `sendEmailNotification` (`src/utils/emailService.ts`), usato in `DirectChat`, `Login`, `PublicPage`, `Payments`, `AdminContracts`, `Artworks`, `PublicHome`. Un utente registrato può quindi mandare email a chiunque.

1. Sposta i modelli da `src/utils/emailService.ts` a `src/server/emailTemplates.ts`.
2. Aggiungi in `server.ts` la route `POST /api/notify` con `requireSignedIn`: riceve `template`, `data` e un destinatario logico (`admin`, `uid:<uid>`, `agenteDellaMostra:<mostraId>`), e il server ricava l'indirizzo da Firestore (`users`, `agenti`). Nessun indirizzo libero.
3. I moduli pubblici (contatti, richiesta info su opere originali) usano `/api/notify` senza login solo verso `admin` o `agenteDellaMostra:<id>`, con `rateLimit`.
4. Sostituisci tutti gli usi di `sendEmailNotification`.
5. Poi restringi `/api/send-email`: senza login solo verso la galleria (come oggi), con login solo admin.

Questa parte tocca `server.ts`: Claude la rivede con particolare attenzione.

## Parte F. Vendite e pagamenti in sola lettura (fase B6)

1. `Sales` e `Dashboard`: per il writer, vendite da `royalties` con `artistId` uguale all'utente; per l'agente, con `agentId` uguale all'utente, raggruppate per mostra e writer. Colonne: data, prodotto, tipo, prezzo netto, cambio, quota, stato. Le vendite con agente mostrano al writer la nota "pagata all'agente".
2. `Payments` per l'agente: credito da `users/{uid}.pendingBalance`, richiesta di pagamento nella collezione `payouts` con `agenteId` (soglia 500 euro come per i writer).
3. `AdminPayments`: rendiconto per periodo e beneficiario (`beneficiaryId`) con esportazione CSV (data, beneficiario, tipo beneficiario, ordine, prodotto, netto, cambio, quota).
4. La query delle vendite dell'agente (`agentId` più ordinamento per `createdAt`) richiede un indice composto: aggiungilo in `firestore.indexes.json` e segnalalo nella richiesta di unione.

## Parte G. Pagine pubbliche (fase B7)

1. Mostre con agente: dicitura "A cura di {nome}" da `agentePubblico` (i visitatori non leggono `agenti`).
2. Sigillo "Fatto a mano · {sigilloNumero}" sulla mostra e sulla pagina del writer, con una breve spiegazione al passaggio del mouse.
3. Pagina writer: sezione "Writer verificati" nell'elenco pubblico dei writer, con filtro per chi ha almeno una mostra con sigillo.
4. Mostre in arrivo (`dataPubblicazione` futura): lista "Avvisami" che usa `/api/newsletter/subscribe` esistente.
5. Opere originali: "Richiedi informazioni" apre un modulo che invia la richiesta all'agente della mostra con `/api/notify` (parte E); per le mostre fai da te all'artista; per le mostre storiche alla galleria.
6. Testi su spedizioni nel mondo nelle pagine shop e mostra: print-on-demand spedito da Fourthwall in tutto il mondo; stampe e libri spediti in proprio dall'agente o dall'artista.

## Parte H. Errori di tipo

Correggi i 40 errori di `npx tsc --noEmit`, quasi tutti nelle immagini delle pagine pubbliche. Nessun cambiamento visibile.

## Consegna

Una richiesta di unione verso `main` con: elenco delle parti fatte, schermate delle pagine nuove (desktop e mobile), esito di test, build e `tsc`, e l'elenco di eventuali modifiche richieste ai file vietati del punto 4 delle regole.
