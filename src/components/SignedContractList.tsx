import React from "react";
import { useI18n } from "../contexts/I18nContext";

export type ListedContract = {
  id: string;
  titolo?: string;
  title?: string;
  tipo?: string;
  stato?: string;
  createdAt?: string | { toDate?: () => Date };
  date?: string | { toDate?: () => Date };
  documentUrl?: string;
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

/** Elenco in sola lettura. I contratti si firmano dal link email, non da questa pagina. */
export default function SignedContractList({ rows }: { rows: ListedContract[] }) {
  const { t } = useI18n();
  if (rows.length === 0) {
    return <p className="text-[#59554E]">{t("contracts.noContractsFound")}</p>;
  }
  return (
    <ul className="space-y-4">
      {rows.map((row) => {
        const when = contractStamp(row);
        const parsed = when ? new Date(when) : null;
        const tipo = row.tipo || "storico";
        const stato = row.stato || "";
        return (
          <li key={row.id} className="bg-white border border-[#EAE3D9] rounded-3xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-wider text-[#59554E]">{t(`contracts.kind.${tipo}`, tipo)}</p>
              <p className="text-xl font-bold uppercase text-[#121212] truncate">{row.titolo || row.title || row.id}</p>
              {parsed && !Number.isNaN(parsed.getTime()) ? <p className="text-sm text-[#59554E] mt-1">{parsed.toLocaleDateString("it-CH")}</p> : null}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {stato ? (
                <span className="text-xs font-bold uppercase tracking-wider rounded-full bg-[#F2EEE8] px-3 py-1">
                  {t(`contracts.flow.${stato}`, stato)}
                </span>
              ) : null}
              {row.documentUrl ? (
                <a href={row.documentUrl} target="_blank" rel="noopener noreferrer" className="text-xs font-bold uppercase tracking-wider text-[#FF4F00] underline">
                  {t("contracts.openDocument")}
                </a>
              ) : null}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
