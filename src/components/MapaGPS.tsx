import { useEffect, useRef, useState } from "react";
import type * as Leaflet from "leaflet";
import { LocateFixed, Navigation, Play, Square } from "lucide-react";
import { CATEGORIAS, PUNTOS, distanciaKm, type Categoria, type LatLng, type Ruta } from "@/data/turismo";
import { Button } from "@/components/ui/button";
import { useIdioma } from "@/hooks/idioma-context";

type Props = {
  rutas: Ruta[];
  filtro?: Categoria | null;
  recorrido?: Ruta;
  className?: string;
};

const mmss = (ms: number) => {
  const s = Math.floor(ms / 1000);
  const h = Math.floor(s / 3600);
  const m = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
  return `${h > 0 ? h + ":" : ""}${m}:${String(s % 60).padStart(2, "0")}`;
};

export function MapaGPS({ rutas, filtro = null, recorrido, className }: Props) {
  const { idioma, t } = useIdioma();
  const idiomaActual = useRef(idioma);
  const el = useRef<HTMLDivElement>(null);
  const L = useRef<typeof Leaflet | null>(null);
  const map = useRef<Leaflet.Map | null>(null);
  const poiLayer = useRef<Leaflet.LayerGroup | null>(null);
  const yo = useRef<Leaflet.CircleMarker | null>(null);
  const precision = useRef<Leaflet.Circle | null>(null);
  const huella = useRef<Leaflet.Polyline | null>(null);
  const watch = useRef<number | null>(null);
  const sim = useRef<number | null>(null);
  const ultimo = useRef<LatLng | null>(null);
  const indiceRuta = useRef(0);
  const [listo, setListo] = useState(false);
  const [estado, setEstado] = useState<string>(t("mapa.listo"));
  const [activo, setActivo] = useState(false);
  const [inicio, setInicio] = useState(0);
  const [ahora, setAhora] = useState(0);
  const [km, setKm] = useState(0);
  const [simulado, setSimulado] = useState(false);

  useEffect(() => {
    idiomaActual.current = idioma;
  }, [idioma]);

  // Crear mapa (solo navegador)
  useEffect(() => {
    let cancel = false;
    import("leaflet").then((mod) => {
      if (cancel || !el.current) return;
      const lf = mod.default ?? mod;
      L.current = lf;
      const m = lf.map(el.current, { zoomControl: false, scrollWheelZoom: true });
      lf.control.zoom({ position: "bottomright" }).addTo(m);
      lf.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: "© OpenStreetMap contributors",
      }).addTo(m);
      const bounds = lf.latLngBounds([]);
      rutas.forEach((r) => {
        lf.polyline(r.trazado, { color: "#fff", weight: 9, opacity: 0.9 }).addTo(m);
        const rutaBase = lf.polyline(r.trazado, { color: r.color, weight: 5 }).bindTooltip(r.nombre, { sticky: true }).addTo(m);
        r.trazado.forEach((p) => bounds.extend(p));
        const s = r.trazado[0];
        if (s) lf.circleMarker(s, { radius: 8, color: "#fff", weight: 3, fillColor: r.color, fillOpacity: 1 }).bindTooltip((idiomaActual.current === "en" ? "Start: " : idiomaActual.current === "fr" ? "Départ : " : idiomaActual.current === "pt" ? "Início: " : "Inicio: ") + r.nombre).addTo(m);
        const fin = r.trazado[r.trazado.length - 1];
        if (fin) lf.circleMarker(fin, { radius: 7, color: r.color, weight: 3, fillColor: "#fff", fillOpacity: 1 }).bindTooltip((idiomaActual.current === "en" ? "Finish: " : idiomaActual.current === "fr" ? "Arrivée : " : idiomaActual.current === "pt" ? "Chegada: " : "Fin: ") + r.nombre).addTo(m);

        const profile = r.tipo === "Senderismo" ? "foot" : r.tipo === "Cicloturismo" ? "bike" : "driving";
        const destinos = r.trazado.map(([lat, lng]) => `${lng},${lat}`).join(";");
        fetch(`https://router.project-osrm.org/route/v1/${profile}/${destinos}?overview=full&geometries=geojson&steps=false`)
          .then((respuesta) => respuesta.ok ? respuesta.json() : Promise.reject(new Error("Ruta no disponible")))
          .then((datos: { routes?: Array<{ geometry?: { coordinates?: [number, number][] } }> }) => {
            const coordenadas = datos.routes?.[0]?.geometry?.coordinates;
            if (!coordenadas?.length || cancel) return;
            const trazadoReal: LatLng[] = coordenadas.map(([lng, lat]) => [lat, lng]);
            r.trazado = trazadoReal;
            rutaBase.setLatLngs(trazadoReal);
            trazadoReal.forEach((p) => bounds.extend(p));
            m.fitBounds(bounds, { padding: [40, 40] });
            if (recorrido?.id === r.id) setEstado(idiomaActual.current === "en" ? "Real route loaded" : idiomaActual.current === "fr" ? "Itinéraire réel chargé" : idiomaActual.current === "pt" ? "Rota real carregada" : "Ruta real cargada");
          })
          .catch(() => undefined);
      });
      poiLayer.current = lf.layerGroup().addTo(m);
      if (!recorrido) PUNTOS.forEach((p) => bounds.extend(p.pos));
      m.fitBounds(bounds, { padding: [40, 40] });
      window.setTimeout(() => m.invalidateSize(), 200);
      map.current = m;
      setListo(true);
    });
    return () => {
      cancel = true;
      map.current?.remove();
      map.current = null;
    };
  }, [rutas, recorrido]);

  // Puntos de interés con filtro
  useEffect(() => {
    const lf = L.current;
    const layer = poiLayer.current;
    if (!lf || !layer || recorrido) return;
    layer.clearLayers();
      const puntosVisibles = PUNTOS.filter((p) => !filtro || p.cat === filtro);
      puntosVisibles.forEach((p) => {
      const c = CATEGORIAS[p.cat];
      const icon = lf.divIcon({
        className: "",
        html: `<div class="poi-pin" style="--c:${c.color}"><span>${c.icono}</span></div>`,
        iconSize: [38, 46],
        iconAnchor: [19, 44],
        popupAnchor: [0, -40],
      });
      const url = `https://www.google.com/maps/dir/?api=1&destination=${p.pos[0]},${p.pos[1]}`;
      const box = document.createElement("div");
      const nombreTraducido: Record<string, Record<"en" | "fr" | "pt" | "zh", string>> = {
        "Caleta de Quintay": { en: "Quintay Cove", fr: "Crique de Quintay", pt: "Enseada de Quintay", zh: "昆泰海湾" },
        "Playa Grande de Quintay": { en: "Quintay Long Beach", fr: "Grande plage de Quintay", pt: "Praia Grande de Quintay", zh: "昆泰大海滩" },
        "Playa de Tunquén": { en: "Tunquén Beach", fr: "Plage de Tunquén", pt: "Praia de Tunquén", zh: "通肯海滩" },
        "Viña Casas del Bosque": { en: "Casas del Bosque Winery", fr: "Domaine Casas del Bosque", pt: "Vinícola Casas del Bosque", zh: "卡萨斯德尔博斯克酒庄" },
        "Viña Idomita": { en: "Idomita Winery", fr: "Domaine Idomita", pt: "Vinícola Idomita", zh: "伊多米塔酒庄" },
        "Viña Veramonte": { en: "Veramonte Winery", fr: "Domaine Veramonte", pt: "Vinícola Veramonte", zh: "维拉蒙特酒庄" },
        "Viña Polkowin": { en: "Polkowin Winery", fr: "Domaine Polkowin", pt: "Vinícola Polkowin", zh: "波尔科温酒庄" },
        "Casa Viñamar": { en: "Viñamar House", fr: "Maison Viñamar", pt: "Casa Viñamar", zh: "维尼亚马尔庄园" },
        "Plaza de Armas de Casablanca": { en: "Casablanca Main Square", fr: "Place centrale de Casablanca", pt: "Praça central de Casablanca", zh: "卡萨布兰卡主广场" },
        "Parroquia Santa Bárbara de Casablanca": { en: "Santa Bárbara Parish Church", fr: "Paroisse Santa Bárbara", pt: "Paróquia Santa Bárbara", zh: "圣巴巴拉堂区教堂" },
        "Antigua Estación de Ferrocarriles": { en: "Old Railway Station", fr: "Ancienne gare", pt: "Antiga estação ferroviária", zh: "旧火车站" },
        "Ballenera de Quintay": { en: "Quintay Whale Station", fr: "Ancienne station baleinière de Quintay", pt: "Antiga estação baleeira de Quintay", zh: "昆泰捕鲸站" },
        "Cabañas Tunquén": { en: "Tunquén Cabins", fr: "Cabanes Tunquén", pt: "Chalés Tunquén", zh: "通肯木屋" },
        "Cabañas entre viñedos": { en: "Cabins among vineyards", fr: "Cabanes entre vignobles", pt: "Chalés entre vinhedos", zh: "葡萄园间木屋" },
        "Cabañas de Tapihue": { en: "Tapihue cabins", fr: "Cabanes de Tapihue", pt: "Chalés de Tapihue", zh: "塔皮韦木屋" },
        "Humedal de Tunquén": { en: "Tunquén Wetland", fr: "Zone humide de Tunquén", pt: "Humedal de Tunquén", zh: "通肯湿地" },
        "Reserva Lago Peñuelas": { en: "Peñuelas Lake Reserve", fr: "Réserve du lac Peñuelas", pt: "Reserva Lago Peñuelas", zh: "佩纽埃拉斯湖保护区" },
        "Sendero La Vinilla": { en: "La Vinilla Trail", fr: "Sentier La Vinilla", pt: "Trilha La Vinilla", zh: "拉维尼亚步道" },
      };
      const b = document.createElement("b"); b.textContent = idioma === "es" ? p.nombre : nombreTraducido[p.nombre]?.[idioma as "en" | "fr" | "pt" | "zh"] ?? p.nombre;
      const descripcionesTraducidas: Record<string, Record<"en" | "fr" | "pt" | "zh", string>> = {
        "Caleta de Quintay": { en: "Fishing port, boat trips and restaurants facing the sea.", fr: "Port de pêche, sorties en bateau et restaurants face à la mer.", pt: "Porto de pescadores, passeios de barco e restaurantes diante do mar.", zh: "渔港、海上观光和面向大海的餐厅。" },
        "Playa de Tunquén": { en: "Protected beach with wetland, dunes and coastal access.", fr: "Plage protégée avec zone humide, dunes et accès côtier.", pt: "Praia protegida com humedal, dunas e acesso pela costa.", zh: "受保护的海滩，拥有湿地、沙丘和海岸入口。" },
        "Viña Casas del Bosque": { en: "Winery with tours, tastings and dining in Casablanca.", fr: "Domaine proposant visites, dégustations et restauration à Casablanca.", pt: "Vinícola com passeios, degustações e gastronomia em Casablanca.", zh: "卡萨布兰卡酒庄提供参观、品酒和餐饮。" },
        "Plaza de Armas de Casablanca": { en: "Historic center of the commune with traditional architecture.", fr: "Centre historique de la commune entouré d'architecture traditionnelle.", pt: "Centro histórico da comuna, com arquitetura tradicional.", zh: "拥有传统建筑的卡萨布兰卡历史中心。" },
        "Ballenera de Quintay": { en: "Historic whaling station and coastal heritage complex.", fr: "Ancienne station baleinière et complexe patrimonial côtier.", pt: "Complexo patrimonial da antiga indústria baleeira.", zh: "昆泰的捕鲸遗址和海岸历史综合体。" },
      };
      const descripcionTexto = idioma === "es" ? p.descripcion : descripcionesTraducidas[p.nombre]?.[idioma as "en" | "fr" | "pt" | "zh"] ?? p.descripcion;
      const t = document.createElement("p"); t.textContent = descripcionTexto; t.style.margin = "4px 0 8px";
      const a = document.createElement("a"); a.href = url; a.target = "_blank"; a.rel = "noopener"; a.textContent = idioma === "en" ? "🧭 Get directions" : idioma === "fr" ? "🧭 Itinéraire" : idioma === "pt" ? "🧭 Como chegar" : idioma === "zh" ? "🧭 如何到达" : "🧭 Cómo llegar";
      box.append(b, t, a);
      if (p.wikipediaUrl) {
        const wikipedia = document.createElement("a");
        wikipedia.href = p.wikipediaUrl;
        wikipedia.target = "_blank";
        wikipedia.rel = "noopener noreferrer";
        wikipedia.textContent = "Wikipedia ↗";
        wikipedia.style.display = "block";
        wikipedia.style.marginTop = "6px";
        box.append(wikipedia);
      }
      lf.marker(p.pos, { icon }).bindPopup(box).addTo(layer);
    });

    if (puntosVisibles.length) {
      const bounds = lf.latLngBounds(puntosVisibles.map((p) => p.pos));
      window.setTimeout(() => map.current?.fitBounds(bounds, { padding: [60, 60], maxZoom: 13 }), 100);
    }
  }, [filtro, idioma, listo, recorrido]);

  // Reloj del recorrido
  useEffect(() => {
    if (!activo) return;
    const t = window.setInterval(() => setAhora(Date.now()), 500);
    return () => window.clearInterval(t);
  }, [activo]);

  useEffect(() => () => detenerTodo(), []);

  function marcar(p: LatLng, acc?: number, heading?: number | null) {
    const lf = L.current, m = map.current;
    if (!lf || !m) return;
    if (!yo.current) {
      yo.current = lf.circleMarker(p, { radius: 9, color: "#fff", weight: 3, fillColor: "#2563eb", fillOpacity: 1, className: "gps-dot" }).addTo(m);
      if (heading != null) yo.current.setStyle({ transform: `rotate(${heading}deg)` } as never);
    } else yo.current.setLatLng(p);
    if (acc) {
      if (!precision.current) precision.current = lf.circle(p, { radius: acc, color: "#2563eb", weight: 1, fillOpacity: 0.1 }).addTo(m);
      else precision.current.setLatLng(p).setRadius(acc);
    }
  }

  function puntoMasCercano(p: LatLng, ruta: Ruta) {
    let mejorPunto = ruta.trazado[0] ?? p;
    let mejorDistancia = Infinity;
    let mejorIndice = 0;

    for (let i = 0; i < ruta.trazado.length - 1; i++) {
      const a = ruta.trazado[i];
      const b = ruta.trazado[i + 1];
      if (!a || !b) continue;
      const ax = a[1], ay = a[0], bx = b[1], by = b[0], px = p[1], py = p[0];
      const dx = bx - ax, dy = by - ay;
      const longitud2 = dx * dx + dy * dy;
      const ratio = longitud2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / longitud2)) : 0;
      const candidato: LatLng = [ay + dy * ratio, ax + dx * ratio];
      const distancia = distanciaKm(p, candidato);
      if (distancia < mejorDistancia) {
        mejorDistancia = distancia;
        mejorPunto = candidato;
        mejorIndice = i;
      }
    }

    return { punto: mejorPunto, distancia: mejorDistancia, indice: mejorIndice };
  }

  function ubicarme() {
    const sinGps = idioma === "en" ? "Your browser does not support GPS" : idioma === "fr" ? "Votre navigateur ne prend pas le GPS en charge" : idioma === "pt" ? "Seu navegador não tem GPS" : "Tu navegador no tiene GPS";
    const buscando = idioma === "en" ? "Finding your location…" : idioma === "fr" ? "Recherche de votre position…" : idioma === "pt" ? "Buscando sua localização…" : "Buscando tu ubicación…";
    if (!navigator.geolocation) return setEstado(sinGps);
    setEstado(buscando);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const p: LatLng = [pos.coords.latitude, pos.coords.longitude];
        marcar(p, pos.coords.accuracy, pos.coords.heading);
        map.current?.flyTo(p, 15);
        const encontrada = idioma === "en" ? "Location found" : idioma === "fr" ? "Position trouvée" : idioma === "pt" ? "Localização encontrada" : "Ubicación encontrada";
        if (recorrido) {
          const cercania = puntoMasCercano(p, recorrido);
          const fuera = idioma === "en" ? "You are outside the route" : idioma === "fr" ? "Vous êtes hors itinéraire" : idioma === "pt" ? "Você está fora da rota" : "Estás fuera de la ruta";
          const cerca = idioma === "en" ? "You are on or near the route" : idioma === "fr" ? "Vous êtes sur ou près de l'itinéraire" : idioma === "pt" ? "Você está na rota ou próximo dela" : "Estás en la ruta o cerca de ella";
          setEstado(`${encontrada} (±${Math.round(pos.coords.accuracy)} m) · ${cercania.distancia <= 0.2 ? cerca : `${fuera} · ${cercania.distancia.toFixed(2)} km`}`);
        } else {
          setEstado(`${encontrada} (±${Math.round(pos.coords.accuracy)} m)`);
        }
      },
      () => setEstado(idioma === "en" ? "We could not get your location. Check permissions." : idioma === "fr" ? "Impossible d'obtenir votre position. Vérifiez les autorisations." : idioma === "pt" ? "Não conseguimos obter sua localização. Confira as permissões." : "No pudimos obtener tu ubicación. Revisa los permisos."),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  function detenerTodo() {
    if (watch.current != null) navigator.geolocation.clearWatch(watch.current);
    if (sim.current != null) window.clearInterval(sim.current);
    watch.current = null;
    sim.current = null;
  }

  function simular() {
    if (!recorrido || sim.current != null) return;
    if (watch.current != null) navigator.geolocation.clearWatch(watch.current);
    watch.current = null;
    setSimulado(true);
    setEstado("Sin señal GPS: mostrando recorrido simulado");
    const pts = recorrido.trazado;
    let i = 0, f = 0;
    sim.current = window.setInterval(() => {
      const a = pts[i], b = pts[i + 1];
      if (!a || !b) { i = 0; f = 0; return; }
      f += 0.08;
      if (f >= 1) { f = 0; i += 1; }
      const p: LatLng = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
      avanzar(p);
    }, 400);
  }

  function avanzar(p: LatLng, acc?: number, heading?: number | null) {
    if (ultimo.current) {
      const d = distanciaKm(ultimo.current, p);
      if (d < 2) setKm((k) => k + d);
    }
    ultimo.current = p;
    huella.current?.addLatLng(p);
    marcar(p, acc, heading);
    map.current?.panTo(p, { animate: true });
  }

  function iniciar() {
    const lf = L.current, m = map.current;
    if (!lf || !m || !recorrido) return;
    huella.current?.remove();
    huella.current = lf.polyline([], { color: "#2563eb", weight: 4, dashArray: "6 8" }).addTo(m);
    ultimo.current = null;
    setKm(0); setSimulado(false); indiceRuta.current = 0;
    const t = Date.now(); setInicio(t); setAhora(t); setActivo(true);
    if (!navigator.geolocation) return simular();
    setEstado("Conectando con el GPS…");
    let recibido = false;
    watch.current = navigator.geolocation.watchPosition(
      (pos) => {
        recibido = true;
        const precisionGps = pos.coords.accuracy;
        if (precisionGps > 40) {
          setEstado(`Esperando señal precisa (±${Math.round(precisionGps)} m)`);
          return;
        }

        const ubicacion: LatLng = [pos.coords.latitude, pos.coords.longitude];
        if (recorrido) {
          const cercania = puntoMasCercano(ubicacion, recorrido);
          indiceRuta.current = Math.max(indiceRuta.current, cercania.indice);
          if (cercania.distancia > 0.2) {
            setEstado(`Fuera de ruta · ${cercania.distancia.toFixed(2)} km al trazado`);
          } else {
            setEstado(`GPS activo (±${Math.round(precisionGps)} m) · tramo ${indiceRuta.current + 1}`);
          }
        } else {
          setEstado(`GPS activo (±${Math.round(precisionGps)} m)`);
        }
        avanzar(ubicacion, precisionGps, pos.coords.heading);
      },
      () => simular(),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 1000 },
    );
    window.setTimeout(() => { if (!recibido) simular(); }, 11000);
  }

  function detener() {
    detenerTodo();
    setActivo(false);
    setEstado(`Recorrido finalizado: ${mmss(Date.now() - inicio)} · ${km.toFixed(2)} km`);
  }

  const pct = recorrido ? Math.min(100, (km / recorrido.km) * 100) : 0;

  return (
    <div className={"relative overflow-hidden rounded-3xl shadow-lift ring-1 ring-border " + (className ?? "")}>
      <div ref={el} className="size-full min-h-[420px] bg-muted" />
      <div className="absolute right-4 top-4 z-[500]">
        <Button onClick={ubicarme} size="sm" className="rounded-full shadow-soft"><LocateFixed /> {t("mapa.miubicacion")}</Button>
      </div>
      {recorrido ? (
        <div className="absolute bottom-4 left-4 right-16 z-[500] max-w-sm rounded-2xl bg-background/95 p-5 shadow-lift backdrop-blur">
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
            <span className={"size-2 rounded-full " + (activo ? "animate-pulse bg-primary" : "bg-muted-foreground")} />{estado}
          </p>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <div><p className="text-xs text-muted-foreground">{t("mapa.tiempo")}</p><p className="font-display text-3xl font-semibold tabular-nums">{mmss(activo ? ahora - inicio : 0)}</p></div>
            <div><p className="text-xs text-muted-foreground">{t("mapa.distancia")}{simulado ? " (sim.)" : ""}</p><p className="font-display text-3xl font-semibold tabular-nums">{km.toFixed(2)}<span className="text-base"> km</span></p></div>
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-secondary"><div className="h-full rounded-full bg-primary transition-all" style={{ width: pct + "%" }} /></div>
          <p className="mt-1 text-xs text-muted-foreground">{pct.toFixed(0)}% de {recorrido.km} km</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {activo ? (
              <Button onClick={detener} variant="destructive" className="rounded-full"><Square /> {t("mapa.detener")}</Button>
            ) : (
              <Button onClick={iniciar} className="rounded-full" disabled={!listo}><Play /> {t("mapa.iniciar")}</Button>
            )}
            {recorrido.trazado[0] && (
              <Button asChild variant="outline" className="rounded-full">
                <a href={`https://www.google.com/maps/dir/?api=1&destination=${recorrido.trazado[0][0]},${recorrido.trazado[0][1]}&travelmode=driving`} target="_blank" rel="noopener"><Navigation /> {t("mapa.inicio")}</a>
              </Button>
            )}
          </div>
        </div>
      ) : (
        <p className="absolute bottom-4 left-4 z-[500] rounded-full bg-background/90 px-3 py-1 text-xs">{estado}</p>
      )}
    </div>
  );
}
