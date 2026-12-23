import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import type * as Leaflet from "leaflet";
import { ArrowLeft, Clock, LocateFixed, MapPin, Navigation, Phone, Tag } from "lucide-react";
import { NEGOCIOS_DEMO, traducirNegocioDemo, type NegocioDemo } from "@/data/turismo";
import { Button } from "@/components/ui/button";
import { useIdioma } from "@/hooks/idioma-context";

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
      <section className="relative isolate flex min-h-[58vh] items-end overflow-hidden border-b border-primary/15">
        <img src={negocio.imagen} alt={negocio.nombre} fetchPriority="high" className="absolute inset-0 -z-10 size-full object-cover" />
        <div className="absolute inset-0 -z-10 bg-hero-overlay" />
        <div className="mx-auto w-full max-w-7xl px-5 pb-12 pt-16 text-white md:pb-16 md:pt-24">
          <Link to="/" className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-4 py-2 text-sm text-white/90 backdrop-blur transition hover:bg-white/20 hover:text-white">
            <ArrowLeft className="size-4" /> {inicio}
          </Link>
          <span className="mt-7 block w-fit rounded-full bg-accent px-3 py-1.5 text-xs font-bold uppercase tracking-[0.14em] text-accent-foreground">
            {etiquetaEjemplo} · {negocio.rubro}
          </span>
          <h1 className="mt-4 max-w-3xl font-display text-4xl font-semibold leading-tight tracking-tight md:text-6xl">{negocio.nombre}</h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-white/85 md:text-lg">{negocio.descripcion}</p>
        </div>
      </section>

      <div className="mx-auto grid max-w-7xl gap-8 px-5 py-12 md:py-16 lg:grid-cols-[minmax(0,1fr)_360px]">
        <section>
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-primary">{ficha}</p>
          <h2 className="mt-2 font-display text-3xl font-semibold">{sobre}</h2>
          <p className="mt-5 text-lg leading-relaxed text-muted-foreground">{negocio.detalle}</p>
        </section>
        <aside className="editorial-card rounded-3xl p-6">
          <h2 className="font-display text-2xl font-semibold">{informacion}</h2>
          <div className="mt-5 space-y-4 text-sm">
            <p className="flex items-start gap-3"><Tag className="mt-0.5 size-4 shrink-0 text-primary" /><span><strong>{tipo}:</strong> {negocio.rubro}</span></p>
            <p className="flex items-start gap-3"><Clock className="mt-0.5 size-4 shrink-0 text-primary" /><span><strong>{horario}:</strong> {negocio.horario}</span></p>
            <p className="flex items-start gap-3"><MapPin className="mt-0.5 size-4 shrink-0 text-primary" /><span><strong>{ubicacion}:</strong> {negocio.ubicacion}</span></p>
            <p className="flex items-start gap-3"><Phone className="mt-0.5 size-4 shrink-0 text-primary" /><span>{negocio.telefono}</span></p>
          </div>
        </aside>
      </div>
      <section className="mx-auto max-w-7xl px-5 pb-16">
        <h2 className="font-display text-3xl font-semibold">{t("negocios.gps.titulo")}</h2>
        <p className="mt-2 text-muted-foreground">{t("negocios.gps.descripcion")}</p>
        <MapaUbicacionNegocio negocio={negocio} />
      </section>
    </main>
  );
}

function MapaUbicacionNegocio({ negocio }: { negocio: NegocioDemo }) {
  const { t } = useIdioma();
  const contenedor = useRef<HTMLDivElement>(null);
  const leaflet = useRef<typeof Leaflet | null>(null);
  const mapa = useRef<Leaflet.Map | null>(null);
  const marcadorUsuario = useRef<Leaflet.CircleMarker | null>(null);
  const [listo, setListo] = useState(false);
  const [buscando, setBuscando] = useState(false);
  const [mensaje, setMensaje] = useState<"mapa" | "gps" | "sin-gps" | null>(null);

  useEffect(() => {
    let cancelado = false;
    import("leaflet")
      .then((mod) => {
        if (cancelado || !contenedor.current) return;
        const L = mod.default ?? mod;
        const m = L.map(contenedor.current, { scrollWheelZoom: false }).setView([negocio.latitud, negocio.longitud], 15);
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 19,
          attribution: "© OpenStreetMap contributors",
        }).addTo(m);
        L.circleMarker([negocio.latitud, negocio.longitud], {
          radius: 10,
          color: "#fff",
          weight: 3,
          fillColor: "#9b1d4a",
          fillOpacity: 1,
        }).bindPopup(negocio.nombre).addTo(m);
        leaflet.current = L;
        mapa.current = m;
        setMensaje(null);
        setListo(true);
        window.setTimeout(() => m.invalidateSize(), 150);
      })
      .catch((error: unknown) => {
        if (cancelado) return;
        console.error("No se pudo cargar el mapa del emprendimiento", error);
        setMensaje("mapa");
      });

    return () => {
      cancelado = true;
      mapa.current?.remove();
      mapa.current = null;
      leaflet.current = null;
      marcadorUsuario.current = null;
    };
  }, [negocio.latitud, negocio.longitud, negocio.nombre]);

  function ubicarme() {
    if (!navigator.geolocation) {
      setMensaje("sin-gps");
      return;
    }

    setMensaje(null);
    setBuscando(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setBuscando(false);
        const L = leaflet.current;
        const m = mapa.current;
        if (!L || !m) {
          setMensaje("mapa");
          return;
        }

        const posicion: [number, number] = [coords.latitude, coords.longitude];
        if (marcadorUsuario.current) marcadorUsuario.current.setLatLng(posicion);
        else {
          marcadorUsuario.current = L.circleMarker(posicion, {
            radius: 8,
            color: "#fff",
            weight: 3,
            fillColor: "#2563eb",
            fillOpacity: 1,
          }).addTo(m);
        }
        marcadorUsuario.current.bindPopup(t("negocios.gps.tuUbicacion"));
        m.fitBounds(L.latLngBounds([negocio.latitud, negocio.longitud], posicion), { padding: [40, 40], maxZoom: 15 });
      },
      () => {
        setBuscando(false);
        setMensaje("gps");
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  const textoError = mensaje === "mapa"
    ? t("negocios.gps.errorMapa")
    : mensaje === "gps"
      ? t("negocios.gps.errorGps")
      : mensaje === "sin-gps"
        ? t("negocios.gps.sinGps")
        : null;

  return (
    <div className="mt-6">
      <div ref={contenedor} role="application" aria-label={t("negocios.gps.titulo")} className="mt-4 h-80 w-full overflow-hidden rounded-3xl bg-secondary shadow-soft ring-1 ring-border" />
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button type="button" variant="secondary" className="rounded-full" disabled={!listo || buscando} onClick={ubicarme}>
          <LocateFixed /> {buscando ? t("negocios.gps.buscando") : t("negocios.gps.miUbicacion")}
        </Button>
        <a
          href={`https://www.google.com/maps/dir/?api=1&destination=${negocio.latitud},${negocio.longitud}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm font-medium text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
        >
          <Navigation className="size-4" /> {t("negocios.gps.comoLlegar")}
        </a>
      </div>
      {textoError && <p role="status" className="mt-3 text-sm text-destructive">{textoError}</p>}
    </div>
  );
}
