import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, Clock, MapPin, Phone, Tag } from "lucide-react";
import { NEGOCIOS_DEMO, traducirNegocioDemo } from "@/data/turismo";
import { useIdioma } from "@/hooks/use-idioma";

export const Route = createFileRoute("/negocios/$id")({
  loader: ({ params }) => {
    const negocio = NEGOCIOS_DEMO.find((item) => item.id === params.id);
    if (!negocio) throw notFound();
    return { negocio };
  },
  head: ({ loaderData }) => ({
    meta: loaderData
      ? [
          { title: `${loaderData.negocio.nombre} · Negocios · Rutas Casa Blanca` },
          { name: "description", content: loaderData.negocio.descripcion },
          { property: "og:title", content: loaderData.negocio.nombre },
          { property: "og:description", content: loaderData.negocio.descripcion },
          { property: "og:type", content: "article" },
        ]
      : [{ title: "Negocio no encontrado" }, { name: "robots", content: "noindex" }],
  }),
  notFoundComponent: () => (
    <div className="p-20 text-center">
      Negocio no encontrado. <Link to="/" className="text-primary">Volver al inicio</Link>
    </div>
  ),
  component: DetalleNegocio,
});

function DetalleNegocio() {
  const { negocio: original } = Route.useLoaderData();
  const { idioma, t } = useIdioma();
  const negocio = traducirNegocioDemo(original, idioma);
  const etiquetaEjemplo = idioma === "en" ? "Example" : idioma === "fr" ? "Exemple" : idioma === "pt" ? "Exemplo" : idioma === "zh" ? "示例" : "Ejemplo";
  const inicio = idioma === "en" ? "Home" : idioma === "fr" ? "Accueil" : idioma === "pt" ? "Início" : idioma === "zh" ? "首页" : "Inicio";
  const ficha = idioma === "en" ? "Demonstration profile" : idioma === "fr" ? "Fiche de démonstration" : idioma === "pt" ? "Ficha demonstrativa" : idioma === "zh" ? "示例资料" : "Ficha demostrativa";
  const sobre = idioma === "en" ? "About this business" : idioma === "fr" ? "À propos de ce commerce" : idioma === "pt" ? "Sobre este negócio" : idioma === "zh" ? "关于此商家" : "Sobre este negocio";
  const informacion = idioma === "en" ? "Information" : idioma === "fr" ? "Informations" : idioma === "pt" ? "Informações" : idioma === "zh" ? "信息" : "Información";
  const tipo = idioma === "en" ? "Type" : idioma === "fr" ? "Type" : idioma === "pt" ? "Tipo" : idioma === "zh" ? "类别" : "Tipo";
  const horario = idioma === "en" ? "Opening hours" : idioma === "fr" ? "Horaires" : idioma === "pt" ? "Horário" : idioma === "zh" ? "营业时间" : "Horario";
  const ubicacion = idioma === "en" ? "Location" : idioma === "fr" ? "Lieu" : idioma === "pt" ? "Localização" : idioma === "zh" ? "位置" : "Ubicación";
  return (
    <main>
      <section className="relative isolate min-h-[58vh] overflow-hidden">
        <img src={negocio.imagen} alt={negocio.nombre} fetchPriority="high" className="absolute inset-0 -z-10 size-full object-cover" />
        <div className="absolute inset-0 -z-10 bg-hero-overlay" />
        <div className="mx-auto max-w-7xl px-5 py-16 text-white md:py-24">
          <Link to="/" className="inline-flex items-center gap-1 text-sm text-white/80 hover:text-white">
            <ArrowLeft className="size-4" /> {inicio}
          </Link>
          <span className="mt-6 block w-fit rounded-full bg-accent px-3 py-1 text-xs font-bold uppercase tracking-wider text-accent-foreground">
            {etiquetaEjemplo} · {negocio.rubro}
          </span>
          <h1 className="mt-4 max-w-3xl font-display text-4xl font-semibold md:text-6xl">{negocio.nombre}</h1>
          <p className="mt-4 max-w-xl text-lg text-white/85">{negocio.descripcion}</p>
        </div>
      </section>

      <div className="mx-auto grid max-w-7xl gap-8 px-5 py-12 lg:grid-cols-[minmax(0,1fr)_360px]">
        <section>
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-primary">{ficha}</p>
          <h2 className="mt-2 font-display text-3xl font-semibold">{sobre}</h2>
          <p className="mt-5 text-lg leading-relaxed text-muted-foreground">{negocio.detalle}</p>
        </section>
        <aside className="rounded-3xl bg-card p-6 shadow-soft ring-1 ring-border">
          <h2 className="font-display text-2xl font-semibold">{informacion}</h2>
          <div className="mt-5 space-y-4 text-sm">
            <p className="flex items-start gap-3"><Tag className="mt-0.5 size-4 shrink-0 text-primary" /><span><strong>{tipo}:</strong> {negocio.rubro}</span></p>
            <p className="flex items-start gap-3"><Clock className="mt-0.5 size-4 shrink-0 text-primary" /><span><strong>{horario}:</strong> {negocio.horario}</span></p>
            <p className="flex items-start gap-3"><MapPin className="mt-0.5 size-4 shrink-0 text-primary" /><span><strong>{ubicacion}:</strong> {negocio.ubicacion}</span></p>
            <p className="flex items-start gap-3"><Phone className="mt-0.5 size-4 shrink-0 text-primary" /><span>{negocio.telefono}</span></p>
          </div>
        </aside>
      </div>
    </main>
  );
}
