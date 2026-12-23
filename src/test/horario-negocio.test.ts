import { describe, expect, it } from "vitest";
import {
  crearHorarioNegocio,
  DIAS_HORARIO,
  leerHorarioNegocio,
} from "@/lib/horario-negocio";

describe("horario de negocio", () => {
  it("serializa y vuelve a leer los días y horas seleccionados", () => {
    const horario = crearHorarioNegocio({
      dias: ["lunes", "miercoles", "viernes"],
      apertura: "09:00",
      cierre: "17:30",
    });

    if (horario.error !== null) throw new Error(horario.error);
    expect(horario).toEqual({ valor: "Lun, Mié, Vie · 09:00–17:30", error: null });
    expect(leerHorarioNegocio(horario.valor)).toEqual({
      dias: ["lunes", "miercoles", "viernes"],
      apertura: "09:00",
      cierre: "17:30",
    });
  });

  it("interpreta horarios anteriores sin días como atención diaria", () => {
    expect(leerHorarioNegocio("11:00 - 13:00")).toEqual({
      dias: DIAS_HORARIO.map(({ id }) => id),
      apertura: "11:00",
      cierre: "13:00",
    });
  });

  it("valida días y horas y permite dejar el horario vacío", () => {
    expect(crearHorarioNegocio({ dias: [], apertura: "", cierre: "" })).toEqual({
      valor: "",
      error: null,
    });
    expect(crearHorarioNegocio({ dias: ["lunes"], apertura: "09:00", cierre: "" })).toEqual({
      valor: null,
      error: "incompleto",
    });
    expect(crearHorarioNegocio({ dias: ["lunes"], apertura: "17:00", cierre: "09:00" })).toEqual({
      valor: null,
      error: "rango",
    });
  });
});
