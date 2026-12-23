import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowRight, Grape, Newspaper, MapPin, Trees, Waves } from "lucide-react";
import { NOTICIAS, traducirNoticia } from "@/data/turismo";
import { Button } from "@/components/ui/button";
import { ConversorCLP } from "@/components/ConversorCLP";
import { useIdioma, type Clave } from "@/hooks/idioma-context";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Rutas Casa Blanca · Viñedos, mar y naturaleza" },
      { name: "description", content: "Descubre rutas GPS por los viñedos, la costa y la naturaleza del valle de Casablanca." },
      { property: "og:title", content: "Rutas Casa Blanca" },
      { property: "og:description", content: "Rutas GPS por viñedos, mar y naturaleza en Casablanca, Chile." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const MUNDOS = [
  { k: "mundo.vinedos", img: "/images/vino.jpg", Icon: Grape },
  { k: "mundo.mar", img: "/images/mar.jpg", Icon: Waves },
  { k: "mundo.naturaleza", img: "/images/naturaleza.jpg", Icon: Trees },
] as const;

import { NEGOCIOS_DEMO, traducirNegocioDemo } from "@/data/turismo";


const HERO_IMAGES = [
  "/images/hero.jpg",
  "/images/vino.jpg",
  "/images/bodegas-casablanca.jpg",
  "/images/mar.jpg",
  "/images/naturaleza.jpg",
  "/images/plaza-casablanca.jpg",
];

function Index() {
  const { idioma, t } = useIdioma();
  const [imagenActiva, setImagenActiva] = useState(0);
  useEffect(() => {
    const temporizador = window.setInterval(() => {
      setImagenActiva((actual) => (actual + 1) % HERO_IMAGES.length);
    }, 5000);
    return () => window.clearInterval(temporizador);
  }, []);
  return (
    <main>
      <section className="relative isolate flex min-h-[88vh] items-end overflow-hidden">
        {HERO_IMAGES.map((imagen, indice) => (
          <img
            key={imagen}
            src={imagen}
            alt="Paisajes referenciales de Casablanca"
            loading={indice === 0 ? "eager" : "lazy"}
            fetchPriority={indice === 0 ? "high" : "low"}
            className={`absolute inset-0 -z-10 size-full object-cover transition-all duration-[1800ms] ${indice === imagenActiva ? "scale-105 opacity-100" : "scale-100 opacity-0"}`}
          />
        ))}
        <div className="absolute inset-0 -z-10 bg-hero-overlay" />
        <div className="mx-auto w-full max-w-7xl px-5 pb-20 text-white">
          <p className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] backdrop-blur"><MapPin className="size-3.5" /> {t("hero.chip")}</p>
          <h1 className="mt-5 max-w-4xl font-display text-5xl font-semibold leading-[1.05] md:text-7xl">
            {t("hero.titulo")} <em className="text-accent">{t("hero.aqui")}</em>
          </h1>
          <p className="mt-5 max-w-xl text-lg text-white/85">{t("hero.texto")}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg" className="rounded-full px-7"><Link to="/mapa">{t("hero.mapa")}</Link></Button>
            <Button asChild size="lg" variant="outline" className="rounded-full border-white/50 bg-white/10 px-7 text-white backdrop-blur hover:bg-white/20 hover:text-white"><Link to="/noticias">{t("nav.noticias")}</Link></Button>
          </div>
        </div>
      </section>

      <NoticiasDashboard />

      <ConversorCLP />

      <section className="mx-auto max-w-7xl px-5 py-20">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-primary">{idioma === "en" ? "Featured examples" : idioma === "fr" ? "Exemples à la une" : idioma === "pt" ? "Exemplos em destaque" : idioma === "zh" ? "精选示例" : "Ejemplos destacados"}</p>
            <h2 className="mt-2 font-display text-4xl font-semibold md:text-5xl">{idioma === "en" ? "Businesses in Casablanca" : idioma === "fr" ? "Commerces de Casablanca" : idioma === "pt" ? "Negócios em Casablanca" : idioma === "zh" ? "卡萨布兰卡商家" : "Negocios de Casablanca"}</h2>
          </div>
          <Link to="/pymes" className="shrink-0 font-semibold text-primary">{idioma === "en" ? "View businesses" : idioma === "fr" ? "Voir les commerces" : idioma === "pt" ? "Ver negócios" : idioma === "zh" ? "查看商家" : "Ver PYMEs"} →</Link>
        </div>
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {NEGOCIOS_DEMO.map((pymeOriginal) => {
            const pyme = traducirNegocioDemo(pymeOriginal, idioma);
            return (
            <Link key={pyme.id} to="/negocios/$id" params={{ id: pyme.id }} className="group overflow-hidden rounded-3xl bg-card shadow-soft ring-1 ring-border transition hover:-translate-y-1 hover:shadow-lift">
              <div className="relative aspect-[4/3] overflow-hidden">
                <img src={pyme.imagen} alt={pyme.nombre} loading="lazy" className="size-full object-cover transition duration-700 group-hover:scale-105" />
                <span className="absolute left-4 top-4 rounded-full bg-background/95 px-3 py-1 text-xs font-semibold text-primary">{idioma === "en" ? "Example" : idioma === "fr" ? "Exemple" : idioma === "pt" ? "Exemplo" : idioma === "zh" ? "示例" : "Ejemplo"} · {pyme.rubro}</span>
              </div>
              <div className="p-6">
                <h3 className="font-display text-2xl font-semibold group-hover:text-primary">{pyme.nombre}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{pyme.descripcion}</p>
                <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-primary">{idioma === "en" ? "View details" : idioma === "fr" ? "Voir les détails" : idioma === "pt" ? "Ver detalhes" : idioma === "zh" ? "查看详情" : "Ver detalle"} <ArrowRight className="size-4 transition group-hover:translate-x-1" /></span>
              </div>
            </Link>
            );
          })}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-20">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-primary">{t("mundos.chip")}</p>
        <h2 className="mt-2 font-display text-4xl font-semibold md:text-5xl">{t("mundos.titulo")}</h2>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {MUNDOS.map(({ k, img, Icon }) => (
            <Link key={k} to="/mapa" className="group relative isolate block aspect-[3/4] overflow-hidden rounded-3xl shadow-soft">
              <img src={img} alt={t(k)} loading="lazy" className="absolute inset-0 -z-10 size-full object-cover transition duration-700 group-hover:scale-110" />
              <div className="absolute inset-0 -z-10 bg-hero-overlay" />
              <div className="flex h-full flex-col justify-end p-7 text-white">
                <Icon className="size-8 text-accent" />
                <h3 className="mt-3 font-display text-3xl font-semibold">{t(k)}</h3>
                <p className="mt-1 text-white/80">{t(`${k}.d` as Clave)}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

    </main>
  );
}

function NoticiasDashboard() {
  const [activa, setActiva] = useState(0);
  const { idioma, t } = useIdioma();
  const noticiasTraducidas = NOTICIAS.map((noticia) => traducirNoticia(noticia, idioma));
  const n = noticiasTraducidas[activa]!;
  useEffect(() => {
    const temporizador = window.setInterval(() => {
      setActiva((actual) => (actual + 1) % noticiasTraducidas.length);
    }, 5000);
    return () => window.clearInterval(temporizador);
  }, [noticiasTraducidas.length]);
  return (
    <section className="relative z-10 mx-auto -mt-16 max-w-7xl px-5">
      <div className="rounded-[2rem] bg-card p-5 shadow-soft ring-1 ring-border md:p-8">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.25em] text-primary"><Newspaper className="size-4" /> {t("noticias.chip")}</p>
            <h2 className="mt-2 font-display text-4xl font-semibold md:text-5xl">{t("noticias.titulo")}</h2>
          </div>
          <Link to="/noticias" className="shrink-0 font-semibold text-primary">{t("ver.todas")}</Link>
        </div>
        <div className="mt-8 grid gap-5 lg:grid-cols-[1.6fr_1fr]">
          <Link to="/noticias/$id" params={{ id: n.id }} className="group relative isolate block aspect-[16/10] overflow-hidden rounded-3xl lg:aspect-auto lg:min-h-[460px]">
            {noticiasTraducidas.map((x, i) => (
              <img key={x.id} src={x.imagen} alt={i === activa ? x.titulo : ""} loading={i === 0 ? "eager" : "lazy"} className={`absolute inset-0 -z-10 size-full object-cover transition-all duration-700 group-hover:scale-105 ${i === activa ? "opacity-100" : "opacity-0"}`} />
            ))}
            <div className="absolute inset-0 -z-10 bg-hero-overlay" />
            <div key={n.id} className="flex h-full flex-col justify-end p-6 text-white animate-in fade-in slide-in-from-bottom-4 duration-500 md:p-9">
              <span className="w-fit rounded-full bg-accent px-3 py-1 text-xs font-bold uppercase tracking-wider text-accent-foreground">{n.categoria}</span>
              <h3 className="mt-3 max-w-2xl font-display text-2xl font-semibold leading-tight md:text-4xl">{n.titulo}</h3>
              <p className="mt-2 max-w-xl text-white/85">{n.resumen}</p>
              <p className="mt-4 inline-flex items-center gap-2 text-sm font-semibold">{n.fecha} · {t("noticias.leer")} <ArrowRight className="size-4 transition group-hover:translate-x-1" /></p>
            </div>
          </Link>
          <ul className="grid gap-3">
            {noticiasTraducidas.map((x, i) => (
              <li key={x.id}>
                <button type="button" onClick={() => setActiva(i)} onMouseEnter={() => setActiva(i)} aria-pressed={i === activa}
                  className={`grid w-full grid-cols-[auto_minmax(0,1fr)] items-center gap-4 rounded-2xl p-3 text-left transition ${i === activa ? "bg-primary text-primary-foreground shadow-soft" : "bg-secondary/60 hover:bg-secondary"}`}>
                  <img src={x.imagen} alt="" loading="lazy" className="size-20 shrink-0 rounded-xl object-cover" />
                  <span className="min-w-0">
                    <span className={`block text-xs font-semibold uppercase tracking-wider ${i === activa ? "text-primary-foreground/80" : "text-primary"}`}>{x.categoria} · {x.fecha}</span>
                    <span className="mt-1 line-clamp-2 block font-display text-lg font-semibold leading-snug">{x.titulo}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
