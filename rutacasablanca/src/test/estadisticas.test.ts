import { describe, expect, it } from "vitest";
import { resumirVisitas } from "@/lib/estadisticas";

describe("resumirVisitas", () => {
  it("suma visitantes y calcula la tasa de finalización", () => {
    const r = resumirVisitas([
      { ruta_id: "a", fecha: "2026-12-01", visitantes: 100, completadas: 50, minutos_promedio: 180 },
      { ruta_id: "b", fecha: "2026-12-01", visitantes: 100, completadas: 25, minutos_promedio: 200 },
    ]);
    expect(r.totalVisitantes).toBe(200);
    expect(r.tasa).toBe(37.5);
    expect(r.porDia).toEqual([{ fecha: "12-01", visitantes: 200 }]);
  });
});
