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
    <main className="mx-auto max-w-3xl px-5 py-12">
      <Link to="/noticias" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> {t("noticias.link")}</Link>
      <p className="mt-6 text-xs font-semibold uppercase tracking-wider text-primary">{noticia.categoria} · {noticia.fecha}</p>
      <h1 className="mt-2 font-display text-4xl font-semibold md:text-5xl">{noticia.titulo}</h1>
      <img src={noticia.imagen} alt="" fetchPriority="high" className="mt-8 aspect-[16/9] w-full rounded-3xl object-cover" />
      <p className="mt-8 text-xl text-muted-foreground">{noticia.resumen}</p>
      <p className="mt-4 text-lg leading-relaxed">{noticia.contenido}</p>
    </main>
  );
}
