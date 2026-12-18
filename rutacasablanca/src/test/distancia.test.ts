import { describe, expect, it } from "vitest";
import { distanciaKm } from "@/data/turismo";

describe("distanciaKm", () => {
  it("mide la distancia Casablanca – Quintay (~30 km)", () => {
    const d = distanciaKm([-33.3197, -71.4096], [-33.1925, -71.6975]);
    expect(d).toBeGreaterThan(28);
    expect(d).toBeLessThan(32);
  });
});
