import { describe, expect, it } from "vitest";
import { distanciaKm } from "@/data/turismo";

describe("distanciaKm", () => {
  it("mide la distancia Casablanca – Quintay (~30 km)", () => {
    const d = distanciaKm([-33.3197, -71.4096], [-33.1925, -71.6975]);
    expect(d).toBeGreaterThan(28);
    expect(d).toBeLessThan(32);
  });
  it("devuelve cero entre coordenadas idénticas y es simétrica", () => {
    const origen: [number, number] = [-33.3197, -71.4096];
    const destino: [number, number] = [-33.1925, -71.6975];

    expect(distanciaKm(origen, origen)).toBe(0);
    expect(distanciaKm(origen, destino)).toBeCloseTo(distanciaKm(destino, origen), 10);
  });
});
