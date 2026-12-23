import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { FondoRotativo } from "@/components/FondoRotativo";
import { MapaGPS } from "@/components/MapaGPS";
import { PageHero } from "@/components/SiteLayout";
import { CATEGORIAS, type Categoria, type Ruta } from "@/data/turismo";
import { useIdioma } from "@/hooks/idioma-context";

export const Route = createFileRoute("/mapa")({
  head: () => ({
    meta: [
      { title: "Mapa GPS · Rutas Casa Blanca" },
      {
        name: "description",
        content:
          "Mapa interactivo con GPS de mar, viñas, cabañas y lugares históricos de Casablanca.",
      },
      { property: "og:title", content: "Mapa GPS del valle" },
      {
        property: "og:description",
        content: "Encuentra tu ubicación y los mejores lugares del valle.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Mapa,
});

const SIN_RUTAS: Ruta[] = [];

function Mapa() {
  const { idioma, t } = useIdioma();
  const [filtro, setFiltro] = useState<Categoria | null>(null);
  const cats = Object.entries(CATEGORIAS) as [Categoria, (typeof CATEGORIAS)[Categoria]][];
  return (
    <main className="relative isolate">
      <FondoRotativo />
      <PageHero
        eyebrow={t("mapa.eyebrow")}
        title={t("mapa.titulo")}
        text={t("mapa.texto")}
        image="/images/plaza-casablanca.jpg"
      />
      <div className="mx-auto max-w-7xl px-5 py-12 md:py-16">
        <div className="mb-6 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setFiltro(null)}
            className={
              "rounded-full border px-4 py-2 text-sm font-medium transition-colors " +
              (!filtro
                ? "border-primary bg-primary text-primary-foreground shadow-sm"
                : "border-border bg-card hover:border-primary/40 hover:bg-primary/5")
            }
          >
            {t("mapa.todos")}
          </button>
          {cats.map(([k, c]) => (
            <button
              type="button"
              key={k}
              onClick={() => setFiltro(k)}
              aria-pressed={filtro === k}
              className={
                "rounded-full border px-4 py-2 text-sm font-medium transition-colors " +
                (filtro === k
                  ? "border-primary bg-primary text-primary-foreground shadow-sm"
                  : "border-border bg-card hover:border-primary/40 hover:bg-primary/5")
              }
            >
              {c.icono}{" "}
              {idioma === "en"
                ? (
                    {
                      MAR: "Sea",
                      CABANAS: "Cabins",
                      HISTORICO: "Historic",
                      VINAS: "Wineries",
                      NATURALEZA: "Nature",
                    } as const
                  )[k]
                : idioma === "fr"
                  ? (
                      {
                        MAR: "Mer",
                        CABANAS: "Cabanes",
                        HISTORICO: "Historique",
                        VINAS: "Vignobles",
                        NATURALEZA: "Nature",
                      } as const
                    )[k]
                  : idioma === "pt"
                    ? (
                        {
                          MAR: "Mar",
                          CABANAS: "Chalés",
                          HISTORICO: "Histórico",
                          VINAS: "Vinícolas",
                          NATURALEZA: "Natureza",
                        } as const
                      )[k]
                    : c.nombre}
            </button>
          ))}
        </div>
        <MapaGPS rutas={SIN_RUTAS} filtro={filtro} className="h-[75vh]" />
        <p className="mt-3 text-sm text-muted-foreground">{t("mapa.ubicacion")}</p>
      </div>
    </main>
  );
}
