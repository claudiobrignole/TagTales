import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { doc, getDoc } from "firebase/firestore";
import { signOut } from "firebase/auth";
import {
  ArrowRight,
  Bell,
  CreditCard,
  FileText,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Mail,
  Receipt,
  Settings,
  User,
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { auth, db } from "../firebase";
import { useAuth } from "../contexts/AuthContext";
import { useI18n } from "../contexts/I18nContext";
import { isAdminRole, isAgentRole, isNaitoRole } from "../utils/roles";
import { localizedPath } from "../utils/paths";

type MenuItem = { to: string; icon: React.ComponentType<{ size?: number }>; labelKey: string };

const WRITER_ITEMS: MenuItem[] = [
  { to: "/app", icon: LayoutDashboard, labelKey: "dashboard" },
  { to: "/app/mostre", icon: ImageIcon, labelKey: "myExhibitions" },
  { to: "/app/sales", icon: Receipt, labelKey: "sales" },
  { to: "/app/payments", icon: CreditCard, labelKey: "payments" },
  { to: "/app/contracts", icon: FileText, labelKey: "contracts" },
  { to: "/app/profile", icon: Settings, labelKey: "profile" },
];

const AGENT_ITEMS: MenuItem[] = [
  { to: "/app", icon: LayoutDashboard, labelKey: "dashboard" },
  { to: "/app/mostre", icon: ImageIcon, labelKey: "myExhibitions" },
  { to: "/app/writer-agente", icon: User, labelKey: "myWriters" },
  { to: "/app/sales", icon: Receipt, labelKey: "sales" },
  { to: "/app/payments", icon: CreditCard, labelKey: "payments" },
  { to: "/app/contracts", icon: FileText, labelKey: "contracts" },
  { to: "/app/profilo-agente", icon: Settings, labelKey: "agentProfile" },
];

const NAITO_ITEMS: MenuItem[] = [
  { to: "/app/admin/payments", icon: CreditCard, labelKey: "paymentRequests" },
  { to: "/app/admin/sales", icon: Receipt, labelKey: "allSales" },
];

// Opzione A: pulsante principale Area Admin + 6 scorciatoie principali
const ADMIN_SHORTCUTS: MenuItem[] = [
  { to: "/app/admin/exhibitions?coda=inviata", icon: Bell, labelKey: "exhibitionsToApprove" },
  { to: "/app/admin/candidature", icon: Mail, labelKey: "applications" },
  { to: "/app/admin/payments", icon: CreditCard, labelKey: "paymentRequests" },
  { to: "/app/admin/sales", icon: Receipt, labelKey: "allSales" },
  { to: "/app/admin/exhibitions", icon: LayoutDashboard, labelKey: "manageExhibitions" },
  { to: "/app/admin/writers", icon: User, labelKey: "manageWriters" },
];

export default function HeaderUserMenu({ compact = false }: { compact?: boolean }) {
  const { user } = useAuth();
  const { t, language } = useI18n();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [userData, setUserData] = useState<{ role?: string; artistName?: string; avatarUrl?: string } | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!user) {
      setUserData(null);
      return;
    }
    let active = true;
    getDoc(doc(db, "users", user.uid))
      .then((snap) => {
        if (active && snap.exists()) setUserData(snap.data() as any);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [user]);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!user) {
    return (
      <Link
        to={localizedPath(language, "/login")}
        className={
          compact
            ? "inline-flex items-center rounded-full border border-[#121212] text-[#121212] px-3 py-1.5 text-[0.7rem] font-['Karla'] font-bold uppercase tracking-wider hover:bg-[#121212] hover:text-white transition-colors whitespace-nowrap"
            : "inline-flex items-center rounded-full border border-[#121212] text-[#121212] px-4 xl:px-5 py-2 xl:py-2.5 font-['Karla'] font-bold uppercase tracking-wider hover:bg-[#121212] hover:text-[#F2EEE8] transition-colors whitespace-nowrap"
        }
      >
        {t("nav.login", "Log-in")}
      </Link>
    );
  }

  const isAdmin = isAdminRole(userData?.role, user.email);
  const isNaito = !isAdmin && isNaitoRole(userData?.role);
  const isAgent = !isAdmin && !isNaito && isAgentRole(userData?.role);

  const items = isAdmin ? ADMIN_SHORTCUTS : isNaito ? NAITO_ITEMS : isAgent ? AGENT_ITEMS : WRITER_ITEMS;
  const backendHome = isAdmin ? "/app/admin" : isNaito ? "/app/admin/payments" : "/app";
  const initial = (userData?.artistName || user.displayName || user.email || "U").trim().charAt(0).toUpperCase();
  const displayName = userData?.artistName || user.displayName || user.email || "";
  const roleLabel = isAdmin ? "Admin" : isNaito ? "Naito" : isAgent ? "Agent" : "Writer";

  const handleLogout = async () => {
    setOpen(false);
    await signOut(auth);
    navigate(localizedPath(language, "/"));
  };

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={t("nav.goToBackend", "Area riservata")}
        className="w-9 h-9 xl:w-10 xl:h-10 rounded-full bg-[#121212] text-white font-['Karla'] font-bold text-sm flex items-center justify-center overflow-hidden hover:ring-2 hover:ring-[#FF4F00] transition-all cursor-pointer focus:outline-none"
      >
        {userData?.avatarUrl ? (
          <img src={userData.avatarUrl} alt={displayName} className="w-full h-full object-cover" />
        ) : (
          <span>{initial}</span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.15 }}
            className="absolute top-full right-0 mt-2.5 w-64 bg-white text-[#121212] rounded-2xl shadow-xl border border-[#EAE3D9] overflow-hidden z-50 font-['Karla'] normal-case tracking-normal"
          >
            {/* Header utente */}
            <div className="px-4 py-3 border-b border-[#EAE3D9] bg-[#F2EEE8]/60">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-bold text-[#121212] truncate">{displayName}</p>
                <span className="shrink-0 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#121212] text-white">
                  {roleLabel}
                </span>
              </div>
              {user.email && user.email !== displayName && (
                <p className="text-xs text-[#59554E] truncate mt-0.5">{user.email}</p>
              )}
            </div>

            {/* Passaggio diretto al backend */}
            <div className="p-2 border-b border-[#EAE3D9]">
              <Link
                to={backendHome}
                onClick={() => setOpen(false)}
                className="flex items-center justify-between gap-2 w-full px-3 py-2.5 rounded-xl bg-[#FF4F00] text-white text-xs font-bold uppercase tracking-wider hover:bg-[#121212] transition-colors"
              >
                <span>{isAdmin ? t("nav.goToAdmin", "Vai all'Area Admin") : t("nav.goToBackend", "Vai all'area riservata")}</span>
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>

            {/* Voci sidebar del ruolo */}
            <nav className="py-1.5 px-1.5 max-h-[60vh] overflow-y-auto">
              {items.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-[#121212] hover:bg-[#F2EEE8] hover:text-[#FF4F00] transition-colors"
                >
                  <item.icon size={16} />
                  <span className="truncate">{t(`nav.${item.labelKey}`)}</span>
                </Link>
              ))}
            </nav>

            {/* Logout */}
            <div className="p-1.5 border-t border-[#EAE3D9]">
              <button
                type="button"
                onClick={handleLogout}
                className="flex items-center gap-2.5 w-full px-3 py-2 rounded-xl text-sm font-bold text-[#59554E] hover:bg-[#F2EEE8] hover:text-[#121212] transition-colors cursor-pointer"
              >
                <LogOut size={16} />
                <span>{t("common.logout", "Esci")}</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
