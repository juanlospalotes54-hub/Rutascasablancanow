export type FilaVisita = { ruta_id: string; fecha: string; visitantes: number; completadas: number; minutos_promedio: number };

export function resumirVisitas(filas: FilaVisita[]) {
  const totalVisitantes = filas.reduce((s, f) => s + f.visitantes, 0);
  const totalCompletadas = filas.reduce((s, f) => s + f.completadas, 0);
  const minutosPromedio = filas.length ? filas.reduce((s, f) => s + f.minutos_promedio, 0) / filas.length : 0;
  const tasa = totalVisitantes ? (totalCompletadas / totalVisitantes) * 100 : 0;
  const dia = new Map<string, number>();
  const ruta = new Map<string, { visitantes: number; completadas: number }>();
  for (const f of filas) {
    dia.set(f.fecha, (dia.get(f.fecha) ?? 0) + f.visitantes);
    const r = ruta.get(f.ruta_id) ?? { visitantes: 0, completadas: 0 };
    r.visitantes += f.visitantes;
    r.completadas += f.completadas;
    ruta.set(f.ruta_id, r);
  }
  return {
    totalVisitantes, totalCompletadas, minutosPromedio, tasa,
    porDia: [...dia].sort(([a], [b]) => a.localeCompare(b)).map(([fecha, visitantes]) => ({ fecha: fecha.slice(5), visitantes })),
    porRuta: [...ruta].map(([ruta_id, v]) => ({ ruta_id, ...v })),
  };
}
