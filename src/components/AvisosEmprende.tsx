import { useQuery } from "@tanstack/react-query";
import { CalendarDays, Megaphone } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { useAuth, esAdministradorMunicipal } from "@/hooks/use-auth";
import { useIdioma, type Clave } from "@/hooks/idioma-context";
import { supabasePublicaciones, type TipoPublicacion } from "@/integrations/supabase/publicaciones";

const ETIQUETAS_TIPO: Record<TipoPublicacion, Clave> = {
  general: "pymes.aviso.general",
  promocion: "pymes.aviso.promocion",
  evento: "pymes.aviso.evento",
  novedad: "pymes.aviso.novedad",
};

const LOCALES: Record<string, string> = {
  es: "es-CL",
  en: "en-US",
  fr: "fr-FR",
  pt: "pt-BR",
  zh: "zh-CN",
};

function formatearFecha(fecha: string, locale: string) {
  const fechaLocal = fecha.length === 10 ? `${fecha}T12:00:00` : fecha;
  const fechaParseada = new Date(fechaLocal);
  if (Number.isNaN(fechaParseada.getTime())) return fecha;
  return new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(fechaParseada);
}

export function AvisosEmprende() {
  const { idioma, t } = useIdioma();
  const { session, cargando: authCargando, esMunicipalidad } = useAuth();
  const rol = session?.user.app_metadata["role"];
  const puedeConsultar =
    !!session &&
    (esMunicipalidad ||
      esAdministradorMunicipal(session.user) ||
      rol === "prestador" ||
      rol === "moderador");
  const avisos = useQuery({
    queryKey: ["avisos-emprende"],
    enabled: puedeConsultar,
    queryFn: async () => {
      const { data, error } = await supabasePublicaciones
        .from("publicaciones")
        .select("id_publicacion,titulo,contenido,tipo_publicacion,fecha")
        .eq("estado", "aprobada")
        .order("fecha", { ascending: false })
        .limit(12);
      if (error) {
        console.error("No se pudieron cargar las publicaciones aprobadas", {
          code: error.code,
          message: error.message,
          details: error.details,
        });
        throw error;
      }
      return data;
    },
  });
  const locale = LOCALES[idioma] ?? "es-CL";

  return (
    <section
      aria-labelledby="avisos-emprende-titulo"
      className="mb-12 rounded-3xl border border-border/70 bg-card/75 p-5 shadow-soft backdrop-blur-md sm:p-7"
    >
      <div className="mb-5 flex items-center gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary">
          <Megaphone className="size-5" />
        </span>
        <div>
          <h2
            id="avisos-emprende-titulo"
            className="font-display text-2xl font-semibold sm:text-3xl"
          >
            {t("pymes.avisos")}
          </h2>
        </div>
      </div>

      {authCargando && <p className="text-sm text-muted-foreground">{t("pymes.avisosCargando")}</p>}
      {!authCargando && !puedeConsultar && (
        <div className="rounded-2xl border border-border bg-card/80 p-5 text-sm text-muted-foreground backdrop-blur">
          <p role="status">{t("pymes.avisosAcceso")}</p>
          <Link to="/auth" className="mt-2 inline-flex font-semibold text-primary hover:underline">
            {t("pymes.ingresar")}
          </Link>
        </div>
      )}
      {puedeConsultar && avisos.isLoading && (
        <p className="text-sm text-muted-foreground">{t("pymes.avisosCargando")}</p>
      )}
      {puedeConsultar && avisos.isError && (
        <p role="alert" className="rounded-2xl border border-destructive/30 bg-card/80 p-5 text-sm text-destructive backdrop-blur">
          {t("pymes.avisosError")}{" "}
          {avisos.error instanceof Error ? avisos.error.message : ""}
        </p>
      )}
      {puedeConsultar && avisos.isSuccess && avisos.data.length === 0 && (
        <p role="status" className="rounded-2xl border border-border bg-card/80 p-5 text-sm text-muted-foreground backdrop-blur">
          {t("pymes.avisosVacios")}
        </p>
      )}
      {puedeConsultar && avisos.isSuccess && avisos.data.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2">
          {avisos.data.map((aviso) => (
            <article
              key={aviso.id_publicacion}
              className="rounded-3xl border border-border/70 bg-card/85 p-5 shadow-soft backdrop-blur-md"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                  {t(ETIQUETAS_TIPO[aviso.tipo_publicacion])}
                </span>
                <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                  <CalendarDays className="size-3.5" />
                  {formatearFecha(aviso.fecha, locale)}
                </span>
              </div>
              <h3 className="mt-4 font-display text-xl font-semibold">{aviso.titulo}</h3>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                {aviso.contenido}
              </p>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
