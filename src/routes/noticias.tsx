import { createFileRoute, Link, Outlet, useMatch } from "@tanstack/react-router";
import { PageHero } from "@/components/SiteLayout";
import { NOTICIAS, traducirNoticia } from "@/data/turismo";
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
  if (hijo) return <Outlet />;
  return (
    <main>
      <PageHero eyebrow={t("noticias.chip")} title={t("noticias.titulo")} text={t("noticias.hero.texto")} image="/images/naturaleza.jpg" />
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
    </main>
  );
}
