import { describe, expect, it } from "vitest";
import { resumirVisitas } from "@/lib/estadisticas";

describe("resumirVisitas", () => {
  it("suma visitantes y calcula la tasa de finalización", () => {
    const r = resumirVisitas([
      {
        ruta_id: "a",
        fecha: "2026-12-01",
        visitantes: 100,
        completadas: 50,
        minutos_promedio: 180,
      },
      {
        ruta_id: "b",
        fecha: "2026-12-01",
        visitantes: 100,
        completadas: 25,
        minutos_promedio: 200,
      },
    ]);
    expect(r.totalVisitantes).toBe(200);
    expect(r.tasa).toBe(37.5);
    expect(r.porDia).toEqual([{ fecha: "12-01", visitantes: 200 }]);
  });
  it("devuelve métricas en cero cuando no hay visitas", () => {
    expect(resumirVisitas([])).toEqual({
      totalVisitantes: 0,
      totalCompletadas: 0,
      minutosPromedio: 0,
      tasa: 0,
      porDia: [],
      porRuta: [],
    });
  });
  it("agrupa las visitas por ruta y promedia su duración", () => {
    const r = resumirVisitas([
      { ruta_id: "a", fecha: "2026-12-01", visitantes: 10, completadas: 4, minutos_promedio: 60 },
      { ruta_id: "a", fecha: "2026-12-02", visitantes: 5, completadas: 3, minutos_promedio: 90 },
      { ruta_id: "b", fecha: "2026-12-02", visitantes: 8, completadas: 2, minutos_promedio: 120 },
    ]);

    expect(r.minutosPromedio).toBe(90);
    expect(r.porRuta).toEqual([
      { ruta_id: "a", visitantes: 15, completadas: 7 },
      { ruta_id: "b", visitantes: 8, completadas: 2 },
    ]);
  });
});
