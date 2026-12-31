import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Globe, Shield } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { useTranslation } from "react-i18next";
import { useI18n } from "../contexts/I18nContext";
import { usePublicData } from "../contexts/PublicDataContext";
import { langPrefixFor } from "../utils/lang";
import { localizedPath as pathFor } from "../utils/paths";
import { isItalian } from "../utils/lang";

export default function Footer() {
  const { t, i18n } = useTranslation();
  const { language: currentLang, setLanguage } = useI18n();
  const { pages: dynamicPages } = usePublicData();
  const [langDropdownOpen, setLangDropdownOpen] = useState(false);
  const languages = ["IT", "EN", "FR", "DE", "ES"];

  const langPrefix = langPrefixFor(currentLang);
  const localizedPath = (itPath: string, enPath?: string) =>
    pathFor(currentLang, itPath, enPath);

  const handleLangChange = (lang: string) => {
    setLanguage(lang as 'IT' | 'EN' | 'FR' | 'DE' | 'ES');
    setLangDropdownOpen(false);
  };

  return (
    <footer className="mt-auto shrink-0 w-full bg-[#121212] flex-col text-white py-12 px-[25px] md:px-[25px] relative z-10 overflow-hidden">
      <div className="w-full relative z-10">
        <div className="flex flex-col lg:flex-row gap-12 lg:gap-20 mb-[35px]">
          <div className="w-full lg:w-1/3">
            <img
              src="/TagTales-tagline-bianco-medium.png"
              alt="Tag Tales"
              className="w-[220px] md:w-[275px] lg:w-[320px] h-auto mb-6"
            />
            <p className="max-w-md text-sm md:text-base lg:text-lg mb-6 text-white font-medium">
              {t('footer.description', 'La storia di ogni writer inizia con una tag. Tag Tales Gallery connette graffiti writers e collezionisti attraverso mini mostre: opere originali, stampe in edizione limitata, print-on-demand. Zero intelligenza artificiale, solo stile originale.')}
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <div className="relative inline-block">
                <button
                  onClick={() => setLangDropdownOpen(!langDropdownOpen)}
                  className="flex items-center gap-2 hover:text-[#FF4F00] transition-colors focus:outline-none text-white border border-white/20 px-4 md:px-6 py-2 md:py-3 rounded-lg"
                >
                  <Globe size={20} />
                  <span className="font-bold text-sm md:text-base lg:text-lg">
                    {currentLang}
                  </span>
                </button>
                <AnimatePresence>
                  {langDropdownOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="absolute bottom-full left-0 mb-2 bg-[#F2EEE8] shadow-xl rounded-xl border border-[#EAE3D9] overflow-hidden min-w-[120px] z-50 text-[#121212]"
                    >
                      {languages.map((lang) => (
                        <button
                          key={lang}
                          onClick={() => handleLangChange(lang)}
                          className={
                            "w-full text-left px-4 md:px-5 py-2 md:py-3 text-sm lg:text-lg transition-colors block font-bold " +
                            (currentLang === lang
                              ? "bg-[#FF4F00] text-white"
                              : "hover:bg-white text-[#121212]")
                          }
                        >
                          {lang}
                        </button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <button
                onClick={() => window.dispatchEvent(new Event('open-cookie-settings'))}
                className="flex items-center gap-2 hover:text-[#FF4F00] transition-colors focus:outline-none text-white border border-white/20 px-4 md:px-6 py-2 md:py-3 rounded-lg cursor-pointer"
              >
                <Shield size={20} />
                <span className="font-bold text-sm md:text-base lg:text-lg uppercase">
                  {t('publicExtra.cookies')}
                </span>
              </button>
            </div>
          </div>

          <div className="w-full lg:w-2/3 grid grid-cols-2 gap-12">
            <div>
              <h4 className="font-bold text-[#FF4F00] mb-4 md:mb-6 uppercase tracking-widest text-sm lg:text-lg">
                {t("footer.menu", "Menu")}
              </h4>
              <ul className="space-y-2 text-sm lg:text-lg font-medium text-white">
                <li>
                  <Link to={localizedPath("/")} className="hover:text-[#FF4F00] transition-colors uppercase">
                    {t("nav.home", "HOME")}
                  </Link>
                </li>
                <li>
                  <Link to={localizedPath('/exhibitions')} className="hover:text-[#FF4F00] transition-colors uppercase">
                    {t("nav.mostre", "MOSTRE")}
                  </Link>
                </li>
                <li>
                  <Link to={localizedPath('/writers')} className="hover:text-[#FF4F00] transition-colors uppercase">
                    {t("nav.writers", "WRITERS")}
                  </Link>
                </li>
                <li>
                  <Link to={localizedPath('/agents')} className="hover:text-[#FF4F00] transition-colors uppercase">
                    {t("nav.agents", "AGENTI")}
                  </Link>
                </li>
                <li>
                  <Link to={localizedPath('/magazine')} className="hover:text-[#FF4F00] transition-colors uppercase">
                    {t("nav.magazine", "MAGAZINE")}
                  </Link>
                </li>
                <li>
                  <Link to={localizedPath('/apply')} className="hover:text-[#FF4F00] transition-colors uppercase">
                    {t("nav.applyCta", "ESPONI GRATIS")}
                  </Link>
                </li>
                <li>
                  <Link to={localizedPath('/about')} className="hover:text-[#FF4F00] transition-colors uppercase">
                    {t("nav.about", "SU DI NOI")}
                  </Link>
                </li>
                <li>
                  <Link to={localizedPath('/info/contact')} className="hover:text-[#FF4F00] transition-colors uppercase">
                    {t("nav.contact", "CONTATTI")}
                  </Link>
                </li>
                <li>
                  <a href="https://aelle.hiphop" target="_blank" rel="noopener noreferrer" className="hover:text-[#FF4F00] transition-colors uppercase">
                    AELLE
                  </a>
                </li>
                {dynamicPages.filter(p => p.inFooter1 && p.id !== 'contatti').map(p => {
                  const l = currentLang.toLowerCase();
                  return (
                    <li key={p.id}>
                      <Link to={`${langPrefix}/info/${p.id}`} className="hover:text-[#FF4F00] transition-colors uppercase">
                        {p[`titolo_${l}`] || p.titolo}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div>
              <h4 className="font-bold text-[#FF4F00] mb-4 md:mb-6 uppercase tracking-widest text-sm lg:text-lg">
                {t("footer.more", "Altro")}
              </h4>
              <ul className="space-y-2 text-sm lg:text-lg font-medium text-white mb-8 md:mb-10">
                {dynamicPages.filter(p => p.inFooter2 && p.id !== 'contatti').map(p => {
                  const l = currentLang.toLowerCase();
                  return (
                    <li key={p.id}>
                      <Link to={`${langPrefix}/info/${p.id}`} className="hover:text-[#FF4F00] transition-colors uppercase">
                        {p[`titolo_${l}`] || p.titolo}
                      </Link>
                    </li>
                  );
                })}
                <li>
                  <a
                    href="https://www.instagram.com/tagtales.gallery/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[#FF4F00] transition-colors uppercase"
                  >
                    INSTAGRAM
                  </a>
                </li>
                <li>
                  <a
                    href="https://www.youtube.com/@aellehiphopmagazine"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[#FF4F00] transition-colors uppercase"
                  >
                    YOUTUBE
                  </a>
                </li>
                <li>
                  <button
                    onClick={() => window.dispatchEvent(new Event('open-pwa-install'))}
                    className="hover:text-[#FF4F00] transition-colors uppercase cursor-pointer text-left font-medium block"
                  >
                    {t('pwa.downloadApp', "Scarica l'App")}
                  </button>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="border-t border-white/20 pt-8 text-center">
          <p className="font-medium text-white/80 w-full text-center">
            © {new Date().getFullYear()} Tag Tales Gallery by Brignole | {t('footer.country')}
          </p>
        </div>
      </div>
    </footer>
  );
}
