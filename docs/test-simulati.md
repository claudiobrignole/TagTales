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
