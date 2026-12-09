import React, { createContext, useContext, useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from './AuthContext';
import { db } from '../firebase';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { useNavigate, useLocation } from 'react-router-dom';

import { langFromPathname, normalizeLang, pickBrowserLang, stripLangPrefix, withLangPrefix, type SiteLangCode } from '../utils/lang';

/** Codice in maiuscolo usato dai componenti: 'IT', 'EN', 'FR', 'DE', 'ES'. */
type Language = 'IT' | 'EN' | 'FR' | 'DE' | 'ES';

/** Pagine che in italiano hanno un nome diverso da quello delle altre lingue. */
const IT_TO_FOREIGN: Record<string, string> = {
  '/su-di-noi': '/about',
  '/assistenza': '/support',
  '/candidati': '/apply',
  '/agenti': '/agents',
};
const FOREIGN_TO_IT: Record<string, string> = {
  '/about': '/su-di-noi',
  '/support': '/assistenza',
  '/apply': '/candidati',
  '/agents': '/agenti',
};

interface I18nContextType {
  language: Language;
  setLanguage: (lang: Language, skipRedirect?: boolean) => void;
  t: any;
  showLanguagePrompt: boolean;
  setShowLanguagePrompt: (show: boolean) => void;
  proposedLang: string;
}

const I18nContext = createContext<I18nContextType>({
  language: 'IT',
  setLanguage: () => {},
  t: (key) => key,
  showLanguagePrompt: false,
  setShowLanguagePrompt: () => {},
  proposedLang: 'EN',
});

export const useI18n = () => useContext(I18nContext);

const upper = (code: SiteLangCode) => code.toUpperCase() as Language;

export const I18nProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const [language, setLanguageState] = useState<Language>(() => upper(langFromPathname(window.location.pathname)));
  const [showLanguagePrompt, setShowLanguagePrompt] = useState(false);
  const [proposedLang, setProposedLang] = useState('EN');

  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const isDashboard = location.pathname.startsWith("/app");
    document.documentElement.lang = isDashboard ? (i18n.language || "it") : langFromPathname(location.pathname);
  }, [i18n.language, location.pathname]);

  useEffect(() => {
    const path = location.pathname;
    const isDashboard = path.startsWith("/app");

    // Nelle pagine pubbliche la lingua la decide l'indirizzo (una URL per lingua, come la indicizza Google).
    if (!isDashboard) {
      const next = langFromPathname(path);
      setLanguageState(upper(next));
      if (i18n.language !== next) i18n.changeLanguage(next);
      return;
    }

    // Area riservata: preferenza salvata, poi scelta nel browser, poi lingua del browser, poi inglese.
    const fetchUserLanguage = async () => {
      let resolved: SiteLangCode | null = null;
      if (user) {
        try {
          const userDoc = await getDoc(doc(db, "users", user.uid));
          resolved = userDoc.exists() ? normalizeLang(userDoc.data().language) : null;
        } catch (error) {
          console.error("Error fetching user language preference:", error);
        }
      }
      if (!resolved) resolved = normalizeLang(localStorage.getItem("app_language"));
      if (!resolved) resolved = pickBrowserLang(navigator.languages || [navigator.language]);
      setLanguageState(upper(resolved));
      if (i18n.language !== resolved) i18n.changeLanguage(resolved);
    };

    fetchUserLanguage();
  }, [user, location.pathname, i18n]);
  // Handle staggered and coordinated LanguagePrompt orchestration
  useEffect(() => {
    let timer: NodeJS.Timeout;

    const triggerPrompt = () => {
      sessionStorage.setItem('language_prompted', 'true');
      setShowLanguagePrompt(true);
    };

    const handleCookieClosed = () => {
      // Show language prompt after 2.0s of breathing space once Cookie Banner is interacted/closed
      timer = setTimeout(() => {
        triggerPrompt();
      }, 2000);
    };

    const checkAndStaggerPrompt = () => {
      const hasPrompted = sessionStorage.getItem('language_prompted');
      if (hasPrompted) {
        // Skip prompt, dispatch event so PWA can coordinate
        window.dispatchEvent(new CustomEvent('language-prompt-closed', { detail: { action: 'skipped_prompted' } }));
        return;
      }

      const browserLang = pickBrowserLang(navigator.languages || [navigator.language]);
      setProposedLang(browserLang.toUpperCase());
      if (browserLang === langFromPathname(window.location.pathname) || window.location.pathname.startsWith('/app')) {
        // La pagina è già nella lingua del browser: niente proposta.
        window.dispatchEvent(new CustomEvent('language-prompt-closed', { detail: { action: 'skipped_same_language' } }));
        return;
      }

      const storedConsent = localStorage.getItem('tagtales_cookie_consent_prefs');
      if (storedConsent) {
        // Since cookie banner isn't showing, display language prompt after 3.5 seconds
        timer = setTimeout(() => {
          triggerPrompt();
        }, 3500);
      } else {
        // Cookie banner is active or pending. Listen for its close event.
        window.addEventListener('cookie-banner-closed', handleCookieClosed);
      }
    };

    // Stagger initial check slightly to let layout settle
    const initTimer = setTimeout(() => {
      checkAndStaggerPrompt();
    }, 1000);

    return () => {
      clearTimeout(initTimer);
      clearTimeout(timer);
      window.removeEventListener('cookie-banner-closed', handleCookieClosed);
    };
  }, []);

  const setLanguage = async (lang: Language, skipRedirect?: boolean) => {
    const target = normalizeLang(lang) || 'en';
    setLanguageState(upper(target));
    i18n.changeLanguage(target);
    localStorage.setItem('app_language', target);
    // Ricorda la scelta anche per il server, così la home non rimanda più alla lingua del browser.
    document.cookie = `tt_lang=${target}; path=/; max-age=31536000; samesite=lax`;

    if (!skipRedirect && !location.pathname.startsWith('/app')) {
      const currentPath = location.pathname;
      const fromLang = langFromPathname(currentPath);
      const bare = stripLangPrefix(currentPath).replace(/\/+$/, '') || '/';
      const detail = bare.match(/^\/(exhibitions|writers|magazine|info)\/([^/]+)$/);
      let nextBare = bare;

      if (detail) {
        // Le pagine di dettaglio (e le pagine dinamiche /info/:id) hanno lo slug italiano e quello estero (slug_en).
        const section = detail[1] as 'exhibitions' | 'writers' | 'magazine' | 'info';
        const collectionName = { exhibitions: 'mostre', writers: 'scrittori', magazine: 'articoli', info: 'pagine' }[section];
        let slug = detail[2];
        if ((fromLang === 'it') !== (target === 'it')) {
          try {
            const { collection: col, doc: fsDoc, query: q, where, getDoc: fsGetDoc, getDocs, limit } = await import('firebase/firestore');
            const { db: firestoreDb } = await import('../firebase');
            if (section === 'info') {
              if (fromLang === 'it') {
                const byId = await fsGetDoc(fsDoc(firestoreDb, 'pagine', slug));
                if (byId.exists()) {
                  const data = byId.data();
                  slug = data.slug_en || byId.id;
                }
              } else {
                const snap = await getDocs(q(col(firestoreDb, 'pagine'), where('slug_en', '==', slug), limit(1)));
                if (!snap.empty) slug = snap.docs[0].id;
              }
            } else {
              const field = fromLang === 'it' ? 'slug' : 'slug_en';
              const snap = await getDocs(q(col(firestoreDb, collectionName), where(field, '==', slug), limit(1)));
              if (!snap.empty) {
                const data = snap.docs[0].data();
                slug = (target === 'it' ? data.slug : data.slug_en || data.slug) || slug;
              }
            }
          } catch (err) {
            console.error('[i18n] Slug translation failed, falling back:', err);
          }
        }
        nextBare = `/${section}/${slug}`;
      } else if (fromLang === 'it' && target !== 'it') {
        nextBare = IT_TO_FOREIGN[bare] || bare;
      } else if (fromLang !== 'it' && target === 'it') {
        nextBare = FOREIGN_TO_IT[bare] || bare;
      }

      const nextPath = withLangPrefix(target, nextBare);
      if (nextPath !== currentPath) navigate(nextPath + location.search);
    }

    if (user) {
      try {
        await updateDoc(doc(db, 'users', user.uid), { language: target });
      } catch (error) {
        console.error('Error saving language preference:', error);
      }
    }
  };

  return (
    <I18nContext.Provider value={{ language, setLanguage, t, showLanguagePrompt, setShowLanguagePrompt, proposedLang }}>
      {children}
    </I18nContext.Provider>
  );
};
