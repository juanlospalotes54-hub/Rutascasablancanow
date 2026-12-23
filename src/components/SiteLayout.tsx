import { Link, useRouterState } from "@tanstack/react-router";
import { EncuestaModal } from "@/components/EncuestaModal";
import { ClipboardList, Globe, LogOut, ShieldAlert, User } from "lucide-react";
import { IDIOMAS, useIdioma } from "@/hooks/idioma-context";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { useEffect, useState, type ReactNode } from "react";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const LINK =
  "site-nav-link whitespace-nowrap rounded-full px-3 py-2 font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-secondary-foreground";
const ACTIVO =
  "bg-primary text-primary-foreground shadow-sm hover:bg-primary hover:text-primary-foreground";
const ENCUESTA_STORAGE_KEY = "rutas_casablanca_encuesta_v1";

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
        className="flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-full border border-border bg-card/70 px-3 text-sm font-medium hover:bg-secondary"
      >
        <User className="size-4" />
        {t("nav.ingresar")}
      </Link>
    );
  async function salir() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }
  const email = session.user.email?.toLowerCase() ?? "";
  const isAdmin =
    email === "administrador@municipalidad.cl" || email.includes("admin") || esMunicipalidad;

  return (
    <div className="flex shrink-0 items-center gap-1 text-sm">
      {isAdmin && (
        <Link
          to="/admin"
          className="flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3 py-2 font-semibold text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
        >
          <ShieldAlert className="size-4" /> Administrador
        </Link>
      )}
      {session.user.app_metadata["role"] === "moderador" && (
        <Link to="/moderacion" className={LINK}>
          {t("nav.moderacion")}
        </Link>
      )}
      <button
        onClick={salir}
        className="flex items-center gap-1.5 rounded-full border border-border bg-card/70 px-3 py-2 font-medium transition-colors hover:border-primary/30 hover:bg-primary/5"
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
  const idiomaActual = IDIOMAS.find((item) => item.code === idioma);
  return (
    <Select
      value={idioma}
      onValueChange={(value) => {
        const selected = IDIOMAS.find((item) => item.code === value);
        if (selected) setIdioma(selected.code);
      }}
    >
      <SelectTrigger
        aria-label={t("nav.idioma")}
        className="h-10 w-[148px] rounded-full border-border/80 bg-card/80 px-3 shadow-sm transition hover:border-primary/35 hover:bg-card focus:ring-2 focus:ring-primary/20 [&>svg]:size-4 [&>svg]:text-muted-foreground"
      >
        <span className="relative flex min-w-0 flex-1 items-center justify-center">
          <Globe className="absolute left-0 size-4 shrink-0 text-primary" />
          <SelectValue className="max-w-full truncate whitespace-nowrap text-center">
            {idiomaActual?.label}
          </SelectValue>
        </span>
      </SelectTrigger>
      <SelectContent
        align="end"
        className="min-w-[180px] rounded-2xl border-border/80 bg-card/95 p-1.5 shadow-lift backdrop-blur-xl"
      >
        <SelectGroup>
          <SelectLabel className="px-3 py-2 text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
            {t("nav.idioma")}
          </SelectLabel>
          {IDIOMAS.map((item) => (
            <SelectItem
              key={item.code}
              value={item.code}
              className="h-10 rounded-xl pl-3 pr-9 focus:bg-primary/10 focus:text-foreground"
            >
              <span className="flex items-center gap-2.5">
                <span aria-hidden="true" className="text-base leading-none">
                  {item.flag}
                </span>
                <span>{item.label}</span>
              </span>
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}

export function SiteHeader() {
  const { t } = useIdioma();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const esInicio = pathname === "/";
  const navigate = useNavigate();
  const [isEncuestaOpen, setIsEncuestaOpen] = useState(false);
  const [encuestaResuelta, setEncuestaResuelta] = useState<boolean | null>(null);

  useEffect(() => {
    const estadoEncuesta = sessionStorage.getItem(ENCUESTA_STORAGE_KEY);
    const resuelta = estadoEncuesta === "respondida" || estadoEncuesta === "rechazada";
    setEncuestaResuelta(resuelta);
    if (resuelta) return;

    const timer = window.setTimeout(
      () => {
        setIsEncuestaOpen(true);
      },
      3 * 60 * 1000,
    );

    return () => window.clearTimeout(timer);
  }, []);

  function handleCloseEncuesta() {
    setIsEncuestaOpen(false);
  }

  function handleResolveEncuesta(estado: "respondida" | "rechazada") {
    sessionStorage.setItem(ENCUESTA_STORAGE_KEY, estado);
    setEncuestaResuelta(true);
    setIsEncuestaOpen(false);
  }

  useEffect(() => {
    if (window.location.pathname === "/" && window.location.hash === "#conversor") {
      void navigate({ to: "/conversor", replace: true });
    }
  }, [navigate]);

  return (
    <header
      className={`site-header site-header-glass z-[1000] ${
        esInicio
          ? "absolute inset-x-0 top-0 border-b border-white/15 bg-black/30 backdrop-blur-md"
          : "sticky top-0 border-b border-white/15 bg-black/65 backdrop-blur-xl"
      }`}
    >
      <div className="site-header-inner mx-auto max-w-7xl px-4 py-2.5">
        <Link to="/" className="site-brand flex min-w-0 items-center gap-2.5">
          <img
            src="/escudo-casablanca.png?v=2"
            alt=""
            className="size-14 shrink-0 object-contain"
          />
          <span className="whitespace-nowrap font-display text-lg font-semibold tracking-tight lg:text-xl">
            Rutas <span className="text-primary">Casa Blanca</span>
          </span>
        </Link>
        <nav className="site-nav" aria-label="Navegación principal">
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
            to="/noticias"
            activeOptions={{ exact: true }}
            className={
              LINK +
              (pathname === "/noticias" || pathname.startsWith("/noticias/") ? " " + ACTIVO : "")
            }
            aria-current={pathname.startsWith("/noticias") ? "page" : undefined}
          >
            {t("nav.noticias")}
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
        <div className="site-header-tools">
          <SelectorIdioma />
          <Cuenta />
          {encuestaResuelta === false && (
            <button
              type="button"
              onClick={() => setIsEncuestaOpen(true)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-accent/50 bg-accent/20 px-3 py-2 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent"
            >
              <ClipboardList className="size-4" />
              Encuesta
            </button>
          )}
        </div>
      </div>
      <EncuestaModal
        isOpen={isEncuestaOpen}
        onClose={handleCloseEncuesta}
        onComplete={() => handleResolveEncuesta("respondida")}
        onReject={() => handleResolveEncuesta("rechazada")}
      />
    </header>
  );
}

export function SiteFooter() {
  const { t } = useIdioma();
  return (
    <footer className="site-footer mt-24 text-background">
      <div className="mx-auto max-w-7xl px-5 py-12 md:py-14">
        <div className="grid gap-8 md:grid-cols-[1.4fr_0.8fr_1fr]">
          <div>
            <Link to="/" className="inline-flex items-center gap-3 text-background no-underline">
              <img src="/escudo-casablanca.png?v=2" alt="" className="size-12 object-contain" />
              <span className="font-display text-2xl font-semibold tracking-tight">
                Rutas Casa Blanca
              </span>
            </Link>
            <p className="mt-3 max-w-sm text-sm text-background/70">{t("footer.texto")}</p>
          </div>
          <nav className="flex flex-col items-start gap-2 text-sm" aria-label="Enlaces del pie">
            <Link to="/mapa" className="site-footer-link">
              {t("nav.mapa")}
            </Link>
            <Link to="/noticias" className="site-footer-link">
              {t("nav.noticias")}
            </Link>
            <Link to="/pymes" className="site-footer-link">
              {t("nav.pymes")}
            </Link>
          </nav>
          <div className="space-y-2 text-sm text-background/70">
            <p>{t("footer.aviso")}</p>
            <p>Mapas © OpenStreetMap contributors</p>
          </div>
        </div>
        <div className="mt-10 border-t border-background/15 pt-5 text-xs text-background/50">
          Rutas Casa Blanca · Casablanca, Chile
        </div>
      </div>
    </footer>
  );
}

export function PageHero({
  eyebrow,
  title,
  text,
  image,
}: {
  eyebrow: string;
  title: string;
  text: string;
  image: string;
}) {
  return (
    <section className="site-page-hero relative isolate overflow-hidden bg-foreground">
      <img
        src={image}
        alt=""
        className="absolute inset-0 -z-10 size-full object-cover"
        fetchPriority="high"
      />
      <div className="absolute inset-0 -z-10 bg-hero-overlay" />
      <div className="site-page-hero-content relative mx-auto w-full max-w-7xl px-5 text-white">
        <p className="site-page-hero-eyebrow text-xs font-semibold uppercase text-accent">
          {eyebrow}
        </p>
        <h1 className="site-page-hero-title mt-5 font-display font-semibold">{title}</h1>
        <p className="site-page-hero-text mt-4 text-white/85">{text}</p>
      </div>
    </section>
  );
}

export function Layout({ children }: { children: ReactNode }) {
  return <div className="min-h-screen bg-background">{children}</div>;
}
