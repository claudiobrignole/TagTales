import React, { useState } from "react";
import { Download, Loader2 } from "lucide-react";
import { useI18n } from "../contexts/I18nContext";
import { authFetch } from "../utils/apiAuthClient";

export type ListedContract = {
  id: string;
  titolo?: string;
  title?: string;
  tipo?: string;
  stato?: string;
  createdAt?: string | { toDate?: () => Date };
  date?: string | { toDate?: () => Date };
  documentUrl?: string;
  testo?: string;
  documentoHash?: string;
};

export function contractStamp(row: ListedContract): string {
  const raw = row.createdAt || row.date;
  if (!raw) return "";
  if (typeof raw === "string") return raw;
  if (typeof raw === "object" && raw && "toDate" in raw && typeof raw.toDate === "function") {
    return raw.toDate().toISOString();
  }
  return "";
}

function pdfFileName(row: ListedContract): string {
  const raw = (row.titolo || row.title || row.id || "contratto")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
  return `${raw || "contratto"}.pdf`;
}

/** Elenco in sola lettura. I contratti si firmano dal link email, non da questa pagina. */
export default function SignedContractList({ rows }: { rows: ListedContract[] }) {
  const { t, language } = useI18n();
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState("");

  const handleDownloadPdf = async (row: ListedContract) => {
    setDownloadingId(row.id);
    setDownloadError("");
    try {
      const res = await authFetch(`/api/contracts/${encodeURIComponent(row.id)}/pdf?lang=${encodeURIComponent(String(language))}`);
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setDownloadError(data?.error || t("contracts.downloadError"));
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = pdfFileName(row);
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setDownloadError(t("contracts.downloadError"));
    } finally {
      setDownloadingId(null);
    }
  };

  if (rows.length === 0) {
    return <p className="text-[#59554E]">{t("contracts.noContractsFound")}</p>;
  }
  return (
    <div className="space-y-4">
      {downloadError ? (
        <p className="text-sm text-red-700 font-['Karla']" role="alert">
          {downloadError}
        </p>
      ) : null}
      <ul className="space-y-4">
        {rows.map((row) => {
          const when = contractStamp(row);
          const parsed = when ? new Date(when) : null;
          const tipo = row.tipo || "storico";
          const stato = row.stato || "";
          const canDownloadPdf =
            !row.documentUrl &&
            Boolean(row.testo || row.documentoHash) &&
            (stato === "firmato" || stato === "pronto_per_invio");
          const isDownloading = downloadingId === row.id;
          return (
            <li key={row.id} className="bg-white border border-[#EAE3D9] rounded-3xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-wider text-[#59554E]">{t(`contracts.kind.${tipo}`, tipo)}</p>
                <p className="text-xl font-bold uppercase text-[#121212] truncate">{row.titolo || row.title || row.id}</p>
                {parsed && !Number.isNaN(parsed.getTime()) ? <p className="text-sm text-[#59554E] mt-1">{parsed.toLocaleDateString("it-CH")}</p> : null}
              </div>
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                {stato ? (
                  <span className="text-xs font-bold uppercase tracking-wider rounded-full bg-[#F2EEE8] px-3 py-1 whitespace-nowrap">
                    {t(`contracts.flow.${stato}`, stato)}
                  </span>
                ) : null}
                {row.documentUrl ? (
                  <a href={row.documentUrl} target="_blank" rel="noopener noreferrer" className="text-xs font-bold uppercase tracking-wider text-[#FF4F00] underline whitespace-nowrap">
                    {t("contracts.openDocument")}
                  </a>
                ) : null}
                {canDownloadPdf ? (
                  <button
                    type="button"
                    disabled={isDownloading}
                    onClick={() => handleDownloadPdf(row)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#121212] hover:bg-[#FF4F00] text-white text-xs font-bold uppercase tracking-wider px-4 py-2 transition-colors whitespace-nowrap disabled:opacity-50 cursor-pointer"
                  >
                    {isDownloading ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
                    {isDownloading ? t("contracts.downloading") : t("contracts.downloadPdf")}
                  </button>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
