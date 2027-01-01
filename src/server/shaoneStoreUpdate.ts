import type { Firestore } from "firebase-admin/firestore";

const MOSTRA_ID = "qRzRjNCUnPy7x9XRped6";
const BACKUP_ID = "mostra-first-line-2027-01-01";

/** Opera della mostra → prodotto dello store. Nello store "The Writer's Codes" si chiama "Black Book". */
const PRODUCTS: Array<[RegExp, string]> = [
  [/^SKINNY 01\b/, "skinny-plate-01-limited-edition-print-with-original-shaone-tag"],
  [/^SKINNY 02\b/, "skinny-plate-02-limited-edition-print-with-original-shaone-tag"],
  [/^SKINNY 05\b/, "skinny-plate-05-limited-edition-print-with-original-shaone-tag"],
  [/^SKINNY 14\b/, "skinny-plate-14-limited-edition-print-with-original-shaone-tag"],
  [/^CREW \(1983\)/, "crew-1983-poster-electric-power-shaone-archive"],
  [/^SHAONE \(1997\)/, "shaone-1997-photo-poster"],
  [/^SKINNY POSTER\b/, "skinny-poster-by-shaone"],
  [/^10 DI SPADE POSTER\b/, "10-di-spade-poster-by-shaone"],
  [/^SKINNY T-SHIRT/, "skinny-by-shaone-t-shirt"],
  [/^SKINNY FELPA/, "skinny-by-shaone-crewneck-sweatshirt"],
  [/^THE WRITER'S CODES T-SHIRT/, "black-book-by-shaone-t-shirt"],
  [/^THE WRITER'S CODES FELPA/, "black-book-by-shaone-crewneck-sweatshirt"],
  [/^B-BOY T-SHIRT/, "b-boy-by-shaone-t-shirt"],
  [/^B-BOY FELPA/, "b-boy-by-shaone-crewneck-sweatshirt"],
  [/^10 DI SPADE T-SHIRT/, "10-di-spade-by-shaone-t-shirt"],
  [/^10 DI SPADE FELPA/, "10-di-spade-by-shaone-crewneck-sweatshirt"],
];

const captionOf = (img: any) => String(img?.caption || "").replace(/[’`]/g, "'").trim().toUpperCase();

const paragraphs = (title: string, ...text: string[]) => `<p><strong>${title}</strong></p>${text.map((t) => `<p>${t}</p>`).join("")}`;

/** Il libro, venduto e spedito da Hard2Buff. */
const BOOK = {
  id: "libro-skinny-1993-1995",
  type: "text_with_image_half",
  backgroundColor: "black",
  imagePosition: "left",
  mobileImageStack: "above",
  text: paragraphs(
    "SKINNY 1993-1995, IL LIBRO",
    "Per la prima volta in un unico volume le tavole di Skinny, il personaggio creato da Shaone nel 1993 e pubblicato a puntate su Aelle, insieme a sketch, lettering, testi e fotografie.",
    "A cura di Michele Pesce, testo introduttivo di Claudio SID Brignole. Copertina morbida, edizione bilingue in italiano e inglese. Venduto e spedito da Hard2Buff.",
  ),
  text_en: paragraphs(
    "SKINNY 1993-1995, THE BOOK",
    "For the first time in a single volume, the plates of Skinny, the character Shaone created in 1993 and published in episodes in Aelle, together with sketches, lettering, texts and photographs.",
    "Edited by Michele Pesce, introduction by Claudio SID Brignole. Softcover, bilingual edition in Italian and English. Sold and shipped by Hard2Buff.",
  ),
  text_fr: paragraphs(
    "SKINNY 1993-1995, LE LIVRE",
    "Pour la première fois réunies en un seul volume, les planches de Skinny, le personnage créé par Shaone en 1993 et publié en épisodes dans Aelle, avec des sketches, des lettrages, des textes et des photographies.",
    "Sous la direction de Michele Pesce, texte d'introduction de Claudio SID Brignole. Couverture souple, édition bilingue en italien et en anglais. Vendu et expédié par Hard2Buff.",
  ),
  text_de: paragraphs(
    "SKINNY 1993-1995, DAS BUCH",
    "Zum ersten Mal in einem Band: die Tafeln von Skinny, der Figur, die Shaone 1993 schuf und die in Folgen in Aelle erschien, dazu Sketches, Lettering, Texte und Fotografien.",
    "Herausgegeben von Michele Pesce, Einleitung von Claudio SID Brignole. Softcover, zweisprachige Ausgabe auf Italienisch und Englisch. Verkauf und Versand durch Hard2Buff.",
  ),
  text_es: paragraphs(
    "SKINNY 1993-1995, EL LIBRO",
    "Por primera vez en un solo volumen, las láminas de Skinny, el personaje creado por Shaone en 1993 y publicado por entregas en Aelle, junto con sketches, lettering, textos y fotografías.",
    "Edición a cargo de Michele Pesce, texto introductorio de Claudio SID Brignole. Tapa blanda, edición bilingüe en italiano e inglés. Vendido y enviado por Hard2Buff.",
  ),
  images: [
    {
      url: "/mostra-img/shaone-skinny-libro.webp",
      contactType: "shop",
      contactLink: "https://www.hard2buff.it/prodotto/shaone-skinny-1993-1995/",
    },
  ],
};

/**
 * Toglie dalla mostra le opere che lo store non vende (Skinny 06, 07 e 13 con i loro dettagli, poster Black Book e B-Boy,
 * Superfly, Killer Sorpresa), affianca quelle rimaste, collega ogni opera al suo prodotto
 * e aggiunge il libro dopo le tavole di Skinny.
 * Se la mostra non è quella attesa restituisce null e non cambia niente.
 */
export function withoutUnsoldWorks(blocks: any[]): any[] | null {
  const starts = (i: number, ...captions: string[]) => captions.every((c, k) => captionOf(blocks[i]?.images?.[k]).startsWith(c));
  const expected =
    blocks.length === 23 &&
    starts(8, "SKINNY 05", "SKINNY 06") && blocks[9]?.images?.length === 4 &&
    starts(10, "SKINNY 07", "SKINNY 13") && blocks[11]?.images?.length === 4 &&
    starts(12, "SKINNY 14", "") && blocks[12]?.images?.length === 2 &&
    starts(17, "SKINNY POSTER", "BLACK BOOK") &&
    starts(18, "10 DI SPADE POSTER", "B-BOY POSTER") &&
    starts(22, "SUPERFLY T-SHIRT", "SUPERFLY FELPA", "KILLER SORPRESA T-SHIRT", "KILLER SORPRESA FELPA");
  if (!expected) return null;

  const next = blocks.map((block) => ({ ...block }));
  next[8].images = [blocks[8].images[0], blocks[12].images[0]];
  next[9].images = [blocks[9].images[0], blocks[9].images[1], blocks[12].images[1]];
  next[17].images = [blocks[17].images[0], blocks[18].images[0]];
  next[10] = BOOK;
  return next
    .filter((_, i) => ![11, 12, 18, 22].includes(i))
    .map((block) =>
      block.images
        ? {
            ...block,
            images: block.images.map((img: any) => {
              const product = PRODUCTS.find(([name]) => name.test(captionOf(img)))?.[1];
              return product ? { ...img, productSlug: product } : img;
            }),
          }
        : block,
    );
}

/** Una volta sola: prima salva una copia completa dei blocchi, poi aggiorna la mostra. */
export async function removeUnsoldShaoneWorks(db: Firestore): Promise<void> {
  const ref = db.collection("mostre").doc(MOSTRA_ID);
  const backup = db.collection("backup_mostre").doc(BACKUP_ID);
  await db.runTransaction(async (tx) => {
    const [show, saved] = [await tx.get(ref), await tx.get(backup)];
    if (!show.exists || saved.exists) return;
    const blocks = show.data()?.blocks || [];
    const next = withoutUnsoldWorks(blocks);
    if (!next) return;
    const now = new Date().toISOString();
    tx.set(backup, { mostraId: MOSTRA_ID, blocks, createdAt: now });
    tx.update(ref, { blocks: next, updatedAt: now });
  });
}
