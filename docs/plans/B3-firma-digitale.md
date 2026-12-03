# Fase B3: firma digitale a tre firme

Stato: completata il 3 dicembre 2026 lato server, regole e pagina di firma. I pulsanti nel pannello agente e admin arrivano con il blocco interfaccia.

## Come funziona

1. Il testo del contratto di mostra si carica una volta in `contratti_testi` con lo script `scripts/loadContractText.ts`, con un numero di versione. Una versione caricata non si modifica: per cambiare il testo se ne carica una nuova.
2. L'agente (o l'admin) crea il contratto per una mostra in bozza: `POST /api/contracts/mostra/:mostraId`. Il server riempie il testo con i dati della mostra, calcola l'impronta SHA-256 del documento e invia via email un link personale ad artista e agente (valido 21 giorni).
3. L'artista apre `/firma/:token`, legge il testo completo, scrive nome e cognome, accetta e firma. Non serve un account.
4. L'agente firma dal link o dal pannello (`POST /api/contracts/:id/sign`). Con le due firme il contratto passa a `pronto_per_invio` e la mostra può essere inviata: senza, le regole Firestore bloccano l'invio.
5. Tag Tales firma per ultima, all'approvazione della mostra (`POST /api/contracts/:id/sign` con `ruolo: "tagtales"`, solo admin). Il contratto passa a `firmato`.
6. Il PDF con testo e registro delle firme si scarica da `GET /api/contracts/:id/pdf` (firmatari registrati e admin) o dal link.

Ogni firma registra nome, email, data e ora, IP, browser, metodo (accesso o link) e l'impronta del documento firmato. Se il testo cambia anche di una lettera, la firma viene rifiutata.

## Segnaposti del testo "mostra"

`{{mostra.titolo}}`, `{{mostra.dataPubblicazione}}`, `{{mostra.edizioneLimitata}}`, `{{mostra.libro}}`, `{{mostra.quotaLibroEur}}`, `{{mostra.pianoComunicazione}}`, `{{mostra.spedisce}}`, `{{mostra.allegatoA}}`, `{{agente.nome}}`, `{{agente.realta}}`, `{{agente.paese}}`, `{{agente.email}}`, `{{agente.accordoQuadroId}}`, `{{artista.nome}}`, `{{artista.nomeArte}}`, `{{artista.email}}`. Un segnaposto senza dato diventa `______`.

## Dati nuovi sulla mostra

`scrittoreId` (writer della mostra), `dataPubblicazione`, `pianoComunicazione`, `spedisce` (`agente` o `artista`), `opereContratto` (elenco per l'Allegato A: titolo, anno, tecnica, categoria, prezzoNettoEur). Tipi in `src/types/agentModel.ts`.

## Regole Firestore

Una mostra con agente si invia solo se il suo contratto è `pronto_per_invio` o `firmato`. I contratti nuovi non si firmano dal browser (solo dal server); i contratti storici, senza campo `tipo`, continuano con la firma semplice di prima. `contratti_testi` è solo per l'amministratore.

## Verifiche

86 test unitari, 13 test sulle regole, 4 test di integrazione sull'emulatore (creazione, firma dal link, ordine delle firme, PDF, accessi negati).

## Da fare dopo l'unione

1. Pubblicare le regole: `firebase deploy --only firestore:rules`.
2. Facoltativo: variabile `SITE_ORIGIN` su Hostinger se i link devono puntare a un indirizzo diverso da https://tagtalesgallery.com.
3. Quando il legale ha rivisto il testo: salvarlo in markdown con i segnaposti e caricarlo con lo script.

## Per il blocco interfaccia

Pannello agente: pulsante "Genera contratto" sulla mostra in bozza, stato delle firme, pulsante "Invia" attivo solo con contratto pronto. Pannello admin: pulsante "Approva e firma per Tag Tales" che firma e poi pubblica, elenco contratti con PDF, caricamento di un nuovo testo.
