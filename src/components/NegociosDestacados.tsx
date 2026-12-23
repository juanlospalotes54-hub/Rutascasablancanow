import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Tag } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { useIdioma } from "@/hooks/idioma-context";
import { Button } from "@/components/ui/button";
import {
  firmarImagenesNegocio,
  supabaseNegocios,
} from "@/integrations/supabase/negocios-moderacion";
import { ordenarNegociosDestacados, type ElementoDestacado } from "@/lib/negocios-destacados";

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
  const registrados: ElementoDestacado[] = (negocios.data ?? []).map((negocio, index) => {
    const imagenSubida =
      (negocio.imagenes ?? [])
        .map((ruta) => imagenes.data?.get(ruta))
        .find((url): url is string => Boolean(url)) ?? null;
    return {
      id: negocio.id,
      nombre: negocio.nombre,
      rubro: negocio.rubro,
      descripcion: negocio.descripcion || "Emprendimiento local de Casablanca.",
      promocion: negocio.promocion,
      imagen: imagenSubida,
      promedio: null,
      cantidadResenas: 0,
      registrado: true,
      orden: index,
    };
  });
  const destacados = ordenarNegociosDestacados(registrados);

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
  return (
    <section className="mx-auto max-w-7xl px-5 py-20">
      <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-end sm:justify-between sm:gap-4">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-primary">
            {t("pymes.destacados")}
          </p>
          <h2 className="mt-2 font-display text-3xl font-semibold sm:text-4xl md:text-5xl">
            {titulo}
          </h2>
        </div>
        <Button
          asChild
          size="sm"
          className="shrink-0 rounded-full px-5 shadow-md transition duration-200 hover:-translate-y-0.5 hover:shadow-lift"
        >
          <Link to="/pymes" className="group">
            {t("pymes.verMas")}
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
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
      {negocios.isLoading && (
        <p className="mt-6 text-sm text-muted-foreground">Cargando emprendimientos…</p>
      )}

      {negocios.isSuccess && destacados.length === 0 && (
        <p className="mt-6 text-sm text-muted-foreground">{t("pymes.sinDestacados")}</p>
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
                <span className="absolute left-4 top-4 rounded-full bg-slate-950/75 px-3 py-1 text-xs font-semibold text-white shadow-sm ring-1 ring-white/25 backdrop-blur-md">
                  {negocio.registrado ? negocio.rubro : `${t("pymes.demo")} · ${negocio.rubro}`}
                </span>
              </div>
              <div className="p-6">
                <h3 className="font-display text-2xl font-semibold group-hover:text-primary">
                  {negocio.nombre}
                </h3>
                <p className="mt-2 line-clamp-3 text-sm text-foreground/80">
                  {negocio.descripcion}
                </p>
                {negocio.promocion && (
                  <p className="mt-4 flex items-start gap-2 rounded-2xl bg-accent/25 p-3 text-sm font-medium text-foreground ring-1 ring-border/50">
                    <Tag className="mt-0.5 size-4 shrink-0 text-primary" />
                    {negocio.promocion}
                  </p>
                )}
                <span className="mt-5 inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-sm transition duration-200 group-hover:-translate-y-0.5 group-hover:shadow-md">
                  {t("pymes.verMas")}
                  <ArrowRight className="size-4 transition group-hover:translate-x-1" />
                </span>
              </div>
            </>
          );
          return (
            <Link
              key={negocio.id}
              to="/pymes"
              className="group overflow-hidden rounded-3xl bg-card/80 text-card-foreground shadow-soft ring-1 ring-border/70 backdrop-blur-xl transition duration-300 hover:-translate-y-1 hover:shadow-lift hover:ring-primary/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
            >
              {contenido}
            </Link>
          );
        })}
      </div>
    </section>
  );
}
