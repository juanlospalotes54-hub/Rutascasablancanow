import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { NOTICIAS, traducirNoticia } from "@/data/turismo";
import { useIdioma } from "@/hooks/idioma-context";

export const Route = createFileRoute("/noticias/$id")({
  loader: ({ params }) => {
    const noticia = NOTICIAS.find((n) => n.id === params.id);
    if (!noticia) throw notFound();
    return { noticia };
  },
  head: ({ loaderData }) => ({
    meta: loaderData
      ? [
          { title: `${loaderData.noticia.titulo} · Rutas Casa Blanca` },
          { name: "description", content: loaderData.noticia.resumen },
          { property: "og:title", content: loaderData.noticia.titulo },
          { property: "og:description", content: loaderData.noticia.resumen },
          { property: "og:type", content: "article" },
          { name: "twitter:card", content: "summary_large_image" },
        ]
      : [{ title: "Noticia no encontrada" }, { name: "robots", content: "noindex" }],
  }),
  notFoundComponent: () => <div className="p-20 text-center">Noticia no encontrada.</div>,
  errorComponent: () => <div className="p-20 text-center">No se pudo cargar la noticia.</div>,
  component: Detalle,
});

function Detalle() {
  const { noticia: original } = Route.useLoaderData();
  const { idioma, t } = useIdioma();
  const noticia = traducirNoticia(original, idioma);
  return (
    <main className="relative isolate">
      <section className="relative isolate flex min-h-[26rem] items-end overflow-hidden bg-foreground md:min-h-[34rem]">
        <img
          src={noticia.imagen}
          alt=""
          fetchPriority="high"
          className="absolute inset-0 -z-10 size-full object-cover"
        />
        <div className="absolute inset-0 -z-10 bg-hero-overlay" />
        <div className="mx-auto w-full max-w-5xl px-5 pb-12 text-white md:pb-16">
          <Link
            to="/noticias"
            className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-4 py-2 text-sm text-white/90 backdrop-blur transition hover:bg-white/20 hover:text-white"
          >
            <ArrowLeft className="size-4" /> {t("noticias.link")}
          </Link>
          <p className="mt-8 text-xs font-semibold uppercase tracking-[0.18em] text-accent">
            {noticia.categoria} · {noticia.fecha}
          </p>
          <h1 className="mt-3 max-w-4xl font-display text-4xl font-semibold leading-tight tracking-tight md:text-6xl">
            {noticia.titulo}
          </h1>
        </div>
      </section>
      <article className="mx-auto max-w-3xl px-5 py-12 md:py-16">
        <p className="border-l-2 border-primary pl-5 text-xl leading-relaxed text-foreground/75 md:text-2xl">
          {noticia.resumen}
        </p>
        <div
          className="article-prose mt-8 text-lg leading-relaxed"
          dangerouslySetInnerHTML={{ __html: noticia.contenido }}
        />
      </article>
    </main>
  );
}
