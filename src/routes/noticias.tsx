import { createFileRoute, Link, Outlet, useMatch } from "@tanstack/react-router";
import { FondoRotativo } from "@/components/FondoRotativo";
import { PageHero } from "@/components/SiteLayout";
import { NOTICIAS, traducirNoticia } from "@/data/turismo";
import { useIdioma } from "@/hooks/idioma-context";

export const Route = createFileRoute("/noticias")({
  head: () => ({
    meta: [
      { title: "Noticias · Rutas Casa Blanca" },
      {
        name: "description",
        content: "Actualidad, panoramas y comunidad del valle de Casablanca.",
      },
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
  if (hijo) {
    return (
      <div className="relative isolate">
        <FondoRotativo />
        <Outlet />
      </div>
    );
  }
  return (
    <main className="relative isolate">
      <FondoRotativo />
      <PageHero
        eyebrow={t("noticias.chip")}
        title={t("noticias.titulo")}
        text={t("noticias.hero.texto")}
        image="/images/naturaleza.jpg"
      />
      <div className="mx-auto grid max-w-7xl gap-6 px-5 py-12 md:grid-cols-2 md:gap-8 md:py-16">
        {NOTICIAS.map((n) => {
          const noticia = traducirNoticia(n, idioma);
          return (
            <Link
              key={n.id}
              to="/noticias/$id"
              params={{ id: n.id }}
              className="editorial-card group grid overflow-hidden rounded-3xl sm:grid-cols-[2fr_3fr]"
            >
              <img
                src={noticia.imagen}
                alt=""
                loading="lazy"
                className="h-52 w-full object-cover transition-transform duration-700 group-hover:scale-[1.03] sm:h-full"
              />
              <div className="p-6 md:p-7">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
                  {noticia.categoria} · {noticia.fecha}
                </p>
                <h2 className="mt-3 font-display text-2xl font-semibold leading-tight transition-colors group-hover:text-primary md:text-3xl">
                  {noticia.titulo}
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                  {noticia.resumen}
                </p>
              </div>
            </Link>
          );
        })}
      </div>
    </main>
  );
}
