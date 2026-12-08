"""Genera le guide PDF per artisti (formula fai da te) e agenti, in italiano e in inglese."""
import base64, pathlib, html

HERE = pathlib.Path(__file__).parent
def b64(name):
    return base64.b64encode((HERE / name).read_bytes()).decode()

FONTS = f"""
@font-face {{ font-family: Karla; font-weight: 400; src: url(data:font/woff2;base64,{b64('package/files/karla-latin-400-normal.woff2')}) format('woff2'); }}
@font-face {{ font-family: Karla; font-weight: 700; src: url(data:font/woff2;base64,{b64('package/files/karla-latin-700-normal.woff2')}) format('woff2'); }}
@font-face {{ font-family: Karla; font-style: italic; src: url(data:font/woff2;base64,{b64('package/files/karla-latin-400-italic.woff2')}) format('woff2'); }}
@font-face {{ font-family: Shamgod; src: url(data:font/woff2;base64,{b64('shamgod-bold-webfont.woff2')}) format('woff2'); }}
"""
LOGO = b64("TAGTALES-logo-nero-medium.png")
SPLASH = b64("spruzzo-arancio.webp")

CSS = FONTS + """

* { box-sizing: border-box; }
body { font-family: Karla, sans-serif; color: #121212; font-size: 10.5pt; line-height: 1.5; margin: 0; }
.cover { display: flex; align-items: center; justify-content: space-between; border-bottom: 3px solid #121212; padding-bottom: 10mm; margin-bottom: 8mm; }
.cover img.logo { height: 22mm; }
.cover img.splash { height: 26mm; }
h1 { font-family: Shamgod; text-transform: uppercase; font-weight: normal; font-size: 44pt; line-height: 1; margin: 0 0 4mm; letter-spacing: 0; }
.kicker { font-weight: 700; text-transform: uppercase; letter-spacing: .12em; font-size: 9pt; color: #FF4F00; margin-bottom: 2mm; }
.lead { font-size: 12pt; margin: 0 0 6mm; }
h2 { font-family: Shamgod; text-transform: uppercase; font-weight: normal; font-size: 22pt; line-height: 1.1; margin: 0 0 2mm; padding-top: 6mm; letter-spacing: 0; break-after: avoid; }
p { margin: 0 0 3mm; }
ol.steps { padding-left: 5mm; margin: 0 0 3mm; }
ol.steps li { margin-bottom: 1.5mm; }
table { width: 100%; border-collapse: collapse; margin: 2mm 0 4mm; font-size: 9.5pt; break-inside: avoid; }
th { text-align: left; background: #121212; color: #fff; font-weight: 700; padding: 2mm 2.5mm; text-transform: uppercase; letter-spacing: .06em; font-size: 8pt; }
td { padding: 2mm 2.5mm; border-bottom: 1px solid #D9D1C5; vertical-align: top; }
tr:nth-child(even) td { background: #F2EEE8; }
.box { background: #FF4F00; color: #fff; padding: 4mm 5mm; border-radius: 3mm; margin: 4mm 0; break-inside: avoid; }
.box strong { color: #fff; }
.note { font-style: italic; color: #59554E; font-size: 9pt; }
.s { break-inside: avoid; }
.foot { margin-top: 6mm; break-inside: avoid; border-top: 1px solid #121212; padding-top: 3mm; font-size: 8.5pt; color: #59554E; }
"""

def table(head, rows):
    h = "".join(f"<th>{c}</th>" for c in head)
    r = "".join("<tr>" + "".join(f"<td>{c}</td>" for c in row) + "</tr>" for row in rows)
    return f"<table><thead><tr>{h}</tr></thead><tbody>{r}</tbody></table>"

def steps(items):
    return "<ol class='steps'>" + "".join(f"<li>{i}</li>" for i in items) + "</ol>"

# ---------- contenuti comuni ----------
def formats(lang, who):
    if lang == "it":
        return f"""
<h2>Formati di stampa</h2>
<p>Lo store stampa e spedisce in tutto il mondo tre formati su carta e su tela. Hanno tutti la stessa proporzione 2:3, quindi <strong>un solo file per opera</strong> va bene per il poster e per entrambe le tele.</p>
{table(["Prodotto", "Misura", "Quota {0} (prezzo pieno / in sconto)".format("tua" if who == "artista" else "dell'agente")], [
    ["Poster su carta", "61 × 91 cm (24 × 36\")", "19 € / 13 €"],
    ["Tela media grande", "51 × 76 cm (20 × 30\"), spessore 3,2 cm", "124 € / 90 €"],
    ["Tela grande", "102 × 152 cm (40 × 60\"), spessore 3,2 cm", "164 € / 104 €"],
    ["T-shirt", "stampa frontale", "7 € / 4 €"],
    ["Felpa", "stampa frontale", "9 € / 5 €"],
])}
<p class="note">Le quote sono fisse per ogni prodotto venduto, indipendenti dal prezzo. Gli sconti arrivano al massimo al 20%, al massimo tre volte l'anno.</p>
<h2>File da caricare</h2>
{table(["Uso", "Cosa serve"], [
    ["Tele e poster", "JPG, PNG o TIFF in RGB (sRGB), proporzione 2:3, <strong>almeno 6000 × 9000 pixel</strong>. Meglio ancora 12000 × 18000 se l'originale lo permette. Niente cornici, scritte o loghi aggiunti."],
    ["Bordi della tela", "La tela gira sui lati per 3,2 cm: tieni lettere e dettagli importanti ad almeno 4 cm dal bordo."],
    ["T-shirt e felpe", "PNG con <strong>sfondo trasparente</strong>, almeno 3600 × 4800 pixel."],
    ["Edizioni limitate e originali", "Una foto nitida e fedele ai colori, lato lungo di almeno 3000 pixel: serve per la mostra, la stampa la curi tu."],
])}
<p>Quando carichi un'opera la piattaforma ne controlla le misure e ti avvisa prima dell'invio se un file è troppo piccolo. I file di stampa si caricano così come sono, senza riduzioni.</p>
<div class="box"><strong>Solo opere fatte a mano.</strong> Niente immagini, elementi o testi generati con l'intelligenza artificiale. Le foto delle opere vanno benissimo: devono mostrare un lavoro fatto a mano.</div>
"""
    return f"""
<h2>Print formats</h2>
<p>The store prints and ships three paper and canvas formats worldwide. They all share the same 2:3 ratio, so <strong>one file per work</strong> covers the poster and both canvases.</p>
{table(["Product", "Size", "{0} share (full price / on sale)".format("Your" if who == "artista" else "Agent")], [
    ["Paper poster", "61 × 91 cm (24 × 36\")", "€19 / €13"],
    ["Medium-large canvas", "51 × 76 cm (20 × 30\"), 3.2 cm deep", "€124 / €90"],
    ["Large canvas", "102 × 152 cm (40 × 60\"), 3.2 cm deep", "€164 / €104"],
    ["T-shirt", "front print", "€7 / €4"],
    ["Hoodie", "front print", "€9 / €5"],
])}
<p class="note">Shares are fixed per product sold, whatever the price. Sales go up to 20% off, at most three times a year.</p>
<h2>Files to upload</h2>
{table(["Use", "What you need"], [
    ["Canvases and posters", "JPG, PNG or TIFF in RGB (sRGB), 2:3 ratio, <strong>at least 6000 × 9000 pixels</strong>. 12000 × 18000 is even better if the original allows it. No frames, captions or added logos."],
    ["Canvas edges", "The canvas wraps around the sides by 3.2 cm: keep letters and key details at least 4 cm from the edge."],
    ["T-shirts and hoodies", "PNG with a <strong>transparent background</strong>, at least 3600 × 4800 pixels."],
    ["Limited editions and originals", "A sharp, colour-accurate photo with a long side of at least 3000 pixels: it is for the show, you take care of the printing."],
])}
<p>When you upload a work the platform checks its size and warns you before you submit if a file is too small. Print files are uploaded as they are, without any reduction.</p>
<div class="box"><strong>Handmade works only.</strong> No images, elements or text generated with artificial intelligence. Photos of the works are perfectly fine: they must show handmade work.</div>
"""

def contact(lang):
    if lang == "it":
        return """<h2>Contatti</h2><p>Email: <strong>tagtales@brignole.ch</strong>. Sul sito trovi anche la chat di assistenza, il bollino in basso a destra su ogni pagina.</p>"""
    return """<h2>Contacts</h2><p>Email: <strong>tagtales@brignole.ch</strong>. You will also find the help chat on the website, the bubble at the bottom right of every page.</p>"""

def artist(lang):
    if lang == "it":
        return f"""
<div class="kicker">Formula fai da te</div>
<h1>Guida per artisti</h1>
<p class="lead">Tag Tales Gallery è una galleria solo online di graffiti writing. Esporre non costa nulla: piattaforma, store, stampa e spedizione dei prodotti, pagamenti e IVA non sono a tuo carico. Questa guida riassume come si lavora; le regole complete sono nel contratto che hai firmato, e in caso di dubbio vale il contratto.</p>
<h2>Chi fa cosa</h2>
{table(["Chi", "Cosa fa"], [
    ["Tag Tales", "Gestisce la vetrina: approva e pubblica le mostre. Non vende e non incassa."],
    ["Naito", "Gestisce Aelle + Tag Tales Store: crea i prodotti, riceve gli incassi e ti paga le quote."],
    ["Tu", "Prepari la mostra, spedisci le edizioni limitate e promuovi la mostra sui tuoi canali."],
])}
<h2>Come nasce una mostra</h2>
{steps([
    "Nella tua area riservata apri <strong>Le mie mostre</strong> e crei una nuova mostra.",
    "Compili la scheda: titolo, testo introduttivo, copertina, template, piano di comunicazione, chi spedisce, data di pubblicazione, libro o catalogo, edizione limitata (a tiratura fissa da 20 a 100 copie, oppure a tempo).",
    "Aggiungi le opere, ognuna nella sua categoria, con titolo, anno, tecnica e file.",
    "Invii la mostra a Tag Tales confermando elettronicamente la scheda e l'elenco delle opere: diventano l'Allegato A del tuo contratto per quella mostra.",
    "Tag Tales approva la mostra o ti indica cosa correggere. Dopo l'approvazione Naito crea i prodotti, la mostra va online e ricevi il sigillo \"Fatto a mano\" con il numero di verifica.",
])}
<h2>Cosa metti in mostra</h2>
{table(["Categoria", "Quante", "Chi produce e spedisce", "Cosa ricevi"], [
    ["Opere originali", "da 2 a 10", "Tu, vendita fuori dalla piattaforma: ti inoltriamo le richieste dei collezionisti", "Tutto il ricavato è tuo"],
    ["Stampe in edizione limitata", "da 2 a 10", "Tu: spedisci entro 5 giorni lavorativi e inserisci il tracciamento", "Prezzo netto meno 90 € a copia"],
    ["Tele e poster", "da 2 a 10", "Lo store, in tutto il mondo", "Quota fissa per prodotto"],
    ["T-shirt e felpe", "da 2 a 10", "Lo store, in tutto il mondo", "7 € a t-shirt, 9 € a felpa"],
])}
<p>Nel prezzo delle edizioni limitate considera stampa, imballo e spedizione, che sono a tuo carico. Le opere di tele, poster e abbigliamento devono essere diverse dalle opere originali e dalle edizioni limitate della stessa mostra.</p>
{formats('it', 'artista')}
<h2>Pagamenti</h2>
<p>Naito ti paga il credito maturato ogni 30 giorni, quando supera 500 €, con bonifico entro 10 giorni lavorativi dalla tua fattura o ricevuta intestata a Naito. Il credito non scade: alla fine del contratto ricevi il residuo anche sotto soglia. Nella tua area vedi ogni vendita con prodotto, data, prezzo netto, tasso di cambio e quota. Gli importi in dollari sono convertiti in euro al tasso della Banca centrale europea del giorno dell'ordine.</p>
<h2>Promozione e marchio</h2>
<p>Al lancio di ogni mostra pubblichi almeno un post e una storia sui tuoi canali. Puoi usare il nome Tag Tales Gallery solo per comunicare le tue mostre, per esempio "Mostra su Tag Tales Gallery".</p>
<h2>Durata e libertà</h2>
<p>Il contratto è a tempo indeterminato e si disdice con 2 mesi di preavviso. Ogni mostra resta in vendita 12 mesi e si rinnova da sola di anno in anno. Le licenze non sono esclusive: puoi esporre e vendere le stesse opere altrove, ma senza superare la tiratura dichiarata su Tag Tales. Alla fine della vendita, se l'hai scelto nella scheda, la mostra resta online come archivio.</p>
<h2>Con un agente o da solo</h2>
<p>Puoi lavorare da solo, con questa formula, oppure con <strong>un solo agente alla volta</strong>.</p>
<p>Per associarti a un agente, è lui che ti invita dalla scheda di una mostra. Nella tua area, sotto <strong>Il tuo agente</strong>, accetti o rifiuti. Se hai già un agente, prima chiudi quella collaborazione.</p>
<p>Per chiudere, sempre da <strong>Il tuo agente</strong>, usi <strong>Chiudi la collaborazione</strong>. Può chiuderla anche l'agente. Le mostre nuove non le prepara più lui. Quelle già firmate restano online con lui, e le quote già maturate restano sue.</p>
<p>Dopo la chiusura puoi scrivere a <strong>tagtales@brignole.ch</strong> e chiedere, per ogni mostra, una di queste tre cose (articolo 10.2 del contratto di mostra):</p>
{steps([
    "Passarla a un altro agente. Parte un nuovo contratto di mostra, con quattro firme.",
    "Passarla alla formula fai da te, se hai già firmato il contratto artista. Da quel momento le quote arrivano a te.",
    "Chiudere la vendita.",
])}
<p>Lo spostamento lo fa Tag Tales, non tu dalla dashboard. Se non hai ancora un account da artista fai da te, Tag Tales ti invita prima a registrarti e a firmare il contratto artista.</p>
{contact('it')}
<div class="foot">Guida aggiornata a dicembre 2026. Riassume il contratto artista, versione 0.1. Tag Tales Gallery by Brignole, Lugano, Svizzera.</div>
"""
    return f"""
<div class="kicker">Do-it-yourself formula</div>
<h1>Artist guide</h1>
<p class="lead">Tag Tales Gallery is an online-only graffiti writing gallery. Exhibiting costs you nothing: platform, store, printing and shipping of products, payments and VAT are not on you. This guide sums up how it works; the full rules are in the contract you signed, and if in doubt the contract prevails.</p>
<h2>Who does what</h2>
{table(["Who", "What they do"], [
    ["Tag Tales", "Runs the showcase: approves and publishes the shows. It does not sell and does not collect payments."],
    ["Naito", "Runs the Aelle + Tag Tales Store: creates the products, collects the payments and pays your shares."],
    ["You", "Prepare the show, ship the limited editions and promote the show on your channels."],
])}
<h2>How a show is born</h2>
{steps([
    "In your private area open <strong>My exhibitions</strong> and create a new show.",
    "Fill in the sheet: title, introduction, cover, template, communication plan, who ships, publication date, book or catalogue, limited edition (a fixed run of 20 to 100 copies, or timed).",
    "Add the works, each in its category, with title, year, technique and file.",
    "Send the show to Tag Tales by confirming the sheet and the list of works electronically: they become Annex A of your contract for that show.",
    "Tag Tales approves the show or tells you what to fix. Once approved, Naito creates the products, the show goes online and you receive the \"Handmade\" seal with its verification number.",
])}
<h2>What goes in a show</h2>
{table(["Category", "How many", "Who makes and ships", "What you get"], [
    ["Original works", "2 to 10", "You, sold outside the platform: we forward collectors' requests to you", "All proceeds are yours"],
    ["Limited edition prints", "2 to 10", "You: ship within 5 working days and add the tracking number", "Net price minus €90 per copy"],
    ["Canvases and posters", "2 to 10", "The store, worldwide", "Fixed share per product"],
    ["T-shirts and hoodies", "2 to 10", "The store, worldwide", "€7 per t-shirt, €9 per hoodie"],
])}
<p>When pricing limited editions, include printing, packing and shipping, which are on you. Works used for canvases, posters and apparel must differ from the originals and limited editions of the same show.</p>
{formats('en', 'artista')}
<h2>Payments</h2>
<p>Naito pays your accrued credit every 30 days once it exceeds €500, by bank transfer within 10 working days of your invoice or receipt addressed to Naito. Credit never expires: when the contract ends you get the balance even below the threshold. In your area you see every sale with product, date, net price, exchange rate and share. Amounts in dollars are converted to euros at the European Central Bank rate of the order date.</p>
<h2>Promotion and brand</h2>
<p>When each show launches you publish at least one post and one story on your channels. You may use the Tag Tales Gallery name only to announce your shows, for example "Show on Tag Tales Gallery".</p>
<h2>Duration and freedom</h2>
<p>The contract has no end date and can be terminated with 2 months' notice. Each show stays on sale for 12 months and renews by itself year after year. Licences are non-exclusive: you can exhibit and sell the same works elsewhere, without exceeding the edition size declared on Tag Tales. When the sale ends, if you chose it in the sheet, the show stays online as an archive.</p>
<h2>With an agent or on your own</h2>
<p>You can work on your own, with this formula, or with <strong>one agent at a time</strong>.</p>
<p>To join an agent, the agent invites you from a show sheet. In your area, under <strong>Your agent</strong>, you accept or decline. If you already have an agent, end that collaboration first.</p>
<p>To leave, still under <strong>Your agent</strong>, use <strong>End the collaboration</strong>. The agent can end it too. They no longer prepare your new shows. Shows already signed stay online with them, and shares already earned stay theirs.</p>
<p>After that you can write to <strong>tagtales@brignole.ch</strong> and ask, for each show, for one of these three things (article 10.2 of the show contract):</p>
{steps([
    "Move it to another agent. A new show contract starts, with four signatures.",
    "Move it to the do-it-yourself formula, if you have already signed the artist contract. From then on the shares come to you.",
    "End the sale.",
])}
<p>Tag Tales makes the move, not you from the dashboard. If you do not yet have a do-it-yourself artist account, Tag Tales first invites you to register and sign the artist contract.</p>
{contact('en')}
<div class="foot">Guide updated December 2026. It sums up the artist contract, version 0.1. Tag Tales Gallery by Brignole, Lugano, Switzerland.</div>
"""

def agent(lang):
    if lang == "it":
        return f"""
<div class="kicker">Gallerie, crew, collettivi, curatori</div>
<h1>Guida per agenti</h1>
<p class="lead">Tag Tales Gallery è una galleria solo online di graffiti writing. Come agente presenti le mostre degli artisti con cui lavori, gratis: piattaforma, store, stampa e spedizione dei prodotti, pagamenti e IVA non sono a tuo carico. Questa guida riassume come si lavora; le regole complete sono nell'accordo quadro e nei contratti di mostra, e in caso di dubbio valgono quelli.</p>
<h2>Chi fa cosa</h2>
{table(["Chi", "Cosa fa"], [
    ["Tag Tales", "Gestisce la vetrina: approva e pubblica le mostre. Non vende e non incassa."],
    ["Naito", "Gestisce Aelle + Tag Tales Store: crea i prodotti, riceve gli incassi e ti paga le quote."],
    ["Tu", "Scegli gli artisti, prepari le mostre, curi le spedizioni in proprio, promuovi e paghi gli artisti secondo i tuoi accordi con loro."],
    ["Gli artisti", "Firmano ogni contratto di mostra e concedono le licenze direttamente a Tag Tales e a Naito."],
])}
<h2>I due contratti</h2>
<p>L'<strong>accordo quadro</strong>, firmato da te, Naito e Tag Tales, fissa le regole comuni. Dura un anno e si rinnova da solo; si disdice con 2 mesi di preavviso sulla scadenza. Tag Tales ti chiede di organizzare almeno <strong>una mostra all'anno</strong>. Se non avviene, si valuta insieme se ha senso proseguire la collaborazione. Non c'è esclusiva in nessuna direzione.</p>
<p>Ogni mostra ha poi il suo <strong>contratto di mostra</strong>, firmato da quattro parti: Tag Tales, Naito, tu e l'artista. Lo generi dalla scheda della mostra; ognuno riceve il link per firmare via email.</p>
<h2>Come nasce una mostra</h2>
{steps([
    "Nella tua area riservata apri <strong>Le mie mostre</strong> e crei una nuova mostra per uno dei tuoi artisti.",
    "Compili la scheda e aggiungi le opere, ognuna nella sua categoria, con titolo, anno, tecnica e file.",
    "Generi il contratto di mostra e aspetti le firme dell'artista, di Naito e di Tag Tales.",
    "Invii la mostra a Tag Tales, che la approva o ti indica cosa correggere.",
    "Dopo l'approvazione Naito crea i prodotti, la mostra va online e l'artista riceve il sigillo \"Fatto a mano\" con il numero di verifica.",
])}
<p>Dopo tre mostre approvate senza contestazioni puoi diventare <strong>agente di fiducia</strong>, con un'approvazione semplificata.</p>
<h2>Cosa metti in mostra</h2>
{table(["Categoria", "Quante", "Chi produce e spedisce", "Quota all'agente"], [
    ["Opere originali", "da 2 a 10", "Vendita fuori dalla piattaforma: rispondi entro 3 giorni lavorativi alle richieste che ti inoltriamo", "Nessun incasso passa dallo store"],
    ["Stampe in edizione limitata", "da 2 a 10", "Tu o l'artista: spedizione entro 5 giorni lavorativi con tracciamento", "Prezzo netto meno 90 € a copia"],
    ["Tele e poster", "da 2 a 10", "Lo store, in tutto il mondo", "Quota fissa per prodotto"],
    ["T-shirt e felpe", "da 2 a 10", "Lo store, in tutto il mondo", "7 € a t-shirt, 9 € a felpa"],
])}
<p>Se affidi una spedizione all'artista resti tu responsabile verso Naito. Nel prezzo delle edizioni limitate considera stampa, imballo e spedizione.</p>
{formats('it', 'agente')}
<h2>Pagamenti</h2>
<p>Naito ti paga il credito maturato ogni 30 giorni, quando supera 500 €, con bonifico entro 10 giorni lavorativi dalla tua fattura o ricevuta intestata a Naito. Poi paghi gli artisti secondo i vostri accordi: il pagamento a te libera Naito verso l'artista per quella mostra. Il credito non scade. Tu e i tuoi artisti vedete le vendite nell'area riservata, con prodotto, data, prezzo netto, tasso di cambio e quota.</p>
<h2>Promozione e marchio</h2>
<p>Al lancio di ogni mostra pubblichi almeno un post e una storia, secondo il piano di comunicazione del contratto di mostra. Formule ammesse: "Mostra su Tag Tales Gallery" e "In mostra su tagtalesgallery.com". Non puoi presentarti come Tag Tales o come suo rappresentante.</p>
<h2>Collegare un artista e chiudere</h2>
<p>Dalla scheda della mostra usi <strong>Aggiungi un artista</strong>. Se è nuovo, la scheda writer si crea e si collega a te. Se ha già un account fai da te, gli arriva un invito: lo accetta dalla sua area, sotto <strong>Il tuo agente</strong>. Se lavora già con un altro agente, prima deve chiudere quella collaborazione. Un artista ha un solo agente alla volta.</p>
<p>Per chiudere, in <strong>I miei writer</strong> usi <strong>Chiudi la collaborazione</strong>. Può chiuderla anche l'artista. Non puoi più proporre mostre nuove con lui. Le mostre già firmate restano online e le quote già maturate restano tue.</p>
<p>Non sposti tu una mostra già firmata. Lo chiede l'artista, per iscritto, a <strong>tagtales@brignole.ch</strong> (articolo 10.2 del contratto di mostra). Tag Tales può passarla a un altro agente, con un nuovo contratto di mostra a quattro firme, oppure alla formula fai da te se l'artista ha firmato il contratto artista. Le quote maturate prima restano tue.</p>
{contact('it')}
<div class="foot">Guida aggiornata a dicembre 2026. Riassume l'accordo quadro agente, versione 0.3. Tag Tales Gallery by Brignole, Lugano, Svizzera.</div>
"""
    return f"""
<div class="kicker">Galleries, crews, collectives, curators</div>
<h1>Agent guide</h1>
<p class="lead">Tag Tales Gallery is an online-only graffiti writing gallery. As an agent you present shows by the artists you work with, for free: platform, store, printing and shipping of products, payments and VAT are not on you. This guide sums up how it works; the full rules are in the framework agreement and the show contracts, and if in doubt those prevail.</p>
<h2>Who does what</h2>
{table(["Who", "What they do"], [
    ["Tag Tales", "Runs the showcase: approves and publishes the shows. It does not sell and does not collect payments."],
    ["Naito", "Runs the Aelle + Tag Tales Store: creates the products, collects the payments and pays your shares."],
    ["You", "Choose the artists, prepare the shows, handle your own shipments, promote, and pay the artists under your own agreements with them."],
    ["The artists", "Sign each show contract and grant the licences directly to Tag Tales and Naito."],
])}
<h2>The two contracts</h2>
<p>The <strong>framework agreement</strong>, signed by you, Naito and Tag Tales, sets the common rules. It lasts one year and renews by itself; it can be terminated with 2 months' notice before the anniversary. Tag Tales asks you to organise at least <strong>one show a year</strong>. If that does not happen, you look together at whether it makes sense to continue the collaboration. There is no exclusivity either way.</p>
<p>Each show then has its own <strong>show contract</strong>, signed by four parties: Tag Tales, Naito, you and the artist. You generate it from the show sheet; everyone gets a signing link by email.</p>
<h2>How a show is born</h2>
{steps([
    "In your private area open <strong>My exhibitions</strong> and create a new show for one of your artists.",
    "Fill in the sheet and add the works, each in its category, with title, year, technique and file.",
    "Generate the show contract and wait for the signatures of the artist, Naito and Tag Tales.",
    "Send the show to Tag Tales, which approves it or tells you what to fix.",
    "Once approved, Naito creates the products, the show goes online and the artist receives the \"Handmade\" seal with its verification number.",
])}
<p>After three approved shows with no disputes you can become a <strong>trusted agent</strong>, with a simplified approval.</p>
<h2>What goes in a show</h2>
{table(["Category", "How many", "Who makes and ships", "Agent share"], [
    ["Original works", "2 to 10", "Sold outside the platform: reply within 3 working days to the requests we forward", "No payment goes through the store"],
    ["Limited edition prints", "2 to 10", "You or the artist: ship within 5 working days with tracking", "Net price minus €90 per copy"],
    ["Canvases and posters", "2 to 10", "The store, worldwide", "Fixed share per product"],
    ["T-shirts and hoodies", "2 to 10", "The store, worldwide", "€7 per t-shirt, €9 per hoodie"],
])}
<p>If you hand a shipment to the artist, you remain responsible towards Naito. When pricing limited editions, include printing, packing and shipping.</p>
{formats('en', 'agente')}
<h2>Payments</h2>
<p>Naito pays your accrued credit every 30 days once it exceeds €500, by bank transfer within 10 working days of your invoice or receipt addressed to Naito. You then pay the artists under your agreements: payment to you discharges Naito towards the artist for that show. Credit never expires. You and your artists see the sales in the private area, with product, date, net price, exchange rate and share.</p>
<h2>Promotion and brand</h2>
<p>When each show launches you publish at least one post and one story, following the communication plan in the show contract. Allowed wording: "Show on Tag Tales Gallery" and "On show at tagtalesgallery.com". You may not present yourself as Tag Tales or its representative.</p>
<h2>Linking an artist and ending it</h2>
<p>From the show sheet use <strong>Add an artist</strong>. If they are new, the writer profile is created and linked to you. If they already have a do-it-yourself account, they receive an invitation and accept it from their area, under <strong>Your agent</strong>. If they already work with another agent, they must end that collaboration first. An artist has one agent at a time.</p>
<p>To end it, in <strong>My writers</strong> use <strong>End the collaboration</strong>. The artist can end it too. You can no longer propose new shows with them. Shows already signed stay online and shares already earned stay yours.</p>
<p>You do not move a signed show yourself. The artist asks Tag Tales in writing at <strong>tagtales@brignole.ch</strong> (article 10.2 of the show contract). Tag Tales can move it to another agent, with a new four-signature show contract, or to the do-it-yourself formula if the artist has signed the artist contract. Shares earned before that stay yours.</p>
{contact('en')}
<div class="foot">Guide updated December 2026. It sums up the agent framework agreement, version 0.3. Tag Tales Gallery by Brignole, Lugano, Switzerland.</div>
"""

def sectionize(body):
    # Ogni titolo resta sulla stessa pagina della sua sezione.
    parts = body.split("<h2>")
    out = parts[0]
    for part in parts[1:]:
        out += f"<section class='s'><h2>{part}</section>"
    return out.replace("<div class=\"foot\">", "</section><div class=\"foot\">", 0)

def page(body, lang):
    body = sectionize(body)
    return f"""<!DOCTYPE html><html lang="{lang}"><head><meta charset="utf-8"><style>{CSS}</style></head><body>
<div class="cover"><img class="logo" src="data:image/png;base64,{LOGO}" alt="Tag Tales"><img class="splash" src="data:image/webp;base64,{SPLASH}" alt=""></div>
{body}</body></html>"""

if __name__ == "__main__":
    out = HERE / "out"; out.mkdir(exist_ok=True)
    jobs = {
        "tagtales-guida-artisti-it": artist("it"), "tagtales-artist-guide-en": artist("en"),
        "tagtales-guida-agenti-it": agent("it"), "tagtales-agent-guide-en": agent("en"),
    }
    # Le versioni francese, tedesca e spagnola sono traduzioni dell'inglese, salvate in bodies/<nome>.<lingua>.html.
    bodies = HERE / "bodies"; bodies.mkdir(exist_ok=True)
    for name in ("tagtales-artist-guide-en", "tagtales-agent-guide-en"):
        (bodies / f"{name}.html").write_text(jobs[name], encoding="utf-8")
    NAMES = {"fr": ("tagtales-guide-artistes-fr", "tagtales-guide-agents-fr"), "de": ("tagtales-leitfaden-kuenstler-de", "tagtales-leitfaden-agenten-de"), "es": ("tagtales-guia-artistas-es", "tagtales-guia-agentes-es")}
    for lang, (a_name, g_name) in NAMES.items():
        for src, dst in (("tagtales-artist-guide-en", a_name), ("tagtales-agent-guide-en", g_name)):
            f = bodies / f"{src}.{lang}.html"
            if f.exists():
                jobs[dst] = f.read_text(encoding="utf-8")
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page()
        for name, body in jobs.items():
            lang = name.rsplit("-", 1)[1]
            (out / f"{name}.html").write_text(page(body, lang), encoding="utf-8")
            pg.goto((out / f"{name}.html").as_uri()); pg.wait_for_timeout(500)
            pg.pdf(path=str(out / f"{name}.pdf"), format="A4", print_background=True,
                   display_header_footer=True, header_template="<span></span>",
                   footer_template="<div style='font-size:7pt;width:100%;text-align:right;padding-right:18mm;color:#59554E'><span class='pageNumber'></span> / <span class='totalPages'></span></div>",
                   margin={"top": "18mm", "bottom": "20mm", "left": "18mm", "right": "18mm"})
        b.close()
    print("ok")
