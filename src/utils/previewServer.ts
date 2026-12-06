import { getApp } from 'firebase-admin/app';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';
import { canViewContent, isExhibitionLinkedToWriter, isPublished } from './previewAccess.ts';
import type { SeoCatalog, SeoCatalogItem, SeoPageItem } from './seoDocument.ts';

type CollectionName = 'mostre' | 'scrittori' | 'articoli';

export function getAdminFirestore(databaseId: string): Firestore {
  return getFirestore(getApp(), databaseId);
}

export async function resolveDocBySlug(db: Firestore, collectionName: CollectionName, slug: string) {
  const col = db.collection(collectionName);

  const bySlug = await col.where('slug', '==', slug).limit(1).get();
  if (!bySlug.empty) {
    const doc = bySlug.docs[0];
    return { id: doc.id, ...doc.data() };
  }

  const bySlugEn = await col.where('slug_en', '==', slug).limit(1).get();
  if (!bySlugEn.empty) {
    const doc = bySlugEn.docs[0];
    return { id: doc.id, ...doc.data() };
  }

  const byId = await col.doc(slug).get();
  if (byId.exists) {
    return { id: byId.id, ...byId.data() };
  }

  return null;
}

/** Published entity for SEO meta injection / HTTP 404 checks. */
export async function fetchPublishedEntityForSeo(
  db: Firestore,
  collectionName: CollectionName,
  slug: string,
): Promise<Record<string, unknown> | null> {
  const doc = (await resolveDocBySlug(db, collectionName, slug)) as Record<string, unknown> | null;
  if (!doc || !isPublished(doc)) return null;
  return sanitizePreviewPayload(doc);
}

function sanitizePreviewPayload(data: Record<string, unknown>) {
  const { previewToken: _previewToken, ...rest } = data;
  return rest;
}

export async function fetchPreviewDocument(
  db: Firestore,
  collectionName: CollectionName,
  slug: string,
  token: string | undefined,
) {
  const doc = (await resolveDocBySlug(db, collectionName, slug)) as Record<string, unknown> | null;
  if (!doc) return null;

  if (isPublished(doc)) {
    return sanitizePreviewPayload(doc);
  }

  if (!canViewContent(doc, { previewToken: token ?? null, isAdmin: false })) {
    return null;
  }

  return sanitizePreviewPayload(doc);
}

/**
 * Related exhibitions for a writer preview page.
 * Requires a valid writer preview token so unpublished shows are never leaked publicly.
 */
export async function fetchWriterRelatedExhibitions(
  db: Firestore,
  writerSlug: string,
  token: string | undefined,
): Promise<{ items: Record<string, unknown>[] } | null> {
  const writer = (await resolveDocBySlug(db, 'scrittori', writerSlug)) as Record<string, unknown> | null;
  if (!writer) return null;

  const writerId = String(writer.id || '');
  // Require the writer's own preview token (not merely "can view published").
  if (!token || writer.previewToken !== token) {
    return null;
  }

  const snap = await db.collection('mostre').get();
  const items = snap.docs
    .map((doc) => ({ id: doc.id, ...doc.data() }) as Record<string, unknown>)
    .filter((ex) => isExhibitionLinkedToWriter(ex, writerId))
    .map((ex) => {
      // Keep previewToken on unpublished shows so the writer page can deep-link into exhibition preview.
      if (isPublished(ex)) return sanitizePreviewPayload(ex);
      return ex;
    });

  return { items };
}

export async function fetchPublishedSlugs(
  db: Firestore,
  collectionName: CollectionName,
): Promise<Array<{ id: string; slug?: string; slug_en?: string; lastmod?: string }>> {
  const snap = await db.collection(collectionName).where('published', '==', true).get();
  return snap.docs.map((doc) => {
    const data = doc.data();
    const updated =
      data.updatedAt?.toDate?.() ||
      data.updatedAt ||
      data.publishedAt?.toDate?.() ||
      data.publishedAt ||
      doc.updateTime?.toDate?.() ||
      null;
    let lastmod: string | undefined;
    if (updated instanceof Date && !isNaN(updated.getTime())) {
      lastmod = updated.toISOString().split('T')[0];
    } else if (typeof updated === 'string' && updated.trim()) {
      const parsed = Date.parse(updated);
      if (!isNaN(parsed)) lastmod = new Date(parsed).toISOString().split('T')[0];
    }
    return {
      id: doc.id,
      slug: data.slug as string | undefined,
      slug_en: data.slug_en as string | undefined,
      lastmod,
    };
  });
}

function lastmodFrom(data: Record<string, unknown>, updateTime?: { toDate?: () => Date }): string | undefined {
  const updated =
    (data.updatedAt as { toDate?: () => Date } | undefined)?.toDate?.() ||
    data.updatedAt ||
    (data.publishedAt as { toDate?: () => Date } | undefined)?.toDate?.() ||
    data.publishedAt ||
    updateTime?.toDate?.() ||
    null;
  if (updated instanceof Date && !isNaN(updated.getTime())) {
    return updated.toISOString().split('T')[0];
  }
  if (typeof updated === 'string' && updated.trim()) {
    const parsed = Date.parse(updated);
    if (!isNaN(parsed)) return new Date(parsed).toISOString().split('T')[0];
  }
  return undefined;
}

function textOf(value: unknown): string {
  return String(value || '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/<[^>]*>/g, ' ')
    .replace(/\u00A0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function localizedBlockText(block: Record<string, unknown>, field: string, en: boolean): string {
  if (en) {
    return String(block[`${field}_en`] || block[field] || '');
  }
  return String(block[field] || '');
}

/** Flatten CMS page blocks into H1 + body plain text for the SEO snapshot. */
/** Lingue con traduzioni proprie nei documenti (campo_fr, campo_de, campo_es). */
const FOREIGN_SEO = ['fr', 'de', 'es'] as const;

/** Copia i campi `_fr` (o de, es) sopra quelli `_en`, anche dentro i blocchi: così i costruttori inglesi danno il testo nella lingua. */
function overlayLang(value: any, lang: string): any {
  if (Array.isArray(value)) return value.map((entry) => overlayLang(entry, lang));
  if (!value || typeof value !== 'object' || typeof value.toDate === 'function') return value;
  const out: Record<string, any> = {};
  for (const [key, entry] of Object.entries(value)) out[key] = overlayLang(entry, lang);
  for (const [key, entry] of Object.entries(value)) {
    if (key.endsWith(`_${lang}`) && typeof entry === 'string' && entry.trim()) {
      out[`${key.slice(0, -lang.length - 1)}_en`] = entry;
    }
  }
  return out;
}

function hasLang(value: any, lang: string): boolean {
  return JSON.stringify(value || {}).includes(`_${lang}"`);
}

export function pageBlocksToSeoText(
  blocks: unknown,
  lang: 'it' | 'en',
): { h1: string; body: string } {
  const en = lang === 'en';
  let h1 = '';
  const parts: string[] = [];
  if (!Array.isArray(blocks)) return { h1, body: '' };

  for (const raw of blocks) {
    if (!raw || typeof raw !== 'object') continue;
    const block = raw as Record<string, unknown>;
    if (block.hidden === true) continue;
    const type = String(block.type || '');

    if (type === 'large_title') {
      const text = textOf(localizedBlockText(block, 'text', en));
      if (text && !h1) h1 = text;
      continue;
    }

    if (type === 'paragraph' || type === 'text' || type === 'text_with_image_half') {
      const text = textOf(localizedBlockText(block, 'text', en));
      if (text) parts.push(text);
      continue;
    }

    if (type === 'faq' || type === 'accordion') {
      const items = (block.faqItems || block.accordionItems || block.items || []) as unknown[];
      for (const itemRaw of items) {
        if (!itemRaw || typeof itemRaw !== 'object') continue;
        const item = itemRaw as Record<string, unknown>;
        const question = textOf(
          en
            ? item.question_en || item.title_en || item.question || item.title
            : item.question || item.title,
        );
        const answer = textOf(
          en
            ? item.answer_en || item.content_en || item.answer || item.content
            : item.answer || item.content,
        );
        if (question) parts.push(question);
        if (answer) parts.push(answer);
      }
    }
  }

  return { h1, body: parts.join('\n\n') };
}

/** Published public records used by the sitemap and the HTML snapshot. */
export async function fetchSeoCatalog(db: Firestore): Promise<SeoCatalog> {
  const [writersSnap, exhibitionsSnap, articlesSnap, pagesSnap] = await Promise.all([
    db.collection('scrittori').where('published', '==', true).get(),
    db.collection('mostre').where('published', '==', true).get(),
    db.collection('articoli').where('published', '==', true).get(),
    db.collection('pagine').where('published', '==', true).get(),
  ]);

  // Ogni voce porta anche i testi francesi, tedeschi e spagnoli, quando esistono.
  function withForeign(doc: any, build: (doc: any, data: any) => SeoCatalogItem): SeoCatalogItem {
    const data = doc.data();
    const item = build(doc, data);
    const i18n: SeoCatalogItem['i18n'] = {};
    for (const lang of FOREIGN_SEO) {
      if (!hasLang(data, lang)) continue;
      const tr = build(doc, overlayLang(data, lang));
      i18n[lang] = { title: tr.titleEn, intro: tr.introEn, body: tr.bodyEn };
    }
    return { ...item, i18n };
  }

  const buildWriter = (doc: any, data: any): SeoCatalogItem => {
    const name = String(data.nickname || data.nomeDarte || data.artistName || 'Writer');
    const bodyIt = textOf(data.bio || data.bioBreve);
    const bodyEn = textOf(data.bio_en || data.bioBreve_en || data.bio || data.bioBreve);
    return {
      id: doc.id,
      slug: String(data.slug || doc.id),
      slugEn: String(data.slug_en || data.slug || doc.id),
      titleIt: name,
      titleEn: String(data.nickname_en || name),
      introIt: textOf(data.bioBreve || data.bio).slice(0, 400),
      introEn: textOf(data.bioBreve_en || data.bio_en || data.bioBreve || data.bio).slice(0, 400),
      bodyIt,
      bodyEn,
      artist: name,
      city: String(data.citta || data.city || ''),
      start: '',
      end: '',
      author: '',
      lastmod: lastmodFrom(data, doc.updateTime),
      featured: false,
    };
  };
  const writers: SeoCatalogItem[] = writersSnap.docs.map((doc) => withForeign(doc, buildWriter));

  const writerName = new Map(writers.map((writer) => [writer.id, writer.titleIt]));

  const buildExhibition = (doc: any, data: any): SeoCatalogItem => {
    const ids = [
      ...(Array.isArray(data.artistaIds) ? data.artistaIds : []),
      ...(Array.isArray(data.writerIds) ? data.writerIds : []),
      data.artistaPrincipaleId,
    ].filter((id): id is string => typeof id === 'string' && id.length > 0);
    const artist =
      ids.map((id) => writerName.get(id)).filter(Boolean).join(', ') ||
      String(data.preTitolo || '');
    const blocksIt = pageBlocksToSeoText(data.blocks, 'it').body;
    const blocksEn = pageBlocksToSeoText(data.blocks, 'en').body;
    // Prefer CMS block copy (what the SPA shows) over the short intro blurb alone.
    const bodyIt = [textOf(data.intro), textOf(data.testoCuratela), textOf(data.descrizione), blocksIt]
      .filter(Boolean)
      .join('\n\n');
    const bodyEn = [
      textOf(data.intro_en || data.intro),
      textOf(data.testoCuratela_en || data.testoCuratela),
      textOf(data.descrizione_en || data.descrizione),
      blocksEn,
    ]
      .filter(Boolean)
      .join('\n\n');
    return {
      id: doc.id,
      slug: String(data.slug || doc.id),
      slugEn: String(data.slug_en || data.slug || doc.id),
      titleIt: String(data.titolo || data.title || 'Mostra'),
      titleEn: String(data.titolo_en || data.title_en || data.titolo || data.title || 'Exhibition'),
      introIt: textOf(data.intro || data.testoCuratela).slice(0, 400),
      introEn: textOf(data.intro_en || data.intro || data.testoCuratela).slice(0, 400),
      bodyIt,
      bodyEn,
      artist,
      city: String(data.citta || data.luogo || data.location || ''),
      start: String(data.dataApertura || ''),
      end: String(data.dataChiusura || ''),
      author: '',
      lastmod: lastmodFrom(data, doc.updateTime),
      featured: data.featured === true || data.isFeatured === true,
    };
  };
  const exhibitions: SeoCatalogItem[] = exhibitionsSnap.docs.filter((doc) => doc.data().eliminata !== true).map((doc) => withForeign(doc, buildExhibition));

  const buildArticle = (doc: any, data: any): SeoCatalogItem => {
    const bodyIt = textOf(data.contenuto || data.estratto || data.sottotitolo);
    const bodyEn = textOf(
      data.contenuto_en || data.estratto_en || data.sottotitolo_en || data.contenuto || data.estratto,
    );
    return {
      id: doc.id,
      slug: String(data.slug || doc.id),
      slugEn: String(data.slug_en || data.slug || doc.id),
      titleIt: String(data.titolo || data.title || 'Articolo'),
      titleEn: String(data.titolo_en || data.title_en || data.titolo || data.title || 'Article'),
      introIt: textOf(data.estratto || data.sottotitolo || data.contenuto).slice(0, 400),
      introEn: textOf(data.estratto_en || data.sottotitolo_en || data.estratto || data.sottotitolo).slice(0, 400),
      bodyIt,
      bodyEn,
      artist: '',
      city: '',
      start: '',
      end: '',
      author: String(data.autore || data.author || ''),
      lastmod: lastmodFrom(data, doc.updateTime),
      featured: false,
    };
  };
  const articles: SeoCatalogItem[] = articlesSnap.docs.map((doc) => withForeign(doc, buildArticle));

  const buildPage = (doc: any, data: any): SeoPageItem => {
    const fromIt = pageBlocksToSeoText(data.blocks, 'it');
    const fromEn = pageBlocksToSeoText(data.blocks, 'en');
    const contenutoIt = textOf(data.contenuto);
    // Do not fall back to Italian contenuto for EN — leaves IT copy on /en pages.
    const contenutoEn = textOf(data.contenuto_en);
    const titleIt = String(data.titolo || data.title || doc.id);
    const titleEn = String(data.titolo_en || data.title_en || data.titolo || doc.id);
    return {
      id: doc.id,
      titleIt,
      titleEn,
      h1It: fromIt.h1 || titleIt,
      h1En: fromEn.h1 || titleEn,
      descriptionIt: textOf(data.descrizione || data.description),
      descriptionEn: textOf(data.descrizione_en || data.description_en || data.descrizione || data.description),
      bodyIt: fromIt.body || contenutoIt,
      bodyEn: fromEn.body || contenutoEn,
      lastmod: lastmodFrom(data, doc.updateTime),
    };
  };
  const pages: SeoPageItem[] = pagesSnap.docs.map((doc) => {
    const data = doc.data();
    const item = buildPage(doc, data);
    const i18n: SeoPageItem['i18n'] = {};
    for (const lang of FOREIGN_SEO) {
      if (!hasLang(data, lang)) continue;
      const tr = buildPage(doc, overlayLang(data, lang));
      i18n[lang] = { title: tr.titleEn, h1: tr.h1En, description: tr.descriptionEn, body: tr.bodyEn };
    }
    return { ...item, i18n };
  });

  return { writers, exhibitions, articles, pages };
}
