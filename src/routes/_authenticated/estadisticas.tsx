import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { EncuestasPanel } from "@/components/EncuestasPanel";
import { PageHero } from "@/components/SiteLayout";
import { supabase } from "@/integrations/supabase/client";
import { resumirVisitas } from "@/lib/estadisticas";
import { useIdioma } from "@/hooks/idioma-context";

export const Route = createFileRoute("/_authenticated/estadisticas")({
  beforeLoad: async ({ context }) => {
    const { data } = await supabase.rpc("has_role", {
      _user_id: context.user.id,
      _role: "municipalidad",
    });
    if (data !== true) throw redirect({ to: "/" });
  },
  head: () => ({
    meta: [
      { title: "Estadísticas · Rutas Casa Blanca" },
      { name: "description", content: "Panel de visitas para la municipalidad." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Estadísticas" },
      { property: "og:description", content: "Panel municipal." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Estadisticas,
});

function Estadisticas() {
  const { t } = useIdioma();
  const { data, isLoading, error } = useQuery({
    queryKey: ["visitas"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("visitas")
        .select("ruta_id, fecha, visitantes, completadas, minutos_promedio")
        .order("fecha");
      if (error) throw error;
      return data;
    },
  });

  const nombresRutas: Record<string, string> = {
    "vuelta-al-valle": "Vuelta al Valle",
    "ruta-del-vino": "Ruta del Vino",
    "sendero-la-vinilla": "Sendero La Vinilla",
    "costa-quintay-tunquen": "Costa Quintay – Tunquén",
  };
  const resumen = data ? resumirVisitas(data) : null;

  return (
    <main>
      <PageHero
        eyebrow={t("stats.painel")}
        title={t("stats.titulo")}
        text={t("stats.texto")}
        image="/images/plaza-casablanca.jpg"
      />
      <div className="mx-auto max-w-7xl px-5 py-12 md:py-16">
      {isLoading && <p className="mt-8">{t("stats.cargando")}</p>}
      {error && (
        <p role="alert" className="mt-8 text-destructive">
          {t("stats.error")}
        </p>
      )}
      {resumen && (
        <section className="mt-8">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              [t("stats.visitantes"), resumen.totalVisitantes.toLocaleString("es-CL")],
              [t("stats.completados"), resumen.totalCompletadas.toLocaleString("es-CL")],
              [t("stats.tasa"), `${resumen.tasa.toFixed(0)}%`],
              [t("stats.tiempo"), `${Math.round(resumen.minutosPromedio)} min`],
            ].map(([label, valor]) => (
              <article
                key={label}
                className="editorial-card rounded-3xl p-5"
              >
                <p className="text-sm text-muted-foreground">{label}</p>
                <p className="mt-2 font-display text-3xl font-semibold">{valor}</p>
              </article>
            ))}
          </div>
          <div className="mt-5 grid gap-5 lg:grid-cols-2">
            <section className="editorial-card rounded-3xl p-5">
              <h2 className="font-display text-xl font-semibold">{t("stats.pordia")}</h2>
              <div className="mt-4 h-64">
                <ResponsiveContainer>
                  <LineChart data={resumen.porDia}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="fecha" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Line
                      dataKey="visitantes"
                      stroke="var(--primary)"
                      strokeWidth={3}
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </section>
            <section className="editorial-card rounded-3xl p-5">
              <h2 className="font-display text-xl font-semibold">{t("stats.porruta")}</h2>
              <div className="mt-4 h-64">
                <ResponsiveContainer>
                  <BarChart
                    data={resumen.porRuta.map((ruta) => ({
                      ...ruta,
                      nombre: nombresRutas[ruta.ruta_id] ?? ruta.ruta_id,
                    }))}
                  >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="nombre" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="visitantes" fill="var(--olive)" radius={[8, 8, 0, 0]} />
                    <Bar dataKey="completadas" fill="var(--accent)" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          </div>
        </section>
      )}
      <EncuestasPanel />
      <Link to="/" className="mt-8 inline-flex rounded-full border border-border bg-card px-4 py-2 text-sm font-semibold text-primary shadow-sm transition hover:border-primary/30 hover:bg-primary/5">
        {t("stats.volver")}
      </Link>
      </div>
    </main>
  );
}
