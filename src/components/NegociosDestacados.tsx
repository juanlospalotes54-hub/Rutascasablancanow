import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Star } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { useIdioma } from "@/hooks/idioma-context";
import { Button } from "@/components/ui/button";
import { NEGOCIOS_DEMO, traducirNegocioDemo } from "@/data/turismo";
import { supabase } from "@/integrations/supabase/client";
import {
  firmarImagenesNegocio,
  supabaseNegocios,
} from "@/integrations/supabase/negocios-moderacion";
import { ordenarNegociosDestacados, type ElementoDestacado } from "@/lib/negocios-destacados";

type CalificacionNegocio = {
  promedio: number;
  cantidad: number;
};

function campo(row: Record<string, unknown>, nombres: string[]) {
  const normalizar = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, "");
  const clave = Object.keys(row).find((key) =>
    nombres.some((nombre) => normalizar(nombre) === normalizar(key)),
  );
  return clave ? row[clave] : undefined;
}

function normalizarCalificaciones(rows: unknown[]): Map<string, CalificacionNegocio> {
  const ratings = new Map<string, CalificacionNegocio>();
  const idColumns = [
    "negocio_id",
    "id_negocio",
    "business_id",
    "id_business",
    "establecimiento_id",
    "id_establecimiento",
  ];
  const averageColumns = [
    "promedio",
    "promedio_resenas",
    "promedio_calificacion",
    "calificacion_promedio",
    "promedio_estrellas",
    "average_rating",
    "avg_rating",
  ];
  const countColumns = ["cantidad_resenas", "total_resenas", "numero_resenas", "review_count"];

  for (const value of rows) {
    if (typeof value !== "object" || value === null) {
      throw new Error("La vista promedio_resenas devolvió una fila no válida.");
    }
    const row = value as Record<string, unknown>;
    const id = campo(row, idColumns);
    const promedioRaw = campo(row, averageColumns);
    const cantidadRaw = campo(row, countColumns);
    const promedio =
      typeof promedioRaw === "number" || typeof promedioRaw === "string"
        ? Number(promedioRaw)
        : Number.NaN;
    const cantidad =
      typeof cantidadRaw === "number" || typeof cantidadRaw === "string" ? Number(cantidadRaw) : 0;
    if (typeof id !== "string" || !Number.isFinite(promedio)) {
      throw new Error(
        "La vista promedio_resenas debe incluir negocio_id y una columna promedio de calificación.",
      );
    }
    ratings.set(id, {
      promedio: Math.max(0, Math.min(5, promedio)),
      cantidad: Number.isFinite(cantidad) ? Math.max(0, cantidad) : 0,
    });
  }
  return ratings;
}

export function NegociosDestacados() {
  const { idioma, t } = useIdioma();
  const negocios = useQuery({
    queryKey: ["negocios-destacados"],
    queryFn: async () => {
      const { data, error } = await supabaseNegocios
        .from("negocios")
        .select("*")
        .eq("estado", "aprobada")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });
  const rutasImagenes = [
    ...new Set((negocios.data ?? []).flatMap((negocio) => negocio.imagenes ?? [])),
  ];
  const imagenes = useQuery({
    queryKey: ["negocios-destacados-imagenes", rutasImagenes],
    queryFn: () => firmarImagenesNegocio(rutasImagenes),
    enabled: negocios.isSuccess && rutasImagenes.length > 0,
    staleTime: 50 * 60 * 1000,
  });
  const calificaciones = useQuery({
    queryKey: ["calificaciones-negocios-destacados"],
    queryFn: async () => {
      const { data, error } = await supabase.from("promedio_resenas" as never).select("*");
      if (error) throw error;
      return normalizarCalificaciones((data as unknown as unknown[] | null) ?? []);
    },
    staleTime: 60_000,
  });

  const ratingPorId = calificaciones.data ?? new Map<string, CalificacionNegocio>();
  const registrados: ElementoDestacado[] = (negocios.data ?? []).map((negocio, index) => {
    const rating = ratingPorId.get(negocio.id);
    const imagenSubida =
      (negocio.imagenes ?? [])
        .map((ruta) => imagenes.data?.get(ruta))
        .find((url): url is string => Boolean(url)) ?? null;
    return {
      id: negocio.id,
      nombre: negocio.nombre,
      rubro: negocio.rubro,
      descripcion: negocio.descripcion || "Emprendimiento local de Casablanca.",
      imagen: imagenSubida,
      promedio: rating?.promedio ?? null,
      cantidadResenas: rating?.cantidad ?? 0,
      registrado: true,
      orden: index,
    };
  });
  const ejemplos: ElementoDestacado[] = NEGOCIOS_DEMO.map((original, index) => {
    const demo = traducirNegocioDemo(original, idioma);
    return {
      id: demo.id,
      nombre: demo.nombre,
      rubro: demo.rubro,
      descripcion: demo.descripcion,
      imagen: demo.imagen,
      promedio: null,
      cantidadResenas: 0,
      registrado: false,
      orden: index,
    };
  });
  const destacados = ordenarNegociosDestacados([...registrados, ...ejemplos]);

  const titulo =
    idioma === "en"
      ? "Casablanca businesses"
      : idioma === "fr"
        ? "Commerces de Casablanca"
        : idioma === "pt"
          ? "Negócios de Casablanca"
          : idioma === "zh"
            ? "卡萨布兰卡商家"
            : "Negocios de Casablanca";
  const etiquetaDestacados =
    idioma === "en"
      ? "Top rated"
      : idioma === "fr"
        ? "Les mieux notés"
        : idioma === "pt"
          ? "Mais bem avaliados"
          : "Mejor calificados";
  const verDetalle =
    idioma === "en"
      ? "View businesses"
      : idioma === "fr"
        ? "Voir les commerces"
        : idioma === "pt"
          ? "Ver negócios"
          : idioma === "zh"
            ? "查看商家"
            : "Ver emprendimiento";

  return (
    <section className="mx-auto max-w-7xl px-5 py-20">
      <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-end sm:justify-between sm:gap-4">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-primary">
            {etiquetaDestacados}
          </p>
          <h2 className="mt-2 font-display text-3xl font-semibold sm:text-4xl md:text-5xl">
            {titulo}
          </h2>
        </div>
        <Button asChild variant="outline" size="sm" className="shrink-0">
          <Link to="/pymes">
            {t("ver.todas")}
            <ArrowRight />
          </Link>
        </Button>
      </div>

      {negocios.isError && (
        <p role="alert" className="mt-6 text-sm text-destructive">
          No se pudieron cargar los negocios publicados.
        </p>
      )}
      {imagenes.isError && (
        <p role="alert" className="mt-3 text-sm text-destructive">
          No se pudieron cargar las fotos subidas. Revisa el permiso de lectura del bucket
          negocios-imagenes.
        </p>
      )}
      {calificaciones.isError && (
        <p role="status" className="mt-3 text-sm text-muted-foreground">
          No se pudieron consultar las calificaciones; se muestran primero los negocios registrados.
        </p>
      )}
      {negocios.isLoading && (
        <p className="mt-6 text-sm text-muted-foreground">Cargando emprendimientos…</p>
      )}

      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {destacados.map((negocio) => {
          const contenido = (
            <>
              <div className="relative aspect-[4/3] overflow-hidden">
                {negocio.imagen ? (
                  <img
                    src={negocio.imagen}
                    alt={negocio.nombre}
                    loading="lazy"
                    className="size-full object-cover transition duration-700 group-hover:scale-105"
                  />
                ) : (
                  <div aria-hidden="true" className="size-full bg-muted" />
                )}
                <span className="absolute left-4 top-4 rounded-full bg-background/95 px-3 py-1 text-xs font-semibold text-primary">
                  {negocio.registrado ? negocio.rubro : `${t("pymes.demo")} · ${negocio.rubro}`}
                </span>
                {negocio.promedio !== null && (
                  <span
                    role="img"
                    aria-label={`${negocio.promedio.toFixed(1)} de 5 estrellas, ${negocio.cantidadResenas} reseñas`}
                    className="absolute right-4 top-4 inline-flex items-center gap-1 rounded-full bg-background/95 px-3 py-1 text-sm font-bold text-amber-600"
                  >
                    <span className="inline-flex" aria-hidden="true">
                      {Array.from({ length: 5 }, (_, index) => (
                        <Star
                          key={index}
                          className={`size-3 ${index < Math.round(negocio.promedio ?? 0) ? "fill-current" : ""}`}
                        />
                      ))}
                    </span>
                    {negocio.promedio.toFixed(1)}
                    {negocio.cantidadResenas > 0 && (
                      <span className="font-normal text-muted-foreground">
                        ({negocio.cantidadResenas})
                      </span>
                    )}
                  </span>
                )}
              </div>
              <div className="p-6">
                <h3 className="font-display text-2xl font-semibold group-hover:text-primary">
                  {negocio.nombre}
                </h3>
                <p className="mt-2 line-clamp-3 text-sm text-muted-foreground">
                  {negocio.descripcion}
                </p>
                <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-primary">
                  {verDetalle}
                  <ArrowRight className="size-4 transition group-hover:translate-x-1" />
                </span>
              </div>
            </>
          );
          return negocio.registrado ? (
            <Link
              key={`real-${negocio.id}`}
              to="/pymes"
              className="editorial-card group overflow-hidden rounded-3xl"
            >
              {contenido}
            </Link>
          ) : (
            <Link
              key={`demo-${negocio.id}`}
              to="/negocios/$id"
              params={{ id: negocio.id }}
              className="editorial-card group overflow-hidden rounded-3xl"
            >
              {contenido}
            </Link>
          );
        })}
      </div>
    </section>
  );
}
