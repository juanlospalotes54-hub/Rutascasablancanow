export const MAX_NEGOCIO_IMAGES = 5;
export const MAX_NEGOCIO_IMAGE_SIZE = 5 * 1024 * 1024;
export const TIPOS_IMAGEN_NEGOCIO = ["image/jpeg", "image/png", "image/webp"] as const;

export type ErrorImagenNegocio = "maximo" | "tipo" | "tamano";

export function validarImagenesNegocio(
  archivos: readonly Pick<File, "size" | "type">[],
  cantidadActual: number,
): ErrorImagenNegocio | null {
  if (cantidadActual + archivos.length > MAX_NEGOCIO_IMAGES) return "maximo";
  if (archivos.some((archivo) => !TIPOS_IMAGEN_NEGOCIO.some((tipo) => tipo === archivo.type)))
    return "tipo";
  if (archivos.some((archivo) => archivo.size > MAX_NEGOCIO_IMAGE_SIZE)) return "tamano";
  return null;
}

export function extensionImagenNegocio(tipo: string): string {
  if (tipo === "image/jpeg") return "jpg";
  if (tipo === "image/png") return "png";
  if (tipo === "image/webp") return "webp";
  throw new Error("Formato de imagen no compatible");
}
