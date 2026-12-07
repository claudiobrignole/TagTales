import React, { useState, useEffect, useMemo } from "react";
import { motion, useScroll, useMotionValueEvent } from "motion/react";
import { Link } from "react-router-dom";
import clsx from "clsx";
import { useTranslation } from "react-i18next";
import { useI18n } from "../contexts/I18nContext";
import { usePublicData } from "../contexts/PublicDataContext";
import { db } from "../firebase";
import { collection, query, where, getDocs, orderBy } from "firebase/firestore";

import PublicLayout from "../components/PublicLayout";
import SEO from "../components/SEO";
import { getLocalizedField } from "../utils/localization";
import { IMAGE_RADIUS, PAGE } from "../constants/theme";
import LazyImage from "../components/LazyImage";
import { localizedDetailPath } from "../utils/paths";
import CatalogSortControl from "../components/CatalogSortControl";
import { sortCatalog, writerDate, type CatalogSort } from "../utils/catalogSort";
import { langPrefixFor } from "../utils/lang";

export default function PublicWriters() {
  const { t, i18n } = useTranslation();
  const { language: lang } = useI18n();
  const langPrefix = langPrefixFor(lang);

  const [writers, setWriters] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const { scrollY } = useScroll();
  const [hiddenFilterBar, setHiddenFilterBar] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [sortMode, setSortMode] = useState<CatalogSort>("manual");

  useMotionValueEvent(scrollY, "change", (latest) => {
    const previous = scrollY.getPrevious() || 0;
    if (latest > previous && latest > 150) {
      setHiddenFilterBar(true);
    } else {
      setHiddenFilterBar(false);
    }
  });

  const { writers: cachedWriters, exhibitions, loading: cachedPublicLoading } = usePublicData();
  const [onlyVerified, setOnlyVerified] = useState(false);

  useEffect(() => {
    if (!cachedPublicLoading) {
      setWriters(cachedWriters);
      setLoading(false);
    }
  }, [cachedPublicLoading, cachedWriters]);

  const filteredWriters = useMemo(() => {
    const matches = writers.filter((w) => {
      const nickname =
        getLocalizedField(w, "nickname", lang) ||
        getLocalizedField(w, "artistName", lang) ||
        "Writer";
      const citta =
        getLocalizedField(w, "citta", lang) ||
        getLocalizedField(w, "city", lang) ||
        "";
      const paese =
        getLocalizedField(w, "paese", lang) ||
        getLocalizedField(w, "country", lang) ||
        "";
      return (
        nickname.toLowerCase().includes(searchQuery.toLowerCase()) ||
        citta.toLowerCase().includes(searchQuery.toLowerCase()) ||
        paese.toLowerCase().includes(searchQuery.toLowerCase())
      );
    });
    const verified = new Set<string>();
    exhibitions.forEach((show) => {
      if (!show.sigilloNumero) return;
      if (show.scrittoreId) verified.add(show.scrittoreId);
      (show.artistaIds || show.writerIds || []).forEach((id: string) => verified.add(id));
    });
    const narrowed = onlyVerified ? matches.filter((writer) => verified.has(writer.id)) : matches;
    return sortCatalog(narrowed, sortMode, writerDate);
  }, [writers, exhibitions, searchQuery, lang, sortMode, onlyVerified]);

  return (
    <PublicLayout>
      <SEO
        title={t("seo.writersTitle", "Writers di graffiti | Tag Tales")}
        description={t(
          "seo.writersDesc",
          "Scopri i migliori writer della scena internazionale su Tag Tales Gallery.",
        )}
        keywords={t(
          "seo.writersKeywords",
          "writers graffiti, graffiti writing, writer profiles, tag tales, urban artists",
        )}
      />

      {/* Search Filter Strip */}
      <motion.div
        animate={{
          opacity: hiddenFilterBar ? 0 : 1,
          y: hiddenFilterBar ? -100 : 0,
        }}
        transition={{ duration: 0.2 }}
        className="fixed top-[65px] lg:top-[75px] w-full z-40 bg-[#121212] border-b border-white/10 px-[15px] md:px-[25px] py-3 shadow-xl"
      >
        {/* Mobile toggle */}
        <div className="md:hidden flex justify-between items-center text-white">
          <p className="font-['Shamgod'] text-2xl uppercase tracking-widest text-white leading-none md:hidden">
            {t("nav.writers", "WRITERS")}
          </p>
          <button
            onClick={() => setIsFilterOpen(!isFilterOpen)}
            className="text-xs border border-white/30 px-4 py-1.5 rounded-full uppercase"
          >
            {isFilterOpen ? "Chiudi" : "Apri"}
          </button>
        </div>

        {/* Filters Desktop & Mobile */}
        <div
          className={clsx(
            "flex-col md:flex-row gap-4 mt-4 md:mt-0 transition-all text-white",
            isFilterOpen ? "flex" : "hidden md:flex",
            "items-stretch md:items-center justify-between",
          )}
        >
          <div className="flex flex-col md:flex-row gap-4 w-full md:w-auto flex-1 items-stretch md:items-center">
            <h1 className="hidden md:block font-['Shamgod'] text-white text-[40px] leading-none uppercase shrink-0 mr-4 mt-1">
              {t("nav.writers", "WRITERS")}
            </h1>
            <input
              type="text"
              placeholder={t("search.writers", "Cerca writer, città...")}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-white/10 text-white placeholder-white/50 px-4 py-2.5 rounded-full border-none outline-none focus:ring-2 focus:ring-[#FF4F00] text-sm w-full md:max-w-[300px]"
            />
          </div>
          <label className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider">
            <input type="checkbox" checked={onlyVerified} onChange={(e) => setOnlyVerified(e.target.checked)} />
            {t("publicExtra.verified", "Writer verificati")}
          </label>
          <CatalogSortControl
            variant="dark"
            value={sortMode}
            onChange={setSortMode}
            manualLabel={t("sort.gallery", "Ordine galleria")}
            newestLabel={t("sort.newest", "Più recenti")}
          />
        </div>
      </motion.div>

      <div className={`pt-[96px] ${PAGE.GUTTER} pb-32 bg-[#121212] min-h-[100svh] text-white`}>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full mx-auto"
        >
          {loading ? (
            <div className="flex justify-center items-center py-20 uppercase font-['Shamgod'] text-4xl">
              {t("common.loading", "Caricamento...")}
            </div>
          ) : filteredWriters.length === 0 ? (
            <p className="text-xl mt-12 uppercase">
              {t("publicExtra.noWriters", "Nessun writer trovato.")}
            </p>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-[15px] md:gap-[25px]">
              {filteredWriters.map((writer) => {
                const nickname =
                  getLocalizedField(writer, "nickname", lang) ||
                  getLocalizedField(writer, "artistName", lang) ||
                  "Writer";
                const citta =
                  getLocalizedField(writer, "citta", lang) ||
                  getLocalizedField(writer, "city", lang) ||
                  "";
                const paese =
                  getLocalizedField(writer, "paese", lang) ||
                  getLocalizedField(writer, "country", lang) ||
                  "";

                return (
                  <Link
                    key={writer.id}
                    to={localizedDetailPath(lang, "/writers", writer.slug || writer.id, writer.slug_en)}
                    className="group block"
                  >
                    <div
                      className={clsx(
                        "aspect-square bg-white overflow-hidden mb-4 relative group-hover:scale-[1.02] transition-transform duration-500",
                        IMAGE_RADIUS.MD,
                      )}
                    >
                      {writer.fotoProfilo &&
                      writer.fotoProfilo.trim() !== "" ? (
                        <>
                          <LazyImage
                            src={writer.fotoProfilo}
                            alt={nickname}
                            className="opacity-80 mix-blend-luminosity group-hover:mix-blend-normal group-hover:scale-105 transition-all duration-700"
                            loading="lazy"
                            width={400}
                            height={400}
                            style={{ objectFit: "cover" }}
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-[#121212] via-transparent to-transparent opacity-60" />
                        </>
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-4xl font-['Shamgod'] text-[#121212]/20">
                          ?
                        </div>
                      )}
                    </div>
                    <h3 className="text-2xl md:text-3xl font-['Shamgod'] uppercase text-white group-hover:text-[#FF4F00] transition-colors leading-[0.9]">
                      {nickname}
                    </h3>
                    <p className="text-white/60 font-bold mt-1 uppercase tracking-wider text-[10px] md:text-sm">
                      {citta} {paese}
                    </p>
                  </Link>
                );
              })}
            </div>
          )}
        </motion.div>
      </div>
    </PublicLayout>
  );
}
