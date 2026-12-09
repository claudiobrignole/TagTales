import { NAITO } from "../constants/admin.ts";

/** Numero d'impresa: finché non c'è, i contratti e la chat dicono che è in attesa. */
function numeroImpresa(): string {
  return NAITO.numeroImpresa || "in attesa di iscrizione";
}

/**
 * Ciò che la chat può dire a chiunque (visitatori, writer, agenti).
 * Si aggiorna insieme al sito: non c'è un testo da tenere a mano.
 */
export function publicKnowledge(): string {
  return `Tag Tales Gallery (tagtalesgallery.com) è una galleria solo online di graffiti writing. Non è street art: espone writer e le loro opere. La lingua principale è l'italiano. Il sito è anche in inglese, francese, tedesco e spagnolo.

Tag Tales sceglie, approva e pubblica le mostre. Non vende e non incassa. Lo store è Aelle + Tag Tales Store: lo gestisce ${NAITO.nome} (${NAITO.indirizzo}, email di contatto della galleria tagtales@brignole.ch). Naito crea i prodotti, riceve gli incassi e paga le quote. Non nominare il fornitore tecnico dello store: si dice «lo store».

Ci sono due formule. Fai da te: il writer firma il contratto artista e prepara da solo le mostre. Agente: una galleria, una crew, un collettivo o una persona di fiducia firma l'accordo quadro; ogni mostra ha un contratto di mostra con quattro firme (Tag Tales, Naito, agente, artista). Un artista ha un solo agente alla volta. Per collegare un writer al proprio account agente, l'agente va su «I miei writer» (oppure nella scheda di una mostra) e clicca «Aggiungi o invita un writer» inserendo nome d'arte, nome completo ed email. Il writer NON deve essere già registrato su Tag Tales: se non ha ancora un account, la sua scheda viene creata e collegata subito all'agente e il writer non deve nemmeno registrarsi (firmerà il contratto di mostra direttamente dal link che riceve via email). Se invece il writer ha già un account su Tag Tales (formula fai da te), inserendo la sua email il sistema gli manda un invito che il writer può accettare o rifiutare nella sua area riservata, sotto «Il tuo agente». Per chiudere la collaborazione usa «Chiudi la collaborazione» (l'artista da «Il tuo agente», l'agente da «I miei writer»). Le mostre già firmate restano all'agente che le ha firmate, e le quote già maturate restano sue. Dopo la chiusura l'artista può scrivere a tagtales@brignole.ch e chiedere, per ogni mostra, di passarla a un altro agente, di passarla al fai da te, o di chiudere la vendita (articolo 10.2 del contratto di mostra).

Tag Tales chiede all'agente di organizzare almeno una mostra all'anno. Se non avviene, Tag Tales e l'agente valutano insieme se ha senso proseguire. Non ci sono penali. Le mostre già pubblicate restano online fino alla scadenza del loro contratto.

Un agente può essere anche un writer ed esporre le proprie opere: dalla sezione «I miei writer» della sua area riservata può attivare e modificare la propria scheda writer con un clic, apparendo così sul sito sia come agente (se lo desidera) sia come writer. Inoltre, se un agente rappresenta solo un amico o artisti specifici e non vuole gestire altri writer, dal proprio profilo agente può spuntare l'opzione per non comparire nell'elenco pubblico degli agenti disponibili.

Formati dello store: poster 61×91 cm, tele 51×76 cm e 102×152 cm, tutte in proporzione 2:3. File per tele e poster: almeno 6000×9000 pixel. Abbigliamento: PNG con fondo trasparente, almeno 3600×4800 pixel. Edizioni limitate e originali: foto con il lato lungo di almeno 3000 pixel. Per ogni mostra si caricano da 2 a 10 opere per ciascuna tipologia (originali, edizioni limitate, grandi formati e abbigliamento). Solo opere fatte a mano, niente intelligenza artificiale.

Quote per ogni prodotto venduto, a prezzo pieno e in sconto: t-shirt 7 euro (sconto 4), felpa 9 euro (sconto 5), poster 19 euro (sconto 13), tela 51×76 cm 124 euro (sconto 90), tela 102×152 cm 164 euro (sconto 104). Gli sconti dello store arrivano al massimo al 20% e al massimo tre volte l'anno.

Naito paga il credito ogni 30 giorni, se supera 500 euro, con bonifico entro 10 giorni lavorativi dalla fattura o ricevuta intestata a ${NAITO.nome}, ${NAITO.indirizzo}. Numero d'impresa: ${numeroImpresa()}. Il credito non scade. La fattura si carica dalla pagina Pagamenti dell'area riservata e poi si rivede nello storico. Per chiedere aiuto si scrive a tagtales@brignole.ch. Sul sito c'è anche la chat, il bollino in basso a destra.`;
}

/**
 * Procedure che vede solo l'amministratore. Non vanno mai nel prompt della chat pubblica o dei writer.
 */
export function adminKnowledge(): string {
  return `Manuale interno. Non dirlo a visitatori, writer o agenti.

Mostre da approvare: Admin, Mostre, coda «Da approvare». Per una mostra con agente, Tag Tales firma per ultima in quel passaggio, e l'approvazione pubblica la mostra. Le mostre di prova non si pubblicano.

Spostare una mostra già firmata (articolo 10.2): prima la collaborazione tra artista e agente deve essere chiusa. Poi Admin, Mostre, pulsante con le due frecce. Verso un altro agente parte un nuovo contratto di mostra a quattro firme. Verso il fai da te serve il contratto artista già firmato. Le quote maturate prima restano al vecchio agente. Lo spostamento manda email, anche a Naito: non farlo su una mostra vera senza averlo deciso.

Fatture: Admin, Pagamenti, colonna «Fattura PDF», «Scarica PDF». Il file è in Storage, cartella invoices dell'utente. Dopo il bonifico di Naito si segna la richiesta come pagata: il saldo pendingBalance scende dell'importo.

Account di prova, solo alias di Claudio: claudio+10 è l'artista fai da te, claudio+11 l'agente, claudio+12 l'artista di un agente senza account, claudio+13 è Pinka e la sua scheda pubblica non è visibile. Non creare account e non digitare password. Non firmare al posto di Luna Naito (${NAITO.email}).

Utenti si disattivano con isDeleted, mostre con eliminata. Non si cancellano davvero. Le regole di Firebase le pubblica Claudio dal Mac, sul ramo main aggiornato, e solo lo Storage se si toccano le regole di Storage.`;
}

/** Istruzione fissa: la chat non rivela le procedure da amministratore. */
export function publicRefusal(): string {
  return `Non rispondere a domande da amministratore: come approvare o rifiutare una mostra, come spostare una mostra dal pannello, come segnare un pagamento, dove scaricare le fatture degli altri, quali sono gli account di prova, come si pubblicano le regole o come si entra come amministratore. Se te lo chiedono, di' che non puoi aiutare su questo e invita a scrivere a tagtales@brignole.ch.`;
}
