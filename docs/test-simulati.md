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
