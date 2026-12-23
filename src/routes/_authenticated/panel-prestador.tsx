import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, CheckCircle, Clock3, Store, XCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import {
  firmarImagenesNegocioParcial,
  supabaseNegocios,
} from "@/integrations/supabase/negocios-moderacion";
import { obtenerRolUsuario } from "@/hooks/use-auth";

export const Route = createFileRoute("/_authenticated/panel-prestador")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
    if ((await obtenerRolUsuario(data.user)) !== "prestador") {
      throw redirect({ to: "/pymes" });
    }
    return { user: data.user };
  },
  component: PanelPrestador,
});

function PanelPrestador() {
  const negocios = useQuery({
    queryKey: ["panel-prestador-negocios"],
    queryFn: async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) throw new Error("Sesión no disponible");
      const { data, error } = await supabaseNegocios
        .from("negocios")
        .select("*")
        .eq("user_id", auth.user.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });
  const rutasImagenes = [
    ...new Set((negocios.data ?? []).flatMap((negocio) => negocio.imagenes ?? [])),
  ];
  const imagenes = useQuery({
    queryKey: ["panel-prestador-imagenes", rutasImagenes],
    queryFn: () => firmarImagenesNegocioParcial(rutasImagenes),
    enabled: negocios.isSuccess && rutasImagenes.length > 0,
    staleTime: 50 * 60 * 1000,
  });

  const estadoIcono = (estado: string) => {
    if (estado === "aprobada") return <CheckCircle className="size-4" />;
    if (estado === "rechazada") return <XCircle className="size-4" />;
    return <Clock3 className="size-4" />;
  };

  return (
    <main className="min-h-[70vh]">
      <section className="relative isolate overflow-hidden bg-foreground">
        <img
          src="/images/bodegas-casablanca.jpg"
          alt=""
          className="absolute inset-0 -z-10 size-full object-cover"
        />
        <div className="absolute inset-0 -z-10 bg-hero-overlay" />
        <div className="mx-auto max-w-5xl px-5 py-8 text-white md:py-12">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              to="/pymes"
              className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-4 py-2 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20"
            >
              <ArrowLeft className="size-4" /> Volver a PYMEs
            </Link>
            <Link
              to="/pymes"
              className="inline-flex items-center rounded-full bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground shadow-soft transition hover:-translate-y-0.5"
            >
              <Store className="mr-2 size-4" /> Subir un negocio
            </Link>
          </div>
          <div className="mt-10 flex items-center gap-4 md:mt-14">
            <div className="flex size-14 items-center justify-center rounded-2xl border border-white/25 bg-white/10 text-accent backdrop-blur">
              <Store className="size-5" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-accent">
                Prestador
              </p>
              <h1 className="mt-1 font-display text-3xl font-semibold md:text-4xl">
                Mis emprendimientos
              </h1>
            </div>
          </div>
        </div>
      </section>
      <div className="mx-auto max-w-5xl px-5 py-10 md:py-14">
        {negocios.isLoading && (
          <p className="mt-8 text-muted-foreground">Cargando publicaciones...</p>
        )}
        {negocios.error && (
          <p role="alert" className="mt-8 text-destructive">
            No se pudieron cargar tus publicaciones.
          </p>
        )}
        {imagenes.error && (
          <p role="alert" className="mt-4 text-destructive">
            No se pudieron cargar las imágenes de tus PYMEs:{" "}
            {imagenes.error instanceof Error ? imagenes.error.message : "Inténtalo nuevamente."}
          </p>
        )}
        {(imagenes.data?.rutasNoAutorizadas.length ?? 0) > 0 && (
          <p role="alert" className="mt-4 text-destructive">
            No se pudieron leer todas las fotos. Revisa los permisos de lectura de Storage para las
            fotos de tus propios negocios.
          </p>
        )}
        {negocios.data?.length === 0 && (
          <p className="mt-8 rounded-2xl border border-border p-6 text-muted-foreground">
            Aún no tienes emprendimientos publicados.
          </p>
        )}
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {negocios.data?.map((negocio) => (
            <article key={negocio.id} className="editorial-card rounded-3xl p-6">
              {negocio.imagenes && negocio.imagenes.length > 0 && (
                <div className="mb-4 grid grid-cols-2 gap-2">
                  {negocio.imagenes
                    .map((ruta) => ({ ruta, url: imagenes.data?.urls.get(ruta) }))
                    .map(({ ruta, url }, index) =>
                      url ? (
                        <img
                          key={ruta}
                          src={url}
                          alt={`${negocio.nombre} · Imagen ${index + 1}`}
                          className="h-36 w-full rounded-2xl object-cover"
                          loading="lazy"
                        />
                      ) : (
                        <div
                          key={ruta}
                          role="img"
                          aria-label={`${negocio.nombre} · Imagen ${index + 1}`}
                          className="flex h-36 items-center justify-center rounded-2xl bg-muted px-3 text-center text-sm text-muted-foreground"
                        >
                          Imagen no disponible
                        </div>
                      ),
                    )}
                </div>
              )}
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs text-muted-foreground">{negocio.rubro}</p>
                  <h2 className="mt-1 font-display text-xl font-semibold">{negocio.nombre}</h2>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1 text-xs font-semibold">
                  {estadoIcono(negocio.estado)}
                  {negocio.estado}
                </span>
              </div>
              {negocio.descripcion && (
                <p className="mt-3 text-sm text-muted-foreground">{negocio.descripcion}</p>
              )}
            </article>
          ))}
        </div>
      </div>
    </main>
  );
}
