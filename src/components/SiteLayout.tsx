import { Link, useRouterState } from "@tanstack/react-router";
import { Globe, LogOut, User } from "lucide-react";
import { IDIOMAS, useIdioma, type Idioma } from "@/hooks/idioma-context";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { esAdministradorMunicipal, useAuth } from "@/hooks/use-auth";
import { useEffect, useState, type ReactNode } from "react";
import { EncuestaModal } from "@/components/EncuestaModal";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const LINK =
  "whitespace-nowrap rounded-full px-1.5 py-1.5 text-xs font-medium text-white/85 transition hover:bg-white/15 hover:text-white";
const ACTIVO = "bg-primary text-primary-foreground shadow-sm";
const ENCUESTA_RETRASO_MS = 3 * 60 * 1000;

function Cuenta() {
  const { session, esMunicipalidad, cargando } = useAuth();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { t } = useIdioma();
  if (cargando) return null;
  if (!session)
    return (
      <Link
        to="/auth"
        className="flex shrink-0 items-center gap-1.5 rounded-full border border-white/30 bg-white/10 px-4 py-2 text-sm font-semibold text-white shadow-sm backdrop-blur transition hover:bg-white/20"
      >
        <User className="size-4" />
        {t("nav.ingresar")}
      </Link>
    );
  const puedeAdministrar = esMunicipalidad || esAdministradorMunicipal(session.user);
  async function salir() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }
  return (
    <div className="flex shrink-0 items-center gap-1 text-sm">
      {puedeAdministrar && (
        <Link
          to="/admin"
          className="flex shrink-0 items-center gap-1.5 rounded-full border border-amber-200/35 bg-gradient-to-r from-[#54152a] to-[#79263b] px-3 py-2 text-xs font-semibold text-white shadow-md shadow-black/15 transition hover:-translate-y-0.5 hover:border-amber-100/60 hover:from-[#642039] hover:to-[#8d3045] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200/70"
        >
          <span aria-hidden="true">🛡️</span>
          {t("nav.admin")}
        </Link>
      )}
      {session.user.app_metadata["role"] === "moderador" && (
        <Link to="/moderacion" className={LINK}>
          {t("nav.moderacion")}
        </Link>
      )}
      <button
        onClick={salir}
        className="flex items-center gap-1.5 rounded-full border border-white/30 bg-white/10 px-4 py-2 font-semibold text-white shadow-sm backdrop-blur transition hover:bg-white/20"
        title={session.user.email}
      >
        <LogOut className="size-4" />
        {t("nav.salir")}
      </button>
    </div>
  );
}

function SelectorIdioma() {
  const { idioma, setIdioma, t } = useIdioma();
  return (
    <Select value={idioma} onValueChange={(value) => setIdioma(value as Idioma)}>
      <SelectTrigger
        aria-label={t("nav.idioma")}
        className="h-9 w-[150px] shrink-0 rounded-full border-white/25 bg-white/10 px-3 text-xs font-semibold text-white shadow-sm backdrop-blur-md transition hover:bg-white/20"
      >
        <Globe className="size-4 shrink-0 text-primary" />
        <SelectValue />
      </SelectTrigger>
      <SelectContent
        align="end"
        className="min-w-[150px] rounded-xl border-white/20 bg-slate-950/80 p-1 text-white shadow-2xl backdrop-blur-xl"
      >
        {IDIOMAS.map((idiomaDisponible) => (
          <SelectItem
            key={idiomaDisponible.code}
            value={idiomaDisponible.code}
            className="rounded-lg py-1.5 pr-7 text-xs text-white/90 focus:bg-white/15 focus:text-white data-[state=checked]:bg-white/10"
          >
            <span className="mr-2">{idiomaDisponible.flag}</span>
            {idiomaDisponible.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function SiteHeader() {
  const { t } = useIdioma();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const { session, cargando } = useAuth();
  const [encuestaAbierta, setEncuestaAbierta] = useState(false);

  useEffect(() => {
    setEncuestaAbierta(false);
    if (cargando) return;

    const claveEncuesta = `encuesta-resuelta:${session?.user.id ?? "visitante"}`;
    try {
      if (window.localStorage.getItem(claveEncuesta) === "true") return;
    } catch (error) {
      console.error("No se pudo consultar el estado de la encuesta", error);
    }

    const temporizador = window.setTimeout(() => setEncuestaAbierta(true), ENCUESTA_RETRASO_MS);
    return () => window.clearTimeout(temporizador);
  }, [cargando, session?.user.id]);

  function finalizarEncuesta() {
    const claveEncuesta = `encuesta-resuelta:${session?.user.id ?? "visitante"}`;
    try {
      window.localStorage.setItem(claveEncuesta, "true");
    } catch (error) {
      console.error("No se pudo guardar el estado de la encuesta", error);
    }
    setEncuestaAbierta(false);
  }

  return (
    <header className="sticky top-0 z-[1000] border-b border-white/15 bg-slate-950/45 text-white shadow-sm backdrop-blur-lg">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 py-2 xl:flex-nowrap">
        <Link
          to="/"
          className="flex min-w-0 shrink-0 items-center gap-2 rounded-2xl px-1 py-1.5 transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
        >
          <span className="flex h-11 w-9 shrink-0 items-center justify-center sm:h-14 sm:w-12 md:h-16 md:w-14">
            <img src="/escudo-rutas-hd.png" alt="" className="h-full w-full object-contain drop-shadow-md" />
          </span>
          <span className="whitespace-nowrap font-display text-base font-semibold tracking-tight text-white drop-shadow-sm sm:text-2xl md:text-3xl">
            Rutas <span className="text-[#c55260] drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]">Casa Blanca</span>
          </span>
        </Link>
        <div className="flex w-full min-w-0 flex-wrap items-center justify-end gap-1 xl:w-auto xl:flex-1 xl:flex-nowrap">
          <SelectorIdioma />
          <nav className="flex min-w-0 flex-wrap items-center gap-0 text-xs xl:flex-nowrap">
            <Link
              to="/"
              activeOptions={{ exact: true }}
              className={LINK + (pathname === "/" ? " " + ACTIVO : "")}
              aria-current={pathname === "/" ? "page" : undefined}
            >
              {t("nav.inicio")}
            </Link>
            <Link
              to="/mapa"
              activeOptions={{ exact: true }}
              className={LINK + (pathname === "/mapa" ? " " + ACTIVO : "")}
              aria-current={pathname === "/mapa" ? "page" : undefined}
            >
              {t("nav.mapa")}
            </Link>
            <Link
              to="/traducir"
              activeOptions={{ exact: true }}
              className={LINK + (pathname === "/traducir" ? " " + ACTIVO : "")}
              aria-current={pathname === "/traducir" ? "page" : undefined}
            >
              {t("nav.traducir")}
            </Link>
            <Link
              to="/conversor"
              activeOptions={{ exact: true }}
              className={LINK + (pathname === "/conversor" ? " " + ACTIVO : "")}
              aria-current={pathname === "/conversor" ? "page" : undefined}
            >
              {t("nav.conversor")}
            </Link>
            <Link
              to="/pymes"
              activeOptions={{ exact: true }}
              className={LINK + (pathname === "/pymes" ? " " + ACTIVO : "")}
              aria-current={pathname === "/pymes" ? "page" : undefined}
            >
              {t("nav.emprende")}
            </Link>
          </nav>
          <Cuenta />
        </div>
      </div>
      <EncuestaModal
        isOpen={encuestaAbierta}
        onComplete={finalizarEncuesta}
        onReject={finalizarEncuesta}
      />
    </header>
  );
}

export function SiteFooter() {
  const { t } = useIdioma();
  return (
    <footer className="mt-24 border-t border-border/45 bg-background/20 text-foreground backdrop-blur-lg">
      <div className="mx-auto grid max-w-7xl gap-6 px-5 py-12 md:grid-cols-3">
        <div>
          <p className="font-display text-2xl">Rutas Casa Blanca</p>
          <p className="mt-2 text-sm opacity-70">{t("footer.texto")}</p>
        </div>
        <p className="text-sm opacity-70">{t("footer.aviso")}</p>
        <p className="text-sm opacity-70">Mapas © OpenStreetMap contributors</p>
      </div>
    </footer>
  );
}

export function PageHero({
  eyebrow,
  title,
  text,
}: {
  eyebrow: string;
  title: string;
  text: string;
}) {
  return (
    <section className="relative isolate overflow-hidden">
      <div className="absolute inset-0 -z-10 bg-hero-overlay" />
      <div className="mx-auto max-w-7xl px-5 py-14 text-white sm:py-20 md:py-28">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-accent">{eyebrow}</p>
      <h1 className="mt-3 max-w-3xl font-display text-3xl font-semibold sm:text-4xl md:text-6xl">{title}</h1>
      <p className="mt-4 max-w-xl text-base text-white/85 sm:text-lg">{text}</p>
      </div>
    </section>
  );
}

export function Layout({ children }: { children: ReactNode }) {
  return <div className="min-h-screen bg-background">{children}</div>;
}
