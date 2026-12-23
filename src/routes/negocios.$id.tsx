import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type * as Leaflet from "leaflet";
import { ArrowLeft, Clock, LocateFixed, MapPin, Navigation, Phone, Tag } from "lucide-react";
import { NEGOCIOS_DEMO, traducirNegocioDemo, type NegocioDemo } from "@/data/turismo";
import { MapaDireccionNegocio } from "@/components/MapaDireccionNegocio";
import { Button } from "@/components/ui/button";
import { useIdioma } from "@/hooks/idioma-context";
import { firmarImagenesNegocio, supabaseNegocios } from "@/integrations/supabase/negocios-moderacion";

export const Route = createFileRoute("/negocios/$id")({
  loader: ({ params }) => {
    const negocio = NEGOCIOS_DEMO.find((item) => item.id === params.id);
    return { negocio: negocio ?? null, id: params.id };
  },
  head: ({ loaderData }) => ({
    meta: loaderData
      ? loaderData.negocio
        ? [
          { title: `${loaderData.negocio.nombre} · Negocios · Rutas Casa Blanca` },
          { name: "description", content: loaderData.negocio.descripcion },
          { property: "og:title", content: loaderData.negocio.nombre },
          { property: "og:description", content: loaderData.negocio.descripcion },
          { property: "og:type", content: "article" },
        ]
        : [{ title: "Negocio · Rutas Casa Blanca" }, { name: "robots", content: "noindex" }]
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
  const { negocio: original, id } = Route.useLoaderData();
  const { idioma, t } = useIdioma();
  if (!original) return <DetalleNegocioPublicado id={id} />;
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
      <section className="mx-auto max-w-7xl px-5 pb-12">
        <h2 className="font-display text-3xl font-semibold">{t("negocios.gps.titulo")}</h2>
        <p className="mt-2 text-muted-foreground">{t("negocios.gps.descripcion")}</p>
        <MapaUbicacionNegocio negocio={negocio} />
      </section>
    </main>
  );
}

function DetalleNegocioPublicado({ id }: { id: string }) {
  const { idioma, t } = useIdioma();
  const textos = idioma === "en"
    ? { volver: "Back to businesses", ficha: "Business profile", sobre: "About this business", informacion: "Information", tipo: "Category", horario: "Opening hours", ubicacion: "Address", sinUbicacion: "Location not provided", promocion: "Promotion", cargando: "Loading business…", noEncontrado: "This business was not found or is not approved.", error: "Could not load this business." }
    : idioma === "fr"
      ? { volver: "Retour aux commerces", ficha: "Fiche du commerce", sobre: "À propos de ce commerce", informacion: "Informations", tipo: "Catégorie", horario: "Horaires", ubicacion: "Adresse", sinUbicacion: "Adresse non renseignée", promocion: "Promotion", cargando: "Chargement du commerce…", noEncontrado: "Ce commerce est introuvable ou n'est pas approuvé.", error: "Impossible de charger ce commerce." }
      : idioma === "pt"
        ? { volver: "Voltar aos negócios", ficha: "Perfil do negócio", sobre: "Sobre este negócio", informacion: "Informações", tipo: "Categoria", horario: "Horário", ubicacion: "Endereço", sinUbicacion: "Localização não informada", promocion: "Promoção", cargando: "Carregando negócio…", noEncontrado: "Este negócio não foi encontrado ou não está aprovado.", error: "Não foi possível carregar este negócio." }
        : idioma === "zh"
          ? { volver: "返回商家列表", ficha: "商家资料", sobre: "关于此商家", informacion: "信息", tipo: "类别", horario: "营业时间", ubicacion: "地址", sinUbicacion: "未提供位置", promocion: "优惠", cargando: "正在加载商家…", noEncontrado: "未找到此商家或尚未获批。", error: "无法加载此商家。" }
          : { volver: "Volver a los negocios", ficha: "Ficha del negocio", sobre: "Acerca de este negocio", informacion: "Información", tipo: "Rubro", horario: "Horario", ubicacion: "Dirección", sinUbicacion: "Ubicación no informada", promocion: "Promoción", cargando: "Cargando negocio…", noEncontrado: "No se encontró este negocio o todavía no está aprobado.", error: "No se pudo cargar este negocio." };
  const negocioQuery = useQuery({
    queryKey: ["negocio-publicado", id],
    queryFn: async () => {
      const { data, error } = await supabaseNegocios
        .from("negocios")
        .select("*")
        .eq("id", id)
        .eq("estado", "aprobada")
        .maybeSingle();
      if (error) throw error;
      if (!data) return null;
      const imagenes = data.imagenes ?? [];
      const rutas = [...new Set([data.imagen_principal, ...imagenes].filter((ruta): ruta is string => Boolean(ruta)))];
      const urls = await firmarImagenesNegocio(rutas);
      return {
        negocio: { ...data, imagenes },
        imagenes: rutas.map((ruta) => ({ ruta, url: urls.get(ruta) ?? "" })),
      };
    },
  });

  if (negocioQuery.isLoading) {
    return <main className="mx-auto max-w-7xl px-5 py-20 text-muted-foreground">{textos.cargando}</main>;
  }
  if (negocioQuery.error) {
    return (
      <main className="mx-auto max-w-7xl px-5 py-20">
        <p role="alert" className="text-destructive">
          {textos.error} {negocioQuery.error instanceof Error ? negocioQuery.error.message : ""}
        </p>
        <Link to="/pymes" className="mt-4 inline-flex text-primary hover:underline">{textos.volver}</Link>
      </main>
    );
  }
  const resultado = negocioQuery.data;
  if (!resultado) {
    return (
      <main className="mx-auto max-w-7xl px-5 py-20">
        <p>{textos.noEncontrado}</p>
        <Link to="/pymes" className="mt-4 inline-flex text-primary hover:underline">{textos.volver}</Link>
      </main>
    );
  }

  const { negocio, imagenes } = resultado;
  const posicion = negocio.latitud != null && negocio.longitud != null
    ? { lat: negocio.latitud, lng: negocio.longitud }
    : null;
  return (
    <main>
      <section className="relative isolate overflow-hidden bg-hero-overlay">
        <div className="mx-auto max-w-7xl px-5 py-12 text-white md:py-20">
          <Link to="/pymes" className="inline-flex items-center gap-1 text-sm text-white/80 hover:text-white">
            <ArrowLeft className="size-4" /> {textos.volver}
          </Link>
          <span className="mt-6 block w-fit rounded-full bg-accent px-3 py-1 text-xs font-bold uppercase tracking-wider text-accent-foreground">
            {negocio.rubro}
          </span>
          <h1 className="mt-4 max-w-3xl font-display text-4xl font-semibold md:text-6xl">{negocio.nombre}</h1>
          {negocio.descripcion && <p className="mt-4 max-w-2xl text-lg text-white/85">{negocio.descripcion}</p>}
        </div>
      </section>

      <div className="mx-auto grid max-w-7xl gap-8 px-5 py-12 lg:grid-cols-[minmax(0,1fr)_360px]">
        <section>
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-primary">{textos.ficha}</p>
          <h2 className="mt-2 font-display text-3xl font-semibold">{textos.sobre}</h2>
          <p className="mt-5 whitespace-pre-wrap text-lg leading-relaxed text-muted-foreground">
            {negocio.descripcion || t("pymes.sinDescripcion")}
          </p>
          {negocio.promocion && (
            <p className="mt-5 flex items-start gap-3 rounded-2xl bg-accent/30 p-4 text-foreground">
              <Tag className="mt-0.5 size-4 shrink-0 text-primary" />
              <span><strong>{textos.promocion}:</strong> {negocio.promocion}</span>
            </p>
          )}
          {imagenes.some(({ url }) => url) && (
            <div className="mt-8 grid gap-3 sm:grid-cols-2">
              {imagenes.filter(({ url }) => url).map(({ ruta, url }) => (
                <img key={ruta} src={url} alt={negocio.nombre} className="h-64 w-full rounded-2xl object-cover" />
              ))}
            </div>
          )}
        </section>
        <aside className="h-fit rounded-3xl bg-card p-6 shadow-soft ring-1 ring-border">
          <h2 className="font-display text-2xl font-semibold">{textos.informacion}</h2>
          <div className="mt-5 space-y-4 text-sm">
            <p className="flex items-start gap-3"><Tag className="mt-0.5 size-4 shrink-0 text-primary" /><span><strong>{textos.tipo}:</strong> {negocio.rubro}</span></p>
            {negocio.horario && <p className="flex items-start gap-3"><Clock className="mt-0.5 size-4 shrink-0 text-primary" /><span><strong>{textos.horario}:</strong> {negocio.horario}</span></p>}
            <p className="flex items-start gap-3"><MapPin className="mt-0.5 size-4 shrink-0 text-primary" /><span><strong>{textos.ubicacion}:</strong> {negocio.direccion || textos.sinUbicacion}</span></p>
            {negocio.telefono && <p className="flex items-start gap-3"><Phone className="mt-0.5 size-4 shrink-0 text-primary" /><a href={`tel:${negocio.telefono}`} className="hover:text-primary">{negocio.telefono}</a></p>}
          </div>
        </aside>
      </div>

      <section className="mx-auto max-w-7xl px-5 pb-12">
        <h2 className="font-display text-3xl font-semibold">{t("negocios.gps.titulo")}</h2>
        {posicion ? (
          <>
            <p className="mt-2 text-muted-foreground">{negocio.direccion || textos.ubicacion}</p>
            <MapaDireccionNegocio posicion={posicion} />
            <a
              href={`https://www.google.com/maps/dir/?api=1&destination=${posicion.lat},${posicion.lng}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm font-medium text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
            >
              <Navigation className="size-4" /> {t("negocios.gps.comoLlegar")}
            </a>
          </>
        ) : (
          <p className="mt-2 text-muted-foreground">{textos.sinUbicacion}</p>
        )}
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
      <div ref={contenedor} role="application" aria-label={t("negocios.gps.titulo")} className="h-80 w-full overflow-hidden rounded-3xl bg-secondary ring-1 ring-border" />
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
