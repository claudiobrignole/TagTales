import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import en from './locales/en.json';
import it from './locales/it.json';
import fr from './locales/fr.json';
import de from './locales/de.json';
import es from './locales/es.json';
import { langFromPathname } from './utils/lang';

i18n
  .use(initReactI18next)
  .init({
    resources: {
      en: { translation: en },
      it: { translation: it },
      fr: { translation: fr },
      de: { translation: de },
      es: { translation: es },
    },
    // Una chiave non ancora tradotta in francese, tedesco o spagnolo esce in inglese.
    fallbackLng: { it: ['en'], default: ['en'] },
    lng: typeof window !== 'undefined' ? langFromPathname(window.location.pathname) : 'it',
    supportedLngs: ['it', 'en', 'fr', 'de', 'es'],
    interpolation: {
      escapeValue: false,
    },
    react: {
      useSuspense: false,
    },
  });

export default i18n;
