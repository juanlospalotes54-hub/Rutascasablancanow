export type Moneda = "USD" | "EUR" | "CNY" | "BRL";
/** Tasas referenciales (CLP por unidad). Valores aproximados para simular. */
export const TASAS: Record<Moneda, number> = { USD: 950, EUR: 1030, CNY: 130, BRL: 180 };

export function aClp(monto: number, moneda: Moneda, tasas = TASAS): number {
  if (!Number.isFinite(monto) || monto < 0) return 0;
  return Math.round(monto * tasas[moneda]);
}
export function desdeClp(clp: number, moneda: Moneda, tasas = TASAS): number {
  if (!Number.isFinite(clp) || clp < 0) return 0;
  return Math.round((clp / tasas[moneda]) * 100) / 100;
}

/** Tarifa referencial de taxi: bajada de bandera + valor por km. */
export const TAXI = { bandera: 450, porKm: 1300 };
export function tarifaTaxi(km: number): number {
  if (!Number.isFinite(km) || km <= 0) return 0;
  return Math.round((TAXI.bandera + km * TAXI.porKm) / 100) * 100;
}

export type Viaje = { id: string; clp: number; km?: number };
export const VIAJES: Viaje[] = [
  { id: "micro", clp: 800 },
  { id: "colectivo", clp: 1200 },
  { id: "busValpo", clp: 2500 },
  { id: "busStgo", clp: 4000 },
  { id: "taxiCentro", clp: tarifaTaxi(4), km: 4 },
  { id: "taxiQuintay", clp: tarifaTaxi(30), km: 30 },
];
