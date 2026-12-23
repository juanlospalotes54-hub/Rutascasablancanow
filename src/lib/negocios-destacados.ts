export type ElementoDestacado = {
  id: string;
  nombre: string;
  rubro: string;
  descripcion: string;
  promocion?: string | null;
  imagen: string | null;
  promedio: number | null;
  cantidadResenas: number;
  registrado: boolean;
  orden: number;
};

export const MAX_NEGOCIOS_DESTACADOS = 6;

export function ordenarNegociosDestacados(negocios: ElementoDestacado[]) {
  return [...negocios]
    .sort(
      (a, b) =>
        (b.promedio ?? -1) - (a.promedio ?? -1) ||
        b.cantidadResenas - a.cantidadResenas ||
        Number(b.registrado) - Number(a.registrado) ||
        a.orden - b.orden,
    )
    .slice(0, MAX_NEGOCIOS_DESTACADOS);
}
