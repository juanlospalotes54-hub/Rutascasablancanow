import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { supabase } from "@/integrations/supabase/client";
import { verificarRolMunicipal } from "@/integrations/supabase/roles";
import { resumirVisitas } from "@/lib/estadisticas";
import { useIdioma } from "@/hooks/idioma-context";

export const Route = createFileRoute("/_authenticated/estadisticas")({
  beforeLoad: async ({ context }) => {
    const { data, error } = await verificarRolMunicipal(context.user.id);
    if (error) throw error;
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
      const { data, error } = await supabase.from("visitas").select("ruta_id, fecha, visitantes, completadas, minutos_promedio").order("fecha");
      if (error) throw error;
      return data;
    },
  });
  const nombre = (id: string) => ({
    "vuelta-al-valle": "Vuelta al Valle",
    "ruta-del-vino": "Ruta del Vino",
    "sendero-la-vinilla": "Sendero La Vinilla",
    "costa-quintay-tunquen": "Costa Quintay – Tunquén",
  } as Record<string, string>)[id] ?? id;
  const r = data ? resumirVisitas(data) : null;

  return (
    <main className="mx-auto max-w-7xl px-5 py-12">
      <p className="text-xs font-semibold uppercase tracking-[0.25em] text-primary">{t("stats.painel")}</p>
      <h1 className="mt-2 font-display text-4xl font-semibold">{t("stats.titulo")}</h1>
      <p className="mt-2 text-muted-foreground">{t("stats.texto")}</p>
      {isLoading && <p className="mt-8">{t("stats.cargando")}</p>}
      {error && <p className="mt-8 text-destructive">{t("stats.error")}</p>}
      {r && (
        <>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              [t("stats.visitantes"), r.totalVisitantes.toLocaleString("es-CL")],
              [t("stats.completados"), r.totalCompletadas.toLocaleString("es-CL")],
              [t("stats.tasa"), r.tasa.toFixed(0) + "%"],
              [t("stats.tiempo"), Math.round(r.minutosPromedio) + " min"],
            ].map(([t, v]) => (
              <div key={t} className="rounded-3xl bg-card p-6 shadow-soft ring-1 ring-border">
                <p className="text-sm text-muted-foreground">{t}</p>
                <p className="mt-2 font-display text-4xl font-semibold">{v}</p>
              </div>
            ))}
          </div>
          <div className="mt-8 grid gap-6 lg:grid-cols-2">
            <div className="rounded-3xl bg-card p-6 shadow-soft ring-1 ring-border">
              <h2 className="font-display text-xl font-semibold">{t("stats.pordia")}</h2>
              <div className="mt-4 h-72"><ResponsiveContainer><LineChart data={r.porDia}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="fecha" tick={{ fontSize: 11 }} /><YAxis /><Tooltip /><Line dataKey="visitantes" stroke="var(--primary)" strokeWidth={3} dot={false} /></LineChart></ResponsiveContainer></div>
            </div>
            <div className="rounded-3xl bg-card p-6 shadow-soft ring-1 ring-border">
              <h2 className="font-display text-xl font-semibold">{t("stats.porruta")}</h2>
              <div className="mt-4 h-72"><ResponsiveContainer><BarChart data={r.porRuta.map((x) => ({ ...x, nombre: nombre(x.ruta_id) }))}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="nombre" tick={{ fontSize: 11 }} /><YAxis /><Tooltip /><Bar dataKey="visitantes" fill="var(--olive)" radius={[8, 8, 0, 0]} /><Bar dataKey="completadas" fill="var(--accent)" radius={[8, 8, 0, 0]} /></BarChart></ResponsiveContainer></div>
            </div>
          </div>
        </>
      )}
      <Link to="/" className="mt-8 inline-block text-primary">{t("stats.volver")}</Link>
    </main>
  );
}
