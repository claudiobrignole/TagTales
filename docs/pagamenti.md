# Pagamenti agli artisti e agli agenti

Nota interna del 7 dicembre 2026. Paga Naito, che gestisce lo store. Tag Tales non incassa e non fa bonifici.

## Quando si paga

Il credito è il campo `pendingBalance` sull'utente. Si vede in area riservata, pagina Pagamenti, e nell'elenco saldi di Admin, Pagamenti.

Naito paga ogni 30 giorni, solo se il credito supera 500 euro. Il bonifico parte entro 10 giorni lavorativi da quando arriva la fattura o la ricevuta intestata a Naito (ditta individuale di Luna Naito, Via Monte Carmen 10, 6900 Lugano). Il credito non scade. Alla fine del contratto si salda anche il residuo sotto soglia, tolte le somme dovute per resi o contestazioni su prodotti spediti dall'artista.

Per l'agente vale la stessa soglia e la stessa cadenza (articolo 9 dell'accordo quadro). Poi l'agente paga i suoi artisti secondo gli accordi suoi: quel pagamento libera Naito verso l'artista per la mostra.

## Come si chiede

Dall'area riservata, Pagamenti, chi ha almeno 500 euro carica la fattura (finisce in Storage, cartella `invoices/{uid}/`) e invia la richiesta. La richiesta è un documento in `payouts`.

## Come si registra

Admin, Pagamenti (ci entra anche Naito). Si apre la richiesta, si scarica la fattura, si fa il bonifico, poi si segna pagata. La pagina imposta `stato: Pagato` e scala l'importo da `pendingBalance`. Le vendite che compongono il saldo stanno in `royalties`: prodotto, data, prezzo netto, tasso di cambio, quota. Gli importi in altra valuta sono già convertiti in euro al tasso della Banca centrale europea del giorno dell'ordine.
