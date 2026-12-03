import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { doc, getDoc } from "firebase/firestore";
import { useI18n } from "../contexts/I18nContext";
import { db } from "../firebase";

/** Scheda minima: il modulo strutturato arriva con la parte C. */
export default function ExhibitionSheet() {
  const { id } = useParams();
  const { t } = useI18n();
  const [mostra, setMostra] = useState<Record<string, unknown> | null>(null);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    if (!id) return;
    getDoc(doc(db, "mostre", id)).then((snap) => {
      if (!snap.exists()) setMissing(true);
      else setMostra(snap.data() as Record<string, unknown>);
    });
  }, [id]);

  return (
    <div className="w-full space-y-8 font-['Karla']">
      <Link to="/app/mostre" className="text-xs font-bold uppercase tracking-wider text-[#FF4F00]">
        {t("myExhibitions.back")}
      </Link>
      {missing ? (
        <p>{t("myExhibitions.missing")}</p>
      ) : !mostra ? (
        <p>{t("common.loading")}</p>
      ) : (
        <header>
          <h1 className="text-4xl md:text-6xl font-['Shamgod'] leading-[0.8] text-[#121212] uppercase">
            {String(mostra.titolo || t("myExhibitions.untitled"))}
          </h1>
          <p className="mt-4 text-[#59554E] uppercase font-bold tracking-wider text-sm">
            {t(`myExhibitions.status.${String(mostra.statoFlusso || "bozza")}`)}
          </p>
        </header>
      )}
    </div>
  );
}
