import { createFileRoute } from "@tanstack/react-router";
import { ArrowRightLeft, Languages, LoaderCircle, Mic, MicOff, Volume2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { PageHero } from "@/components/SiteLayout";
import { useIdioma } from "@/hooks/idioma-context";
import { traducirTexto } from "@/lib/traducir.functions";

export const Route = createFileRoute("/traducir")({
  head: () => ({
    meta: [
      { title: "Traducir · Rutas Casa Blanca" },
      {
        name: "description",
        content: "Habla y traduce frases para comunicarte durante tu visita a Casablanca.",
      },
    ],
  }),
  component: Traducir,
});

const IDIOMAS_TRADUCCION = [
  { codigo: "es", nombre: "Español", voz: "es-CL" },
  { codigo: "en", nombre: "English", voz: "en-US" },
  { codigo: "fr", nombre: "Français", voz: "fr-FR" },
  { codigo: "pt", nombre: "Português", voz: "pt-BR" },
] as const;

type CodigoIdioma = (typeof IDIOMAS_TRADUCCION)[number]["codigo"];
type ResultadoVoz = ArrayLike<{ transcript: string }>;
type EventoResultadoVoz = Event & { results: ArrayLike<ResultadoVoz> };
type EventoErrorVoz = Event & { error: string };
type ReconocedorVoz = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: EventoResultadoVoz) => void) | null;
  onerror: ((event: EventoErrorVoz) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};
type ConstructorReconocedor = new () => ReconocedorVoz;
type VentanaConReconocimiento = Window & {
  SpeechRecognition?: ConstructorReconocedor;
  webkitSpeechRecognition?: ConstructorReconocedor;
};

function Traducir() {
  const { idioma, t } = useIdioma();
  const idiomaInicial: CodigoIdioma = idioma === "zh" ? "es" : idioma;
  const [origen, setOrigen] = useState<CodigoIdioma>(idiomaInicial);
  const [destino, setDestino] = useState<CodigoIdioma>(idiomaInicial === "es" ? "en" : "es");
  const [texto, setTexto] = useState("");
  const [resultado, setResultado] = useState("");
  const [escuchando, setEscuchando] = useState(false);
  const [traduciendo, setTraduciendo] = useState(false);
  const [error, setError] = useState("");
  const reconocedorRef = useRef<ReconocedorVoz | null>(null);
  const textoVozRef = useRef("");

  useEffect(
    () => () => {
      const reconocedor = reconocedorRef.current;
      if (reconocedor) {
        reconocedor.onresult = null;
        reconocedor.onerror = null;
        reconocedor.onend = null;
        reconocedor.stop();
      }
      window.speechSynthesis?.cancel();
    },
    [],
  );

  function hablarTexto(frase: string, codigoIdioma: CodigoIdioma) {
    if (!("speechSynthesis" in window)) {
      setError(t("traducir.noTts"));
      return;
    }

    window.speechSynthesis.cancel();
    const voz = new SpeechSynthesisUtterance(frase);
    voz.lang = IDIOMAS_TRADUCCION.find((item) => item.codigo === codigoIdioma)?.voz ?? "es-CL";
    voz.onerror = () => setError(t("traducir.errorTts"));
    window.speechSynthesis.speak(voz);
  }

  async function traducirFrase(frase: string, idiomaOrigen = origen, idiomaDestino = destino) {
    const fraseLimpia = frase.trim();
    if (!fraseLimpia || idiomaOrigen === idiomaDestino) return;

    setError("");
    setTraduciendo(true);
    try {
      const traduccion = await traducirTexto({
        data: { texto: fraseLimpia, origen: idiomaOrigen, destino: idiomaDestino },
      });
      setResultado(traduccion);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t("traducir.error"));
    } finally {
      setTraduciendo(false);
    }
  }

  function iniciarVoz() {
    const ventana = window as VentanaConReconocimiento;
    const Constructor = ventana.SpeechRecognition ?? ventana.webkitSpeechRecognition;
    if (!Constructor) {
      setError(t("traducir.noVoz"));
      return;
    }

    const reconocedor = new Constructor();
    reconocedor.lang = IDIOMAS_TRADUCCION.find((item) => item.codigo === origen)?.voz ?? "es-CL";
    reconocedor.continuous = false;
    reconocedor.interimResults = true;
    textoVozRef.current = "";
    reconocedor.onresult = (event) => {
      textoVozRef.current = Array.from(event.results)
        .map((resultadoVoz) => resultadoVoz[0]?.transcript ?? "")
        .join("")
        .trim()
        .slice(0, 800);
      setTexto(textoVozRef.current);
      setResultado("");
      if (textoVozRef.current.length === 800) reconocedorRef.current?.stop();
    };
    reconocedor.onerror = (event) => {
      setError(event.error === "not-allowed" ? t("traducir.permiso") : t("traducir.errorVoz"));
    };
    reconocedor.onend = () => {
      const frase = textoVozRef.current;
      reconocedorRef.current = null;
      setEscuchando(false);
      if (!frase) setError(t("traducir.sinVoz"));
    };

    setError("");
    setResultado("");
    setTexto("");
    reconocedorRef.current = reconocedor;
    setEscuchando(true);
    try {
      reconocedor.start();
    } catch {
      reconocedorRef.current = null;
      setEscuchando(false);
      setError(t("traducir.errorVoz"));
    }
  }

  function cambiarOrigen(valor: CodigoIdioma) {
    setOrigen(valor);
    setResultado("");
    setError("");
    if (valor === destino) setDestino(origen);
  }

  function cambiarDestino(valor: CodigoIdioma) {
    setDestino(valor);
    setResultado("");
    setError("");
    if (valor === origen) setOrigen(destino);
  }

  function intercambiarIdiomas() {
    setOrigen(destino);
    setDestino(origen);
    setResultado("");
    setError("");
  }

  return (
    <main>
      <PageHero
        eyebrow={t("traducir.eyebrow")}
        title={t("traducir.titulo")}
        text={t("traducir.descripcion")}
      />
      <section className="mx-auto max-w-3xl px-5 py-12">
        <div className="rounded-3xl bg-card p-6 shadow-soft ring-1 ring-border md:p-8">
          <div className="grid gap-4 sm:grid-cols-[1fr_auto_1fr] sm:items-end">
            <label className="grid gap-2 text-sm font-medium">
              {t("traducir.origen")}
              <select
                value={origen}
                onChange={(event) => cambiarOrigen(event.target.value as CodigoIdioma)}
                disabled={escuchando || traduciendo}
                className="h-11 rounded-xl border border-input bg-background px-3"
              >
                {IDIOMAS_TRADUCCION.map((item) => (
                  <option key={item.codigo} value={item.codigo}>
                    {item.nombre}
                  </option>
                ))}
              </select>
            </label>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={intercambiarIdiomas}
              disabled={escuchando || traduciendo}
              aria-label={t("traducir.intercambiar")}
              title={t("traducir.intercambiar")}
              className="mx-auto"
            >
              <ArrowRightLeft className="size-5" />
            </Button>
            <label className="grid gap-2 text-sm font-medium">
              {t("traducir.destino")}
              <select
                value={destino}
                onChange={(event) => cambiarDestino(event.target.value as CodigoIdioma)}
                disabled={escuchando || traduciendo}
                className="h-11 rounded-xl border border-input bg-background px-3"
              >
                {IDIOMAS_TRADUCCION.map((item) => (
                  <option key={item.codigo} value={item.codigo}>
                    {item.nombre}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="mt-6 grid gap-2 text-sm font-medium">
            {t("traducir.tuFrase")}
            <textarea
              value={texto}
              onChange={(event) => {
                setTexto(event.target.value);
                setResultado("");
                setError("");
              }}
              maxLength={800}
              rows={3}
              disabled={escuchando || traduciendo}
              placeholder={t("traducir.placeholder")}
              className="resize-y rounded-2xl border border-input bg-background p-4 text-base font-normal outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
            />
          </label>
          <div className="mt-2 text-right text-xs text-muted-foreground">{texto.length}/800</div>
          <div className="mt-3 flex flex-wrap gap-3">
            <Button
              type="button"
              onClick={escuchando ? () => reconocedorRef.current?.stop() : iniciarVoz}
              disabled={traduciendo}
              className="min-h-12 flex-1 rounded-full bg-primary px-6 text-primary-foreground hover:bg-primary/90 sm:flex-none"
            >
              {escuchando ? <MicOff className="mr-2 size-4" /> : <Mic className="mr-2 size-4" />}
              {escuchando ? t("traducir.detener") : t("traducir.hablar")}
            </Button>
            <Button
              type="button"
              onClick={() => void traducirFrase(texto)}
              disabled={!texto.trim() || traduciendo || escuchando || origen === destino}
              className="min-h-12 flex-1 rounded-full bg-primary px-6 text-primary-foreground hover:bg-primary/90 sm:flex-none"
            >
              {traduciendo ? (
                <LoaderCircle className="mr-2 size-4 animate-spin" />
              ) : (
                <Languages className="mr-2 size-4" />
              )}
              {traduciendo ? t("traducir.procesando") : t("traducir.traducir")}
            </Button>
          </div>

          <section aria-live="polite" className="mt-6">
            <div className="mb-2 flex flex-col gap-2 text-sm font-medium sm:flex-row sm:items-center sm:justify-between sm:gap-3">
              <label htmlFor="texto-traducido" className="min-w-0">
                {t("traducir.resultado")} ·{" "}
                {IDIOMAS_TRADUCCION.find((item) => item.codigo === destino)?.nombre}
              </label>
              <Button
                type="button"
                variant="outline"
                onClick={() => hablarTexto(resultado, destino)}
                disabled={!resultado || traduciendo}
                className="w-fit max-w-full rounded-full"
              >
                <Volume2 className="mr-2 size-4" />
                {t("traducir.escuchar")}
              </Button>
            </div>
            <textarea
              id="texto-traducido"
              value={resultado}
              readOnly
              rows={3}
              className="w-full resize-y rounded-2xl border border-input bg-background p-4 text-base font-normal outline-none"
            />
          </section>

          {error && (
            <p
              role="alert"
              className="mt-4 rounded-xl bg-destructive/10 p-3 text-sm text-destructive"
            >
              {error}
            </p>
          )}

          <p className="mt-6 text-xs leading-relaxed text-muted-foreground">
            {t("traducir.privacidad")}
          </p>
        </div>
      </section>
    </main>
  );
}
