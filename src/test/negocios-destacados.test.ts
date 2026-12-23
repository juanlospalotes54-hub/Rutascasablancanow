import { describe, expect, it } from "vitest";
import {
  MAX_NEGOCIOS_DESTACADOS,
  ordenarNegociosDestacados,
  type ElementoDestacado,
} from "@/lib/negocios-destacados";

function negocio(
  id: string,
  promedio: number | null,
  registrado = true,
  cantidadResenas = 1,
): ElementoDestacado {
  return {
    id,
    nombre: id,
    rubro: "Gastronomía",
    descripcion: "",
    imagen: "",
    promedio,
    cantidadResenas,
    registrado,
    orden: 0,
  };
}

describe("ordenarNegociosDestacados", () => {
  it("muestra primero los negocios con mejor promedio", () => {
    const resultado = ordenarNegociosDestacados([
      negocio("medio", 3.5),
      negocio("mejor", 4.9),
      negocio("bajo", 2.8),
      negocio("sin-calificacion", null),
    ]);

    expect(resultado.map(({ id }) => id)).toEqual(["mejor", "medio", "bajo", "sin-calificacion"]);
  });

  it("usa la cantidad de reseñas como desempate entre promedios iguales", () => {
    const resultado = ordenarNegociosDestacados([
      negocio("pocas-resenas", 4.8, true, 2),
      negocio("muchas-resenas", 4.8, true, 20),
    ]);

    expect(resultado.map(({ id }) => id)).toEqual(["muchas-resenas", "pocas-resenas"]);
  });

  it("limita el feed a seis y prioriza negocios registrados en empates sin reseñas", () => {
    const lista = [
      ...Array.from({ length: 8 }, (_, index) => negocio(`demo-${index}`, null, false)),
      negocio("registrado", null, true),
    ];

    const resultado = ordenarNegociosDestacados(lista);

    expect(resultado).toHaveLength(MAX_NEGOCIOS_DESTACADOS);
    expect(resultado[0]?.id).toBe("registrado");
  });
});
