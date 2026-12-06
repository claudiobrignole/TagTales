import React, { useMemo } from "react";
import { Globe, Instagram, Mail } from "lucide-react";
import { useTranslation } from "react-i18next";
import PublicLayout from "../components/PublicLayout";
import SEO from "../components/SEO";
import LazyImage from "../components/LazyImage";
import { usePublicData } from "../contexts/PublicDataContext";
import { useI18n } from "../contexts/I18nContext";
import { PAGE } from "../constants/theme";
import { agentDate, pickForHome } from "../utils/catalogSort";
import { localizedPath } from "../utils/paths";

const shamgod = "font-['Shamgod'] uppercase leading-[0.8] tracking-normal";
const label = "font-['Karla'] font-bold uppercase tracking-wider";

/** Link Instagram da un nome utente o da un indirizzo completo. */
export function instagramUrl(value: string): string {
  const v = value.trim();
  if (!v) return "";
  if (/^https?:\/\//i.test(v)) return v;
  return `https://www.instagram.com/${v.replace(/^@/, "").replace(/^instagram\.com\//i, "")}`;
}

export function AgentCard({ agent, compact = false }: { agent: any; compact?: boolean }) {
  const { t } = useTranslation();
  const place = [agent.citta, agent.paese].filter(Boolean).join(", ");
  const site = String(agent.sito || "").trim();
  return (
    <article id={`agente-${agent.id}`} className="flex flex-col gap-3 min-w-0 scroll-mt-28">
      <div className="aspect-square rounded-[20px] overflow-hidden bg-[#EAE3D9]">
        {agent.immagine && <LazyImage src={agent.immagine} alt={agent.realta || agent.nome} className="w-full h-full object-cover" />}
      </div>
      <h3 className={`${shamgod} text-[32px] md:text-[40px] break-words`}>{agent.realta || agent.nome}</h3>
      {agent.realta && agent.nome && <p className={`${label} text-xs text-[#59554E]`}>{agent.nome}</p>}
      {place && <p className="text-sm text-[#59554E]">{place}</p>}
      {!compact && agent.bio && <p className="leading-relaxed whitespace-pre-line">{agent.bio}</p>}
      <div className="flex flex-wrap gap-2 pt-1">
        {agent.emailPubblica && (
          <a href={`mailto:${agent.emailPubblica}`} className="inline-flex items-center gap-2 rounded-full border border-[#121212] px-4 py-2 text-sm font-bold hover:bg-[#121212] hover:text-white">
            <Mail size={16} aria-hidden="true" /> {t("agentsPage.email")}
          </a>
        )}
        {agent.instagram && (
          <a href={instagramUrl(agent.instagram)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full border border-[#121212] px-4 py-2 text-sm font-bold hover:bg-[#121212] hover:text-white">
            <Instagram size={16} aria-hidden="true" /> Instagram
          </a>
        )}
        {site && (
          <a href={/^https?:\/\//i.test(site) ? site : `https://${site}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full border border-[#121212] px-4 py-2 text-sm font-bold hover:bg-[#121212] hover:text-white">
            <Globe size={16} aria-hidden="true" /> {t("agentsPage.website")}
          </a>
        )}
      </div>
    </article>
  );
}

export default function PublicAgents() {
  const { t } = useTranslation();
  const { language: lang } = useI18n();
  const { agents, loading } = usePublicData();
  const list = useMemo(() => pickForHome(agents, agents.length, agentDate), [agents]);
  const apply = `${localizedPath(lang, "/candidati", "/apply")}?tipo=agente`;

  return (
    <PublicLayout>
      <SEO title={t("agentsPage.seoTitle")} description={t("agentsPage.seoDescription")} />
      <div className={`${PAGE.GUTTER} ${PAGE.SECTION_Y} flex flex-col gap-10 font-['Karla'] text-[#121212]`}>
        <header className="flex flex-col gap-5 max-w-3xl">
          <h1 className={`${shamgod} text-[80px] md:text-[150px] lg:text-[200px]`}>{t("agentsPage.title")}</h1>
          <p className="text-lg md:text-xl leading-relaxed">{t("agentsPage.intro")}</p>
        </header>
        {loading ? (
          <p>{t("common.loading")}</p>
        ) : list.length === 0 ? (
          <p className="text-[#59554E]">{t("agentsPage.empty")}</p>
        ) : (
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((agent: any) => (
              <AgentCard key={agent.id} agent={agent} />
            ))}
          </div>
        )}
        <div className="border-t-[3px] border-[#121212] pt-6 flex flex-wrap items-center justify-between gap-4">
          <p className="text-lg">{t("agentsPage.becomeAgent")}</p>
          <a href={apply} className={`${label} inline-flex items-center justify-center rounded-full px-7 py-4 text-sm bg-[#FF4F00] text-white hover:bg-[#121212]`}>
            {t("agentsPage.applyCta")}
          </a>
        </div>
      </div>
    </PublicLayout>
  );
}
