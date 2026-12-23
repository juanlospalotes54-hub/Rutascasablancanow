import { useEffect, useRef, useState } from "react";
import type * as Leaflet from "leaflet";
import { useIdioma } from "@/hooks/idioma-context";

export type PosicionNegocio = { lat: number; lng: number };

const CENTRO_CASABLANCA: [number, number] = [-33.3205262, -71.4100019];

export function MapaDireccionNegocio({
  posicion,
  alCambiar,
  interactivo = false,
}: {
  posicion: PosicionNegocio | null;
  alCambiar?: (posicion: PosicionNegocio) => void;
  interactivo?: boolean;
}) {
  const { t } = useIdioma();
  const contenedor = useRef<HTMLDivElement>(null);
  const leaflet = useRef<typeof Leaflet | null>(null);
  const mapa = useRef<Leaflet.Map | null>(null);
  const marcador = useRef<Leaflet.CircleMarker | null>(null);
  const posicionActual = useRef(posicion);
  const callbackActual = useRef(alCambiar);
  const [listo, setListo] = useState(false);
  const [errorMapa, setErrorMapa] = useState(false);

  useEffect(() => {
    posicionActual.current = posicion;
    callbackActual.current = alCambiar;
  }, [posicion, alCambiar]);

  useEffect(() => {
    let cancelado = false;
    import("leaflet")
      .then((mod) => {
        if (cancelado || !contenedor.current) return;
        const L = mod.default ?? mod;
        const inicial = posicionActual.current
          ? ([posicionActual.current.lat, posicionActual.current.lng] as [number, number])
          : CENTRO_CASABLANCA;
        const m = L.map(contenedor.current, { scrollWheelZoom: false }).setView(
          inicial,
          posicionActual.current ? 16 : 13,
        );
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 19,
          attribution: "© OpenStreetMap contributors",
        }).addTo(m);
        leaflet.current = L;
        mapa.current = m;
        if (interactivo) {
          m.on("click", (evento: Leaflet.LeafletMouseEvent) => {
            callbackActual.current?.({ lat: evento.latlng.lat, lng: evento.latlng.lng });
          });
        }
        setErrorMapa(false);
        setListo(true);
        window.setTimeout(() => {
          if (!cancelado) m.invalidateSize();
        }, 120);
      })
      .catch((error: unknown) => {
        if (cancelado) return;
        console.error("No se pudo cargar el mapa de ubicación del negocio", error);
        setErrorMapa(true);
      });

    return () => {
      cancelado = true;
      mapa.current?.remove();
      mapa.current = null;
      leaflet.current = null;
      marcador.current = null;
    };
  }, [interactivo]);

  useEffect(() => {
    const L = leaflet.current;
    const m = mapa.current;
    if (!listo || !L || !m) return;
    if (!posicion) {
      marcador.current?.remove();
      marcador.current = null;
      m.setView(CENTRO_CASABLANCA, 13);
      return;
    }

    const punto: [number, number] = [posicion.lat, posicion.lng];
    if (marcador.current) marcador.current.setLatLng(punto);
    else {
      marcador.current = L.circleMarker(punto, {
        radius: 9,
        color: "#fff",
        weight: 3,
        fillColor: "#9b1d4a",
        fillOpacity: 1,
      })
        .bindTooltip(t("pymes.marcadorNegocio"))
        .addTo(m);
    }
    m.setView(punto, Math.max(m.getZoom(), 16));
  }, [listo, posicion, t]);

  return (
    <div>
      <div
        ref={contenedor}
        role="application"
        aria-label={t("pymes.mapaUbicacion")}
        className="h-48 w-full overflow-hidden rounded-xl bg-secondary ring-1 ring-border"
      />
      {errorMapa && (
        <p role="alert" className="mt-2 text-xs text-destructive">
          {t("pymes.errorMapaUbicacion")}
        </p>
      )}
    </div>
  );
}
