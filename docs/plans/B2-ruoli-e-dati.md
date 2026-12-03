# Fase B2: ruoli e dati del modello ad agenti

Stato: completata il 3 dicembre 2026 (lato dati, regole e connettore). Le schermate arrivano con il blocco interfaccia.

## Ruoli

`users/{uid}.role` accetta ora anche `agente` (sinonimo `agent`). Il ruolo lo assegna solo l'amministratore: un utente non può cambiare il proprio ruolo (regola già esistente, coperta da test).

## Dati nuovi

I tipi sono in `src/types/agentModel.ts`.

| Dove | Cosa | Chi scrive |
|---|---|---|
| `agenti/{uid}` | Scheda agente: anagrafica, dati fiscali, stato, fiducia, accordo quadro, mostre dell'anno | Agente i propri dati; stato, fiducia, accordo e contatore solo admin |
| `scrittori/{id}.agenteId` | Agente che rappresenta il writer: se presente, le quote vanno all'agente | Solo admin |
| `scrittori/{id}.slugLocked` | Slug bloccato dopo la pubblicazione (fase B1) | Solo admin |
| `mostre/{id}` | `formula`, `creatoDa`, `agenteId`, `statoFlusso`, date di invio e approvazione, `sigilloNumero`, `contrattoMostraId`, `libro`, `edizioneLimitata` | Bozze: agente o writer; il resto solo admin |
| `royalties/{id}` | `agentId`, `beneficiaryId`, `beneficiaryType` | Solo il connettore (server) |
| `fourthwall_product_config/{productId}` | `bookPlatformFeeEur`: quota Tag Tales per copia del libro | Solo admin |

Le mostre esistenti, senza `formula`, restano mostre dirette gestite dall'amministratore.

## Regole di accesso (firestore.rules)

Mostre: i visitatori leggono solo le pubblicate. Agente e writer creano solo bozze non pubblicate a proprio nome: l'agente con `formula: "agente"` e `agenteId` uguale al proprio uid, il writer con `formula: "fai_da_te"`. Modificano la mostra solo finché è in bozza, non possono toccare pubblicazione, approvazione, sigillo, formula e agente, e l'unico cambio di stato permesso è l'invio (`statoFlusso: "inviata"`). Dopo l'invio la mostra è bloccata per loro.

Writer: modifica la propria scheda ma non slug, blocco dello slug, agente e pubblicazione.

Agente: legge le schede non pubblicate dei writer che rappresenta, le vendite (`royalties`) con il proprio `agentId`, i contratti e le richieste di pagamento con il proprio `agenteId`.

Avvisi del connettore e configurazione prodotti: solo amministratore.

## Connettore Fourthwall

Se il writer della collection ha `agenteId`, la riga di vendita registra `agentId` e `beneficiaryId` = agente, e il credito (`pendingBalance`, `totalEarned`) viene aggiunto al documento `users` dell'agente. L'artista resta in `artistId`, così vede le vendite in sola lettura. Un annullamento scala il saldo di chi era stato accreditato al momento della vendita.

## Correzioni collegate

Ricerca nell'header e pagina writer: le query sulle mostre ora chiedono solo quelle pubblicate. Senza questo filtro, la prima bozza di un agente avrebbe fatto fallire la ricerca per i visitatori.

## Verifiche

79 test unitari passati. Regole: 10 test sull'emulatore Firestore, tutti passati (istruzioni in `tests/rules/README.md`).

## Da fare dopo il deploy

Pubblicare le regole: `firebase deploy --only firestore:rules`. Il deploy su Hostinger non le aggiorna.
