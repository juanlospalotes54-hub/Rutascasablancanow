import { useQuery } from "@tanstack/react-query";
import { ClipboardList, RefreshCw, Star } from "lucide-react";
import { supabaseExtendido, type RespuestaEncuesta } from "@/integrations/supabase/tablas-panel";
import { Button } from "@/components/ui/button";
import { useIdioma } from "@/hooks/idioma-context";

type Encuesta = RespuestaEncuesta;

function contarPor<T extends string>(valores: T[]) {
  const conteo = new Map<string, number>();
  for (const valor of valores) conteo.set(valor, (conteo.get(valor) ?? 0) + 1);
  return [...conteo.entries()].sort((a, b) => b[1] - a[1]);
}

function describirErrorEncuesta(error: unknown) {
  if (error instanceof Error) return error.message;
  if (typeof error !== "object" || error === null) {
    return "Verifica que public.encuestas exista y que la política RLS permita leer a municipalidad.";
  }

  const detalles = [
    "message" in error && typeof error.message === "string" ? error.message : null,
    "code" in error && typeof error.code === "string" ? `Código: ${error.code}` : null,
    "details" in error && typeof error.details === "string" ? error.details : null,
    "hint" in error && typeof error.hint === "string" ? error.hint : null,
  ].filter((detalle): detalle is string => detalle !== null);

  return (
    detalles.join(" · ") ||
    "Verifica que public.encuestas exista y que la política RLS permita leer a municipalidad."
  );
}

function BarrasResumen({
  titulo,
  items,
  total,
  mensajeVacio = "Aún no hay respuestas.",
}: {
  titulo: string;
  items: Array<[string, number]>;
  total: number;
  mensajeVacio?: string;
}) {
  return (
    <section className="editorial-card rounded-3xl p-5">
      <h3 className="font-display text-lg font-semibold">{titulo}</h3>
      {items.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">{mensajeVacio}</p>
      ) : (
        <ul className="mt-5 space-y-4">
          {items.map(([label, count]) => (
            <li key={label}>
              <div className="mb-1.5 flex items-center justify-between gap-3 text-sm">
                <span className="truncate">{label}</span>
                <span className="font-semibold tabular-nums">{count}</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-secondary">
                <div
                  className="h-full rounded-full bg-primary transition-[width]"
                  style={{ width: `${total === 0 ? 0 : (count / total) * 100}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function EncuestasPanel() {
  const { t } = useIdioma();
  const encuestas = useQuery({
    queryKey: ["encuestas_stats"],
    queryFn: async () => {
      const { data, error } = await supabaseExtendido
        .from("encuestas")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
    refetchInterval: 30_000,
    refetchOnWindowFocus: true,
  });

  const respuestas = encuestas.data ?? [];
  const totalVisitantes = respuestas.reduce(
    (total, respuesta) => total + (respuesta.cantidad_visitantes ?? 0),
    0,
  );
  const visitantesPorGrupo = Array.from({ length: 30 }, (_, index) => {
    const cantidad = index + 1;
    const cantidadRespuestas = respuestas.filter(
      (respuesta) => respuesta.cantidad_visitantes === cantidad,
    ).length;
    return [`${cantidad} ${cantidad === 1 ? "visitante" : "visitantes"}`, cantidadRespuestas] as [
      string,
      number,
    ];
  })
    .filter(([, cantidadRespuestas]) => cantidadRespuestas > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);
  const promedio =
    respuestas.length > 0
      ? (
          respuestas.reduce((suma, respuesta) => suma + (respuesta.satisfaccion ?? 0), 0) /
          respuestas.length
        ).toFixed(1)
      : "—";
  const nacionalidades = contarPor(
    respuestas.map((respuesta) => respuesta.nacionalidad || "No especificada"),
  );
  const motivos = contarPor(respuestas.map((respuesta) => respuesta.motivo || "No especificado"));
  const rangosEdad = contarPor(respuestas.map((respuesta) => respuesta.rango_edad || "No especificado"));
  const calificaciones = Array.from({ length: 7 }, (_, index) => {
    const puntaje = String(index + 1);
    return [
      `${puntaje} ${puntaje === "1" ? "estrella" : "estrellas"}`,
      respuestas.filter((respuesta) => respuesta.satisfaccion === index + 1).length,
    ] as [string, number];
  });

  return (
    <section className="mt-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-primary">
            Feedback ciudadano
          </p>
          <h2 className="mt-1 flex items-center gap-2 font-display text-2xl font-semibold">
            <ClipboardList className="size-5 text-primary" />
            Encuestas de satisfacción
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Respuestas recibidas y tendencias principales.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void encuestas.refetch()}
          disabled={encuestas.isFetching}
        >
          <RefreshCw className={`mr-2 size-4 ${encuestas.isFetching ? "animate-spin" : ""}`} />
          Actualizar
        </Button>
      </div>

      {encuestas.isLoading && (
        <p className="mt-6 rounded-2xl border border-border p-5 text-sm text-muted-foreground">
          Cargando respuestas…
        </p>
      )}
      {encuestas.isError && (
        <div
          role="alert"
          className="mt-6 rounded-2xl border border-destructive/30 bg-destructive/5 p-5"
        >
          <p className="font-semibold text-destructive">No se pudieron cargar las encuestas.</p>
          <p className="mt-1 break-words text-sm text-muted-foreground">
            {describirErrorEncuesta(encuestas.error)}
          </p>
        </div>
      )}

      {!encuestas.isLoading && !encuestas.isError && respuestas.length === 0 && (
        <div className="mt-6 rounded-2xl border border-dashed border-border bg-card/60 p-6 text-center">
          <ClipboardList className="mx-auto size-8 text-muted-foreground" />
          <p className="mt-2 font-semibold">No hay encuestas visibles para esta cuenta</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Si ya enviaste una, confirma que tu usuario tenga el rol municipalidad en
            public.user_roles y permiso de lectura en RLS.
          </p>
        </div>
      )}

      {!encuestas.isError && respuestas.length > 0 && (
        <>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <article className="rounded-3xl bg-primary p-5 text-primary-foreground shadow-soft">
              <p className="text-sm opacity-85">Respuestas recibidas</p>
              <p className="mt-2 font-display text-4xl font-semibold">{respuestas.length}</p>
            </article>
            <article className="editorial-card rounded-3xl p-5">
              <p className="text-sm text-muted-foreground">Satisfacción promedio</p>
              <p className="mt-2 flex items-center gap-2 font-display text-4xl font-semibold">
                {promedio}
                <span className="text-base font-normal text-muted-foreground">/ 7</span>
                <Star className="size-5 fill-amber-400 text-amber-400" />
              </p>
            </article>
            <article className="editorial-card rounded-3xl p-5">
              <p className="text-sm text-muted-foreground">Procedencia principal</p>
              <p className="mt-2 truncate font-display text-2xl font-semibold">
                {nacionalidades[0]?.[0] ?? "Sin datos"}
              </p>
              {nacionalidades[0] && (
                <p className="mt-1 text-xs text-muted-foreground">
                  {nacionalidades[0][1]} respuestas
                </p>
              )}
            </article>
            <article className="editorial-card rounded-3xl p-5">
              <p className="text-sm text-muted-foreground">Cantidad de visitantes</p>
              <p className="mt-2 font-display text-4xl font-semibold">{totalVisitantes}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Personas declaradas en {respuestas.length} encuestas
              </p>
            </article>
          </div>

          <div className="mt-5 grid gap-5 lg:grid-cols-3">
            <BarrasResumen titulo="Calificación" items={calificaciones} total={respuestas.length} />
            <BarrasResumen titulo="Motivo de visita" items={motivos} total={respuestas.length} />
            <BarrasResumen
              titulo="Nacionalidad"
              items={nacionalidades.slice(0, 6)}
              total={respuestas.length}
            />
          </div>

          <div className="mt-5 grid gap-5 lg:grid-cols-2">
            <BarrasResumen
              titulo={t("encuestas.gruposFrecuentes")}
              items={visitantesPorGrupo}
              total={respuestas.length}
              mensajeVacio={t("encuestas.sinDatosCantidad")}
            />
            <BarrasResumen titulo="Rango de edad" items={rangosEdad} total={respuestas.length} />
          </div>

          <section className="mt-5 space-y-3">
            <h3 className="font-display text-lg font-semibold">Respuestas recibidas</h3>
            {respuestas.map((respuesta) => (
              <article key={respuesta.id} className="editorial-card rounded-2xl p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h4 className="font-semibold">{respuesta.nombre || "Sin nombre"}</h4>
                    <p className="break-all text-sm text-muted-foreground">
                      {respuesta.email || "Sin correo"}
                    </p>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {respuesta.created_at
                      ? new Date(respuesta.created_at).toLocaleString("es-CL")
                      : "Fecha no disponible"}
                  </p>
                </div>
                <dl className="mt-3 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2 lg:grid-cols-3">
                  <div><dt className="text-muted-foreground">Satisfacción</dt><dd>{respuesta.satisfaccion ?? "—"}/7</dd></div>
                  <div><dt className="text-muted-foreground">Visitantes</dt><dd>{respuesta.cantidad_visitantes ?? "—"}</dd></div>
                  <div><dt className="text-muted-foreground">Motivo</dt><dd>{respuesta.motivo || "—"}</dd></div>
                  <div><dt className="text-muted-foreground">Rango de edad</dt><dd>{respuesta.rango_edad || "—"}</dd></div>
                  <div><dt className="text-muted-foreground">Nacionalidad</dt><dd>{respuesta.nacionalidad || "—"}</dd></div>
                </dl>
                {respuesta.comentario && (
                  <p className="mt-3 whitespace-pre-wrap border-t border-border pt-3 text-sm">
                    {respuesta.comentario}
                  </p>
                )}
              </article>
            ))}
          </section>
        </>
      )}
    </section>
  );
}
