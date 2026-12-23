import { createFileRoute, redirect } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PageHero } from "@/components/SiteLayout";
import { useIdioma } from "@/hooks/idioma-context";
import { firmarImagenesNegocio, supabaseNegocios, type EstadoNegocio } from "@/integrations/supabase/negocios-moderacion";

export const Route = createFileRoute("/_authenticated/moderacion")({
  beforeLoad: ({ context }) => {
    if (context.user.app_metadata["role"] !== "moderador") throw redirect({ to: "/" });
  },
  head: () => ({
    meta: [
      { title: "Revisión de emprendimientos · Rutas Casa Blanca" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Moderacion,
});

function Moderacion() {
  const { t } = useIdioma();
  const qc = useQueryClient();
  const solicitudes = useQuery({
    queryKey: ["negocios-moderacion"],
    queryFn: async () => {
      const { data, error } = await supabaseNegocios
        .from("negocios")
        .select("*")
        .eq("estado", "pendiente")
        .order("created_at", { ascending: true });
      if (error) throw new Error(`[${error.code}] ${error.message}`);
      const negocios = data.map((negocio) => ({ ...negocio, imagenes: negocio.imagenes ?? [] }));
      const urlPorRuta = await firmarImagenesNegocio(negocios.flatMap((negocio) => negocio.imagenes));
      return negocios.map((negocio) => ({
        ...negocio,
        imagenesUrls: negocio.imagenes.flatMap((ruta) => {
          const url = urlPorRuta.get(ruta);
          return url ? [url] : [];
        }),
      }));
    },
  });
  const revisar = useMutation({
    mutationFn: async ({ id, estado }: { id: string; estado: Extract<EstadoNegocio, "aprobada" | "rechazada"> }) => {
      const { data, error } = await supabaseNegocios
        .from("negocios")
        .update({ estado })
        .eq("id", id)
        .eq("estado", "pendiente")
        .select("id")
        .maybeSingle();
      if (error) throw new Error(`[${error.code}] ${error.message}`);
      if (!data) {
        throw new Error("No se actualizó la solicitud. Verifica los permisos UPDATE de municipalidad en RLS.");
      }
    },
    onSuccess: (_, { estado }) => {
      toast.success(t(estado === "aprobada" ? "moderacion.aprobada" : "moderacion.rechazada"));
      qc.invalidateQueries({ queryKey: ["negocios-moderacion"] });
      qc.invalidateQueries({ queryKey: ["negocios"] });
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : t("moderacion.error")),
  });

  return (
    <main>
      <PageHero
        eyebrow={t("moderacion.eyebrow")}
        title={t("moderacion.titulo")}
        text={t("moderacion.texto")}
        image="/images/bodegas-casablanca.jpg"
      />
      <div className="mx-auto max-w-7xl px-5 py-12 md:py-16">
      {solicitudes.isLoading && <p className="mt-8 text-muted-foreground">{t("moderacion.cargando")}</p>}
      {solicitudes.error && <p role="alert" className="mt-8 text-destructive">{t("moderacion.error")}</p>}
      {solicitudes.data?.length === 0 && <p className="mt-8 text-muted-foreground">{t("moderacion.vacias")}</p>}
      <div className="mt-8 grid gap-5 md:grid-cols-2">
        {solicitudes.data?.map((negocio) => (
          <article key={negocio.id} className="editorial-card rounded-3xl p-6 md:p-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-secondary-foreground">{negocio.rubro}</span>
              <span className="text-xs text-muted-foreground">{new Date(negocio.created_at).toLocaleDateString()}</span>
            </div>
            <h2 className="mt-3 font-display text-2xl font-semibold">{negocio.nombre}</h2>
            {negocio.imagenesUrls.length > 0 && (
              <div className="mt-4 grid grid-cols-2 gap-2">
                {negocio.imagenesUrls.map((url, index) => (
                  <img key={url} src={url} alt={`${negocio.nombre} · ${t("pymes.imagen")} ${index + 1}`} className="h-36 w-full rounded-2xl object-cover" loading="lazy" />
                ))}
              </div>
            )}
            {negocio.descripcion && <p className="mt-2 text-sm text-muted-foreground">{negocio.descripcion}</p>}
            <div className="mt-4 space-y-1 text-sm">
              {negocio.horario && <p><strong>{t("pymes.horario")}:</strong> {negocio.horario}</p>}
              {negocio.promocion && <p><strong>{t("pymes.promocion")}:</strong> {negocio.promocion}</p>}
              {negocio.telefono && <p><strong>{t("pymes.telefono")}:</strong> {negocio.telefono}</p>}
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button
                type="button"
                className="rounded-full"
                disabled={revisar.isPending}
                onClick={() => revisar.mutate({ id: negocio.id, estado: "aprobada" })}
              >
                <Check /> {t("moderacion.aprobar")}
              </Button>
              <Button
                type="button"
                variant="outline"
                className="rounded-full"
                disabled={revisar.isPending}
                onClick={() => revisar.mutate({ id: negocio.id, estado: "rechazada" })}
              >
                <X /> {t("moderacion.rechazar")}
              </Button>
            </div>
          </article>
        ))}
      </div>
      </div>
    </main>
  );
}
