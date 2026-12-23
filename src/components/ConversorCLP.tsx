import { useState } from "react";
import { Bus, Car, Coins } from "lucide-react";
import { TASAS, VIAJES, aClp, desdeClp, tarifaTaxi, type Moneda } from "@/lib/conversor";
import { useIdioma, type Clave } from "@/hooks/idioma-context";

const clp = (n: number) => "$" + n.toLocaleString("es-CL") + " CLP";
const ext = (n: number, m: Moneda) => {
  const prefijo = m === "USD" ? "US$" : m === "EUR" ? "€" : m === "CNY" ? "¥" : "R$";
  return (
    prefijo + n.toLocaleString("es-CL", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  );
};

export function ConversorCLP() {
  const { t } = useIdioma();
  const [monto, setMonto] = useState("50");
  const [moneda, setMoneda] = useState<Moneda>("USD");
  const [km, setKm] = useState("10");
  const valor = Number(monto.replace(",", "."));
  const kmN = Number(km.replace(",", "."));
  const taxi = tarifaTaxi(kmN);
  return (
    <section className="mx-auto max-w-7xl px-5 py-10 md:py-14">
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="relative isolate overflow-hidden rounded-[1.75rem] bg-primary p-7 text-primary-foreground shadow-lift md:p-9">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-20 -top-24 -z-10 size-72 rounded-full border border-white/10 bg-white/5"
          />
          <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.25em] opacity-80">
            <Coins className="size-4" /> {t("conv.chip")}
          </p>
          <h2 className="mt-2 font-display text-3xl font-semibold md:text-4xl">
            {t("conv.titulo")}
          </h2>
          <p className="mt-2 opacity-85">{t("conv.texto")}</p>
          <div className="mt-6 grid grid-cols-[minmax(0,1fr)_auto] gap-3">
            <label className="min-w-0">
              <span className="text-sm opacity-80">{t("conv.monto")}</span>
              <input
                inputMode="decimal"
                value={monto}
                onChange={(e) => setMonto(e.target.value)}
                className="mt-1 w-full rounded-xl bg-white/15 px-4 py-3 text-2xl font-semibold outline-hidden ring-white/40 focus:ring-2"
              />
            </label>
            <div>
              <span className="text-sm opacity-80">{t("conv.moneda")}</span>
              <div className="mt-1 flex rounded-xl bg-white/15 p-1">
                {(["USD", "EUR", "CNY", "BRL"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMoneda(m)}
                    aria-pressed={moneda === m}
                    className={`rounded-lg px-3 py-2.5 text-sm font-semibold transition ${moneda === m ? "bg-white text-primary" : "hover:bg-white/10"}`}
                  >
                    {m === "USD" ? "US$" : m === "EUR" ? "€" : m === "CNY" ? "¥" : "R$"} {m}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="mt-6 rounded-2xl bg-white/10 p-5">
            <p className="text-sm opacity-80">{t("conv.resultado")}</p>
            <p
              className="mt-1 font-display text-4xl font-semibold md:text-5xl"
              data-testid="resultado-clp"
            >
              {clp(aClp(valor, moneda))}
            </p>
            <p className="mt-2 text-sm opacity-80">
              {t("conv.tasa")}: 1 {moneda} ≈ {clp(TASAS[moneda])}
            </p>
          </div>
          <p className="mt-4 text-xs opacity-70">{t("conv.aviso")}</p>
          <figure className="relative isolate mt-5 h-32 overflow-hidden rounded-2xl bg-primary-foreground/10">
            <img
              src="/images/vino.jpg"
              alt=""
              loading="lazy"
              className="absolute inset-0 -z-10 size-full object-cover"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 -z-10 bg-gradient-to-r from-primary/45 to-transparent"
            />
            <figcaption className="flex h-full items-end p-4 text-sm font-medium text-white">
              {t("mundo.vinedos")}
            </figcaption>
          </figure>
        </div>

        <div className="editorial-card rounded-[1.75rem] p-7 md:p-9">
          <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.25em] text-primary">
            <Bus className="size-4" /> {t("transp.titulo")}
          </p>
          <p className="mt-2 text-muted-foreground">{t("transp.texto")}</p>
          <ul className="mt-5 divide-y divide-border">
            {VIAJES.map((v) => (
              <li
                key={v.id}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3"
              >
                <span className="min-w-0 font-medium">{t(`viaje.${v.id}` as Clave)}</span>
                <span className="text-right">
                  <span className="block font-semibold">{clp(v.clp)}</span>
                  <span className="block text-xs text-muted-foreground">
                    ≈ {ext(desdeClp(v.clp, moneda), moneda)}
                  </span>
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-4 grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3 rounded-2xl bg-secondary/70 p-4">
            <label className="min-w-0">
              <span className="flex items-center gap-1.5 text-sm font-medium">
                <Car className="size-4" /> {t("transp.km")}
              </span>
              <input
                inputMode="decimal"
                value={km}
                onChange={(e) => setKm(e.target.value)}
                className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 outline-hidden focus:ring-2 focus:ring-ring"
              />
            </label>
            <span className="text-right">
              <span className="block text-xs text-muted-foreground">{t("transp.taxi")}</span>
              <span className="block font-semibold" data-testid="taxi-clp">
                {clp(taxi)}
              </span>
              <span className="block text-xs text-muted-foreground">
                ≈ {ext(desdeClp(taxi, moneda), moneda)}
              </span>
            </span>
          </div>
          <p className="mt-4 text-xs text-muted-foreground">{t("transp.aviso")}</p>
        </div>
      </div>
    </section>
  );
}
