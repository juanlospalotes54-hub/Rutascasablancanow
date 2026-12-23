import { Link, useRouterState } from "@tanstack/react-router";
import { Globe, LogOut, User } from "lucide-react";
import { IDIOMAS, useIdioma, type Idioma } from "@/hooks/idioma-context";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { useEffect, useState, type ReactNode } from "react";

const LINK = "whitespace-nowrap rounded-full px-2 py-1.5 font-medium text-muted-foreground transition hover:bg-secondary hover:text-foreground";
const ACTIVO = "bg-primary text-primary-foreground shadow-sm";

function Cuenta() {
  const { session, esMunicipalidad, cargando } = useAuth();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { t } = useIdioma();
  if (cargando) return null;
  if (!session) return <Link to="/auth" className="flex shrink-0 items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-sm font-medium hover:bg-secondary"><User className="size-4" />{t("nav.ingresar")}</Link>;
  async function salir() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }
  return (
    <div className="flex shrink-0 items-center gap-1 text-sm">
      {esMunicipalidad && <Link to="/estadisticas" className={LINK}>{t("nav.estadisticas")}</Link>}
      {session.user.app_metadata["role"] === "moderador" && <Link to="/moderacion" className={LINK}>{t("nav.moderacion")}</Link>}
      <button onClick={salir} className="flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 font-medium hover:bg-secondary" title={session.user.email}><LogOut className="size-4" />{t("nav.salir")}</button>
    </div>
  );
}

function SelectorIdioma() {
  const { idioma, setIdioma, t } = useIdioma();
  return (
    <label className="flex shrink-0 items-center gap-1 rounded-full border border-border px-1.5 py-1 text-xs">
      <Globe className="size-3 shrink-0 text-muted-foreground" />
      <span className="sr-only">{t("nav.idioma")}</span>
      <select value={idioma} onChange={(e) => setIdioma(e.target.value as Idioma)} aria-label={t("nav.idioma")} className="w-24 min-w-0 cursor-pointer bg-transparent font-medium outline-hidden">
        {IDIOMAS.map((i) => <option key={i.code} value={i.code}>{i.flag} {i.label}</option>)}
      </select>
    </label>
  );
}

export function SiteHeader() {
  const { t } = useIdioma();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const [seccionActiva, setSeccionActiva] = useState<"inicio" | "conversor" | null>(null);

  useEffect(() => {
    const sincronizarSeccion = () => {
      setSeccionActiva(window.location.hash === "#conversor" ? "conversor" : window.location.pathname === "/" ? "inicio" : null);
    };
    sincronizarSeccion();
    window.addEventListener("hashchange", sincronizarSeccion);
    window.addEventListener("popstate", sincronizarSeccion);
    return () => {
      window.removeEventListener("hashchange", sincronizarSeccion);
      window.removeEventListener("popstate", sincronizarSeccion);
    };
  }, []);

  useEffect(() => {
    if (window.location.hash !== "#conversor") return;
    const ir = () => document.getElementById("conversor")?.scrollIntoView({ behavior: "smooth", block: "start" });
    const temporizador = window.setTimeout(ir, 120);
    window.addEventListener("load", ir);
    return () => {
      window.clearTimeout(temporizador);
      window.removeEventListener("load", ir);
    };
  }, []);

  function abrirInicio() {
    setSeccionActiva("inicio");
    window.history.replaceState({}, "", "/");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function abrirConversor() {
    setSeccionActiva("conversor");
    window.history.replaceState({}, "", "/#conversor");
    window.setTimeout(() => document.getElementById("conversor")?.scrollIntoView({ behavior: "smooth", block: "start" }), 80);
  }
  return (
    <header className="sticky top-0 z-[1000] border-b border-border/60 bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 py-3">
          <Link to="/" className="flex shrink-0 items-center gap-2">
            <img src="/logo-casablanca.svg?v=1" alt="" className="size-11 shrink-0 object-contain" />
            <span className="whitespace-nowrap font-display text-lg font-semibold lg:text-xl">Rutas <span className="text-primary">Casa Blanca</span></span>
          </Link>
        <div className="flex w-full min-w-0 flex-wrap items-center gap-1 sm:w-auto sm:flex-1 sm:justify-end">
        <SelectorIdioma />
        <nav className="flex flex-wrap items-center gap-0 text-sm">
          <button type="button" onClick={abrirInicio} className={LINK + (seccionActiva === "inicio" ? " " + ACTIVO : "")} aria-current={seccionActiva === "inicio" ? "page" : undefined}>{t("nav.inicio")}</button>
          <Link to="/mapa" activeOptions={{ exact: true }} onClick={() => setSeccionActiva(null)} className={LINK + (pathname === "/mapa" ? " " + ACTIVO : "")} aria-current={pathname === "/mapa" ? "page" : undefined}>{t("nav.mapa")}</Link>
          <Link to="/traducir" activeOptions={{ exact: true }} onClick={() => setSeccionActiva(null)} className={LINK + (pathname === "/traducir" ? " " + ACTIVO : "")} aria-current={pathname === "/traducir" ? "page" : undefined}>{t("nav.traducir")}</Link>
          <button type="button" onClick={abrirConversor} className={LINK + (seccionActiva === "conversor" ? " " + ACTIVO : "")} aria-current={seccionActiva === "conversor" ? "page" : undefined}>{t("nav.conversor")}</button>
          <Link to="/pymes" activeOptions={{ exact: true }} onClick={() => setSeccionActiva(null)} className={LINK + (pathname === "/pymes" ? " " + ACTIVO : "")} aria-current={pathname === "/pymes" ? "page" : undefined}>{t("nav.emprende")}</Link>
        </nav>
        <Cuenta />
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  const { t } = useIdioma();
  return (
    <footer className="mt-24 bg-foreground text-background">
      <div className="mx-auto grid max-w-7xl gap-6 px-5 py-12 md:grid-cols-3">
        <div><p className="font-display text-2xl">Rutas Casa Blanca</p><p className="mt-2 text-sm opacity-70">{t("footer.texto")}</p></div>
        <p className="text-sm opacity-70">{t("footer.aviso")}</p>
        <p className="text-sm opacity-70">Mapas © OpenStreetMap contributors</p>
      </div>
    </footer>
  );
}

export function PageHero({ eyebrow, title, text, image }: { eyebrow: string; title: string; text: string; image: string }) {
  return (
    <section className="relative isolate overflow-hidden">
      <img src={image} alt="" className="absolute inset-0 -z-10 size-full object-cover" fetchPriority="high" />
      <div className="absolute inset-0 -z-10 bg-hero-overlay" />
      <div className="mx-auto max-w-7xl px-5 py-20 text-white md:py-28">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-accent">{eyebrow}</p>
        <h1 className="mt-3 max-w-3xl font-display text-4xl font-semibold md:text-6xl">{title}</h1>
        <p className="mt-4 max-w-xl text-lg text-white/85">{text}</p>
      </div>
    </section>
  );
}

export function Layout({ children }: { children: ReactNode }) {
  return <div className="min-h-screen bg-background">{children}</div>;
}
