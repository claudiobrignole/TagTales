# Istruzioni per chi prosegue il lavoro su Tag Tales

Documento di passaggio del 7 dicembre 2026. Leggilo tutto prima di toccare qualsiasi cosa. Leggi anche `AGENTS.md` (regole di progetto, tutte vincolanti) e `ROADMAP.md`.

## Il progetto in breve

Tag Tales Gallery (tagtalesgallery.com) è una galleria online di graffiti writing, in cinque lingue (it, en, fr, de, es; l'italiano è la lingua principale e fa fede nei contratti). Lo store è Aelle + Tag Tales Store, gestito da Naito (Luna Naito), che incassa e paga le quote. Tag Tales espone, approva e pubblica, ma non vende.

Due formule: **fai da te** (il writer firma il contratto artista e prepara da solo le mostre) e **agente** (galleria, crew o collettivo con accordo quadro; ogni mostra ha un contratto di mostra a quattro firme: Tag Tales, Naito, agente, artista).

Tecnica: React + Vite, Express in `server.ts` (compilato in `dist/server.js`), Firebase (Auth, Firestore con database con nome, Storage), email con Resend. Hosting su Hostinger con pubblicazione automatica a ogni unione su `main` del repository GitHub `claudiobrignole/TagTales`.

## Regole che non si discutono

1. **Non pubblicare mai le regole di Firebase** (`firestore.rules`, `storage.rules`). Le modifichi nel codice, le provi sull'emulatore, e il deploy lo fa Claudio dal suo Mac con `firebase deploy --only firestore:rules,storage`, dopo `git pull origin main` sul ramo `main`. Attenzione: sul Mac in passato la cartella era rimasta su un ramo vecchio e il deploy ha rimesso online regole vecchie. Prima del deploy `git log -1` deve mostrare l'ultimo commit di `main`.
2. **Non cambiare mai** gli script `build` e `start` di `package.json` né il file d'ingresso `dist/server.js` (regola 7 di `AGENTS.md`).
3. **Niente `window.confirm` o `window.alert`**: per le azioni distruttive si usa `src/components/DoubleConfirmDialog.tsx`.
4. **Nessuna cancellazione vera**: utenti con `isDeleted: true`, mostre con `eliminata: true` (più `eliminataAt`, `eliminataDa`). Mai `deleteDoc` su utenti o mostre.
5. **Niente chiavi o password in chat, nei commit o nei log.** `serviceAccountKey.json` e `.env` non vanno mai committati.
6. **Non creare account, non digitare password, non entrare come amministratore.** Gli account di prova sono solo `claudio+10@brignole.ch` (artista fai da te), `claudio+11@brignole.ch` (agente) e `claudio+12@brignole.ch` (artista di un agente, senza account). Le azioni da amministratore le fa Claudio.
7. **Scritture sul database di produzione** solo se rientrano in quello che Claudio ha chiesto, e sempre dopo aver salvato una copia dei documenti in `var/kb/` sul Mac.
8. **Non mandare email vere a terzi** senza chiedere prima. Luna Naito (luna@naito.work) firma lei per Naito: mai firmare al suo posto.
9. **Mai nominare il fornitore tecnico dello store** nelle pagine pubbliche, nelle email o nella chat. Si dice "lo store" o "il fornitore tecnico dello store".
10. Ogni modifica passa da un ramo e una pull request su GitHub; Claudio unisce. Prima della PR: `npx tsc --noEmit`, `npx vitest run` (oggi 122 test, tutti verdi) e `npm run build`.

## Stile dei testi (sito, email, chat, messaggi a Claudio)

Italiano diretto, mai troppo formale. Niente trattino lungo come punteggiatura. Pochi elenchi puntati. Titoli con la maiuscola solo sulla prima lettera e sui nomi propri. Si usa "writer", e "street art" solo dove serve a dire che Tag Tales non lo è. Testo e icone su fondo arancio sempre bianchi. Ogni testo visibile va in tutte e cinque le lingue (`src/locales/*.json`; le email in `src/server/emailTexts.ts` e `src/server/emailTemplates.ts`). Claudio preferisce risposte brevi e domande precise quando manca un'informazione: non procedere su una scelta che spetta a lui.

## Dove sono le cose

Contratti: testi attivi su Firestore in `contratti_testi` (`artista-0.1`, `agente-0.3`, `mostra-0.2`), copia in `docs/contratti/` con le traduzioni di cortesia in `docs/contratti/traduzioni/`. Se cambi un testo, cambialo nei file e su Firestore, in tutte le lingue, con copia di sicurezza. I contratti già firmati conservano il proprio testo.

Chat di assistenza: le informazioni stanno su Firestore in `chat_config/public` e `chat_config/writers` (campo `knowledgeBase`, in italiano; il server traduce nella lingua di chi scrive). Ogni novità visibile agli utenti va aggiunta lì.

Guide PDF: `public/guide/` (dieci file), generate da `scripts/guide/build.py`.

Test simulati: script in `var/sim/` sul Mac (fuori dal repository). Entrano come gli account di prova con un gettone creato dall'SDK amministrativo, senza password. Esito in `docs/test-simulati.md`.

## Cose da sapere sul funzionamento

Un artista ha un solo agente alla volta (`scrittori.agenteId`). L'agente invita, l'artista accetta dalla sua area (`richieste_agente`), entrambi possono chiudere la collaborazione. Per l'articolo 10.2 del contratto di mostra, dopo la separazione l'artista può chiedere di spostare le mostre già firmate: lo fa l'amministratore da Admin, Mostre, con il pulsante a due frecce (`/api/admin/mostre/:id/sposta`).

Le quote delle vendite si assegnano in `src/utils/royaltyBeneficiary.ts`: lo store raggruppa i prodotti per writer e non per mostra, quindi l'agente da pagare si ricava dalle mostre pubblicate del writer. Se un writer ha mostre con beneficiari diversi si paga la più recente e si scrive un avviso `multiple_beneficiaries` in `fourthwall_alerts`. Non cambiare questa logica senza parlarne con Claudio: tocca i soldi.

I file delle opere vengono misurati sul server (`src/server/imageMeasure.ts`): tele e poster 2:3 da almeno 6000 × 9000 pixel, abbigliamento PNG trasparente da almeno 3600 × 4800, edizioni limitate e originali almeno 3000 pixel sul lato lungo. Formati dello store: poster 61×91 cm, tele 51×76 e 102×152 cm.

Le mostre nuove usano il modello "First Line" (`src/utils/mostraToBlocks.ts`): copertina, introduzione e testo, video, opere per categoria.

## Situazione al 7 dicembre 2026

Da unire: **PR #58** (le mostre eliminate non si pubblicano e non compaiono sul sito). Nessun deploy di regole necessario.

In sospeso:

1. Il contratto di mostra di prova `JSxaKj0VSEvWotbEmzH4` (mostra `dJshz7RgkVFUWHBSXPvl`, agente claudio+11, artista claudio+12) aspetta le firme di Claudio, di claudio+12 e di Luna. Dopo le firme va verificato che il contratto risulti firmato, che il PDF si scarichi e che la scheda writer di "Test Dodici" non si colleghi a nessun account (claudio+12 non ne ha). Poi mostra e contratto di prova vanno chiusi.
2. Lo spostamento di una mostra verso un altro agente non è ancora stato provato: serve un secondo agente di prova (per esempio claudio+13, creato da Claudio tramite candidatura e accordo quadro).
3. Test che richiedono l'amministratore (punti 7.2-7.7 di `ROADMAP.md`): approvazione e rifiuto di una mostra con motivo, pubblicazione, sigillo, vendita simulata con quota nelle dashboard, link di firma scaduto, area riservata nelle cinque lingue e da telefono. Si fanno insieme a Claudio.
4. Fuori dal codice (`ROADMAP.md` 4.7-4.8): reindirizzare `aelle.hiphop/store/...` verso `store.aelle.hiphop` con Rank Math, attivare Cloudflare Turnstile se lo spam continua. Le Cloud Functions vecchie sono state eliminate il 7 dicembre 2026 e la cartella `functions/` non c'è più.
5. Gli agenti che hanno firmato l'accordo quadro prima del 6 dicembre non hanno la scheda pubblica in `agenti_pubblici`: Claudio la attiva da Admin, Agenti.

Dati di prova ancora presenti, da lasciare o chiudere solo su richiesta: scheda writer "Test Dodici" (`vW31k7Doreh4vTSVMUOs`) collegata a claudio+11; la scheda di claudio+10 ha nello storico una collaborazione chiusa con claudio+11.

## Come lavorare senza fare danni

Prima di ogni modifica, leggi il codice coinvolto e cerca dove altro è usato. Dopo ogni modifica: tipi, test, build. Se tocchi le regole di Firebase, aggiungi un caso in `tests/rules/` e provalo sull'emulatore (istruzioni in `tests/rules/README.md`), poi chiedi a Claudio il deploy. Se un dato sul database va corretto, prima la copia in `var/kb/`, poi la modifica, poi la verifica. Se qualcosa non torna, fermati e chiedi. Alla fine di ogni lavoro: un riassunto breve a Claudio con il link alla PR e quello che deve fare lui (unire, eventuale deploy delle regole).
