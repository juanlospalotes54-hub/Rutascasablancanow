import { z } from "zod";

export function esMayorDeEdad(fechaNacimiento: string, hoy = new Date()): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fechaNacimiento)) return false;

  const [anio, mes, dia] = fechaNacimiento.split("-").map(Number);
  if (anio === undefined || mes === undefined || dia === undefined) return false;

  const fecha = new Date(anio, mes - 1, dia);
  if (fecha.getFullYear() !== anio || fecha.getMonth() !== mes - 1 || fecha.getDate() !== dia) {
    return false;
  }

  const hoySinHora = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
  if (fecha > hoySinHora) return false;

  let edad = hoy.getFullYear() - anio;
  if (hoy.getMonth() < mes - 1 || (hoy.getMonth() === mes - 1 && hoy.getDate() < dia)) {
    edad -= 1;
  }
  return edad >= 18;
}

export const esquemaSolicitudPrestador = z.object({
  nombre: z.string().trim().min(2, "Escribe tu nombre").max(100),
  apellido: z.string().trim().min(2, "Escribe tu apellido").max(100),
  email: z.string().trim().email("El correo de tu cuenta no es válido").max(255),
  fecha_nacimiento: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Indica una fecha de nacimiento válida")
    .refine((fechaNacimiento) => esMayorDeEdad(fechaNacimiento), "Debes tener 18 años o más"),
});

export type DatosSolicitudPrestador = z.infer<typeof esquemaSolicitudPrestador>;

export function describirErrorSolicitud(
  error: { code?: string | null; message: string },
  accion: string,
): string {
  if (error.code === "42501" || /row-level security|permission denied/i.test(error.message)) {
    return `Supabase bloqueó ${accion} por permisos RLS. Pide al administrador que revise las políticas para tu cuenta. Detalle: ${error.message}`;
  }
  if (error.code === "23505") {
    return `Ya existe una solicitud para esta cuenta. Actualiza la página e inténtalo nuevamente. Detalle: ${error.message}`;
  }
  return `[${error.code}] ${error.message}`;
}
