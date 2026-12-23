import { describe, expect, it } from "vitest";
import {
  describirErrorSolicitud,
  esMayorDeEdad,
  esquemaSolicitudPrestador,
} from "@/lib/solicitud-prestador";

describe("validación de solicitud de prestador", () => {
  const hoy = new Date(2026, 11, 22);

  it("acepta a quien cumple 18 años hoy y rechaza a quien aún no los cumple", () => {
    expect(esMayorDeEdad("2008-12-22", hoy)).toBe(true);
    expect(esMayorDeEdad("2008-12-23", hoy)).toBe(false);
  });

  it("rechaza fechas inexistentes o futuras", () => {
    expect(esMayorDeEdad("2008-02-31", hoy)).toBe(false);
    expect(esMayorDeEdad("2027-01-01", hoy)).toBe(false);
  });

  it("no acepta una solicitud sin apellido, correo válido o mayoría de edad", () => {
    const resultado = esquemaSolicitudPrestador.safeParse({
      nombre: "Ana",
      apellido: " ",
      email: "correo inválido",
      fecha_nacimiento: "2010-01-01",
    });

    expect(resultado.success).toBe(false);
  });

  it("acepta los datos personales completos y válidos", () => {
    const resultado = esquemaSolicitudPrestador.safeParse({
      nombre: "Ana",
      apellido: "Pérez",
      email: "ana@example.com",
      fecha_nacimiento: "2000-05-10",
    });

    expect(resultado.success).toBe(true);
  });

  it("explica los bloqueos RLS sin ocultar el error de Supabase", () => {
    const mensaje = describirErrorSolicitud(
      { code: "42501", message: "row-level security policy violation" },
      "el envío",
    );

    expect(mensaje).toContain("permisos RLS");
    expect(mensaje).toContain("row-level security policy violation");
  });
});
