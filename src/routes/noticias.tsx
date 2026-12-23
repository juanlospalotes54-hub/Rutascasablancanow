import { createFileRoute, Link, Outlet, useMatch } from "@tanstack/react-router";
import { ExternalLink, MapPin } from "lucide-react";
import { PageHero } from "@/components/SiteLayout";
import { NOTICIAS, PUNTOS, traducirNoticia, type Punto } from "@/data/turismo";
import { useIdioma } from "@/hooks/idioma-context";

export const Route = createFileRoute("/noticias")({
  head: () => ({
    meta: [
      { title: "Noticias · Rutas Casa Blanca" },
      { name: "description", content: "Actualidad, panoramas y comunidad del valle de Casablanca." },
      { property: "og:title", content: "Noticias del valle" },
      { property: "og:description", content: "Actualidad y panoramas de Casablanca." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Noticias,
});

function Noticias() {
  const { idioma, t } = useIdioma();
  const hijo = useMatch({ from: "/noticias/$id", shouldThrow: false });
  const zonasHistoricas = PUNTOS.filter(
    (punto): punto is Punto & { wikipediaUrl: string } =>
      punto.cat === "HISTORICO" && typeof punto.wikipediaUrl === "string",
  );
  if (hijo) return <Outlet />;
  return (
    <main>
      <PageHero eyebrow={t("noticias.chip")} title={t("noticias.titulo")} text={t("noticias.hero.texto")} />
      <div className="mx-auto grid max-w-7xl gap-8 px-5 py-12 md:grid-cols-2">
        {NOTICIAS.map((n) => {
          const noticia = traducirNoticia(n, idioma);
          return (
          <Link key={n.id} to="/noticias/$id" params={{ id: n.id }} className="group grid overflow-hidden rounded-3xl bg-card shadow-soft ring-1 ring-border sm:grid-cols-[2fr_3fr]">
            <img src={n.imagen} alt="" loading="lazy" className="h-48 w-full object-cover sm:h-full" />
            <div className="p-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-primary">{noticia.categoria} · {noticia.fecha}</p>
              <h2 className="mt-2 font-display text-2xl font-semibold group-hover:text-primary">{noticia.titulo}</h2>
              <p className="mt-2 text-sm text-muted-foreground">{noticia.resumen}</p>
            </div>
          </Link>
          );
        })}
      </div>
      <section
        aria-labelledby="zonas-historicas-titulo"
        className="mx-auto max-w-7xl px-5 pb-12"
      >
        <div className="mb-6">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">
            {t("noticias.chip")}
          </p>
          <h2
            id="zonas-historicas-titulo"
            className="mt-2 font-display text-3xl font-semibold md:text-4xl"
          >
            {t("noticias.zonasHistoricas")}
          </h2>
          <p className="mt-2 max-w-2xl text-muted-foreground">
            {t("noticias.zonasHistoricasTexto")}
          </p>
        </div>
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {zonasHistoricas.map((punto) => {
            const [latitud, longitud] = punto.pos;
            const urlGps = `https://www.google.com/maps/dir/?api=1&destination=${latitud},${longitud}`;
            return (
              <article
                key={punto.nombre}
                className="rounded-3xl border border-border/70 bg-card/90 p-6 shadow-soft backdrop-blur-md"
              >
                <h3 className="font-display text-2xl font-semibold">{punto.nombre}</h3>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                  {punto.descripcion}
                </p>
                <p className="mt-4 text-xs text-muted-foreground">
                  {t("noticias.coordenadas")}: {latitud.toFixed(5)}, {longitud.toFixed(5)}
                </p>
                <div className="mt-5 flex flex-wrap gap-2">
                  <a
                    href={urlGps}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-sm transition hover:-translate-y-0.5 hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <MapPin className="size-4" />
                    {t("noticias.gpsLugar")}
                  </a>
                  <a
                    href={punto.wikipediaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-full border border-border bg-background/80 px-4 py-2 text-sm font-semibold transition hover:-translate-y-0.5 hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {t("noticias.wikipediaLugar")}
                    <ExternalLink className="size-4" />
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </main>
  );
}
