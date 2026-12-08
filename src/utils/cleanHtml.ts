import DOMPurify from 'dompurify';

export const cleanHtml = (htmlContent: string | undefined | null): string => {
  if (!htmlContent) return '';
  const cleaned = htmlContent
    // Rimuove i soft hyphens e caratteri invisibili
    .replace(/&shy;/gi, '')
    .replace(/[\u00AD\u200B-\u200D\uFEFF]/g, '')
    // CONVERTE gli spazi non divisibili in spazi normali (FONDAMENTALE)
    .replace(/&nbsp;/gi, ' ')
    .replace(/\u00A0/g, ' ')
    // Rimuove i colori inline (es. color: rgb(...); o color: #... o color: black) per inherit dark mode
    .replace(/(?:background-)?color:\s*[^;"]+;?/gi, '')
    // Rimuove l'attributo style se è rimasto vuoto
    .replace(/style="\s*"/gi, '')
    // Rimuove i ritorni a capo dal sorgente HTML per evitare spazi extra con whitespace-pre-wrap
    .replace(/\r?\n|\r/g, '');

  // Protezione XSS in browser: rimuove <script>, onerror=, javascript: URLs preservando formattazione e iframe sicuri.
  if (typeof window !== 'undefined' && typeof DOMPurify?.sanitize === 'function') {
    return DOMPurify.sanitize(cleaned, {
      ADD_TAGS: ['iframe'],
      ADD_ATTR: ['allow', 'allowfullscreen', 'frameborder', 'scrolling', 'target', 'rel'],
    });
  }
  return cleaned;
};

