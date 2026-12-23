export const DIAS_HORARIO = [
  { id: "lunes", abreviatura: "Lun", clave: "pymes.diaLunes" },
  { id: "martes", abreviatura: "Mar", clave: "pymes.diaMartes" },
  { id: "miercoles", abreviatura: "Mié", clave: "pymes.diaMiercoles" },
  { id: "jueves", abreviatura: "Jue", clave: "pymes.diaJueves" },
  { id: "viernes", abreviatura: "Vie", clave: "pymes.diaViernes" },
  { id: "sabado", abreviatura: "Sáb", clave: "pymes.diaSabado" },
  { id: "domingo", abreviatura: "Dom", clave: "pymes.diaDomingo" },
] as const;

export type DiaHorario = (typeof DIAS_HORARIO)[number]["id"];

export type HorarioNegocio = {
  dias: DiaHorario[];
  apertura: string;
  cierre: string;
};

export type ErrorHorarioNegocio = "incompleto" | "rango";

function normalizar(texto: string): string {
  return texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

export function leerHorarioNegocio(horario: string): HorarioNegocio {
  const normalizado = normalizar(horario);
  const rango = horario.match(/(\d{2}:\d{2})\s*[-–—]\s*(\d{2}:\d{2})/);
  let dias: DiaHorario[] = [];

  if (/\blun(?:es)?\s+a\s+dom(?:ingo)?\b/.test(normalizado)) {
    dias = DIAS_HORARIO.map(({ id }) => id);
  } else if (/\blun(?:es)?\s+a\s+vie(?:rnes)?\b/.test(normalizado)) {
    dias = DIAS_HORARIO.slice(0, 5).map(({ id }) => id);
  } else if (/\bsab(?:ado)?\s+(?:y|a)\s+dom(?:ingo)?\b/.test(normalizado)) {
    dias = DIAS_HORARIO.slice(5).map(({ id }) => id);
  } else {
    dias = DIAS_HORARIO
      .filter(({ abreviatura, id }) =>
        [id, abreviatura].some((nombre) => normalizado.includes(normalizar(nombre))),
      )
      .map(({ id }) => id);
  }

  if (dias.length === 0 && rango) dias = DIAS_HORARIO.map(({ id }) => id);

  return {
    dias,
    apertura: rango?.[1] ?? "",
    cierre: rango?.[2] ?? "",
  };
}

export function crearHorarioNegocio(
  horario: HorarioNegocio,
): { valor: string; error: null } | { valor: null; error: ErrorHorarioNegocio } {
  const tieneDatos = horario.dias.length > 0 || Boolean(horario.apertura || horario.cierre);
  if (!tieneDatos) return { valor: "", error: null };
  if (horario.dias.length === 0 || !horario.apertura || !horario.cierre) {
    return { valor: null, error: "incompleto" };
  }
  if (horario.cierre <= horario.apertura) return { valor: null, error: "rango" };

  const diasOrdenados = DIAS_HORARIO.filter(({ id }) => horario.dias.includes(id));
  const dias = diasOrdenados.map(({ abreviatura }) => abreviatura).join(", ");
  return { valor: `${dias} · ${horario.apertura}–${horario.cierre}`, error: null };
}
