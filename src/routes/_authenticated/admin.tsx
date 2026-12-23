import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { useIdioma } from "@/hooks/idioma-context";
import {
  supabaseSolicitudesPrestador,
  type SolicitudPrestador,
} from "@/integrations/supabase/solicitudes-prestador";
import {
  supabaseSolicitudesCuenta,
  type SolicitudCuenta,
} from "@/integrations/supabase/solicitudes-cuenta";
import { EncuestasPanel } from "@/components/EncuestasPanel";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  BUCKET_IMAGENES_NEGOCIOS,
  supabaseNegocios,
  type NegocioModerable,
} from "@/integrations/supabase/negocios-moderacion";
import { describirErrorSolicitud } from "@/lib/solicitud-prestador";
import {
  ArrowLeft,
  Building2,
  CheckCircle,
  ClipboardCheck,
  ClipboardList,
  LayoutDashboard,
  Pencil,
  RefreshCw,
  Store,
  Trash2,
  Users,
  XCircle,
} from "lucide-react";

type NegocioAdministrable = NegocioModerable;

function EtiquetaEstado({ estado }: { estado: string | null }) {
  const { t } = useIdioma();
  const pendiente = estado === "pendiente";
  const aprobada = estado === "aprobada";
  const etiqueta = pendiente
    ? t("pymes.estado.pendiente")
    : aprobada
      ? t("pymes.estado.aprobada")
      : t("pymes.estado.rechazada");

  return (
    <span
      className={
        "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold " +
        (pendiente
          ? "bg-amber-500/10 text-amber-700"
          : aprobada
            ? "bg-emerald-500/10 text-emerald-700"
            : "bg-destructive/10 text-destructive")
      }
    >
      {etiqueta}
    </span>
  );
}

export const Route = createFileRoute("/_authenticated/admin")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
    const email = data.user.email?.toLowerCase() ?? "";
    const isAdmin = email === "administrador@municipalidad.cl";
    if (!isAdmin) {
      const { data: hasRole } = await supabase.rpc("has_role", {
        _user_id: data.user.id,
        _role: "municipalidad",
      });
      if (!hasRole && !isAdmin) throw redirect({ to: "/pymes" });
    }
    return { user: data.user };
  },
  component: AdminPanel,
});

function AdminPanel() {
  const { t } = useIdioma();
  const queryClient = useQueryClient();
  const [negocioEditando, setNegocioEditando] = useState<NegocioAdministrable | null>(null);
  const [datosEdicion, setDatosEdicion] = useState({
    nombre: "",
    rubro: "",
    descripcion: "",
    horario: "",
    promocion: "",
    telefono: "",
  });
  const [guardandoEdicion, setGuardandoEdicion] = useState(false);
  const [eliminandoId, setEliminandoId] = useState<string | null>(null);
  const [mostrarHistorialCuentas, setMostrarHistorialCuentas] = useState(false);
  const [mostrarHistorialPrestadores, setMostrarHistorialPrestadores] = useState(false);
  const [filtroNegocios, setFiltroNegocios] = useState<
    "todos" | "pendiente" | "aprobada" | "rechazada"
  >("todos");

  const solicitudesPrestadores = useQuery<SolicitudPrestador[]>({
    queryKey: ["admin_solicitudes_prestador"],
    queryFn: async () => {
      const { data, error } = await supabaseSolicitudesPrestador
        .from("solicitudes_prestador")
        .select(
          "user_id, nombre, apellido, email, fecha_nacimiento, estado, created_at, establecimiento_id",
        )
        .order("created_at", { ascending: false });
      if (error) {
        throw new Error(describirErrorSolicitud(error, "la consulta de solicitudes de prestador"));
      }
      return data ?? [];
    },
  });

  const solicitudesCuentas = useQuery<SolicitudCuenta[]>({
    queryKey: ["admin_solicitudes_cuenta"],
    queryFn: async () => {
      const { data, error } = await supabaseSolicitudesCuenta
        .from("solicitudes_cuenta")
        .select("user_id, nombre, email, estado, created_at")
        .order("created_at", { ascending: false });
      if (error) throw new Error(`[${error.code}] ${error.message}`);
      return data ?? [];
    },
  });

  const revisarCuenta = useMutation({
    mutationFn: async ({
      userId,
      estado,
    }: {
      userId: string;
      estado: "aprobada" | "rechazada";
    }) => {
      const { data, error } = await supabaseSolicitudesCuenta
        .from("solicitudes_cuenta")
        .update({ estado })
        .eq("user_id", userId)
        .eq("estado", "pendiente")
        .select("user_id")
        .maybeSingle();
      if (error) throw new Error(`[${error.code}] ${error.message}`);
      if (!data) {
        throw new Error(
          "No se modificó la solicitud pendiente. Verifica las políticas RLS de municipalidad.",
        );
      }
    },
    onSuccess: (_, { estado }) => {
      toast.success(estado === "aprobada" ? t("admin.cuentaAprobada") : t("admin.cuentaRechazada"));
      void queryClient.invalidateQueries({ queryKey: ["admin_solicitudes_cuenta"] });
    },
    onError: (error) =>
      toast.error(t("admin.errorRevisarCuenta"), {
        description: error instanceof Error ? error.message : "Inténtalo nuevamente.",
      }),
  });

  const revisarPrestador = useMutation({
    mutationFn: async ({
      solicitud,
      estado,
    }: {
      solicitud: SolicitudPrestador;
      estado: "aprobada" | "rechazada";
    }) => {
      const { data, error } = await supabaseSolicitudesPrestador
        .from("solicitudes_prestador")
        .update({ estado })
        .eq("user_id", solicitud.user_id)
        .eq("estado", "pendiente")
        .select("user_id")
        .maybeSingle();
      if (error) {
        throw new Error(
          estado === "aprobada"
            ? `Supabase no pudo aprobar la solicitud y revirtió la operación. Verifica los datos personales y que exista exactamente una PYME asociada. ${describirErrorSolicitud(error, "la aprobación")}`
            : describirErrorSolicitud(error, "la actualización de la solicitud"),
        );
      }
      if (!data) {
        throw new Error(
          "No se modificó la solicitud pendiente. Puede que ya haya cambiado de estado o que RLS no permita esta acción.",
        );
      }
    },
    onSuccess: (_, { estado }) => {
      toast.success(
        estado === "aprobada" ? t("admin.prestadorAprobado") : t("admin.prestadorRechazado"),
      );
      void queryClient.invalidateQueries({ queryKey: ["admin_solicitudes_prestador"] });
      void queryClient.invalidateQueries({ queryKey: ["admin_cuentas_operativas"] });
    },
    onError: (error) =>
      toast.error(t("admin.errorRevisarPrestador"), {
        description: error instanceof Error ? error.message : "Inténtalo nuevamente.",
      }),
  });

  const {
    data: negocios = [],
    refetch,
    isLoading: cargandoNegocios,
    isError: errorNegocios,
    error: detalleErrorNegocios,
  } = useQuery<NegocioAdministrable[]>({
    queryKey: ["admin_negocios"],
    queryFn: async () => {
      const { data, error } = await supabaseNegocios
        .from("negocios")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  const revisarNegocio = async (id: string, nombre: string, estado: "aprobada" | "rechazada") => {
    const accion = estado === "aprobada" ? "aprobar" : "rechazar";
    const { data, error } = await supabaseNegocios
      .from("negocios")
      .update({ estado })
      .eq("id", id)
      .eq("estado", "pendiente")
      .select("id")
      .maybeSingle();
    if (error) {
      console.error(`No se pudo ${accion} la publicación`, {
        code: error.code,
        message: error.message,
        details: error.details,
        hint: error.hint,
      });
      toast.error(`No se pudo ${accion} la publicación`, {
        description: `[${error.code}] ${error.message}`,
      });
      return;
    }
    if (!data) {
      toast.error(`No se pudo ${accion} la publicación`, {
        description:
          "La base de datos no modificó una solicitud pendiente. Verifica la política UPDATE de municipalidad en RLS.",
      });
      return;
    }
    toast.success(`Publicación "${nombre}" ${estado === "aprobada" ? "aprobada" : "rechazada"}.`);
    await refetch();
  };

  const abrirEdicion = (negocio: NegocioAdministrable) => {
    setDatosEdicion({
      nombre: negocio.nombre,
      rubro: negocio.rubro,
      descripcion: negocio.descripcion ?? "",
      horario: negocio.horario ?? "",
      promocion: negocio.promocion ?? "",
      telefono: negocio.telefono ?? "",
    });
    setNegocioEditando(negocio);
  };

  const guardarEdicion = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!negocioEditando) return;
    setGuardandoEdicion(true);
    const { data, error } = await supabaseNegocios
      .from("negocios")
      .update({
        nombre: datosEdicion.nombre.trim(),
        rubro: datosEdicion.rubro.trim(),
        descripcion: datosEdicion.descripcion.trim(),
        horario: datosEdicion.horario.trim(),
        promocion: datosEdicion.promocion.trim(),
        telefono: datosEdicion.telefono.trim(),
      })
      .eq("id", negocioEditando.id)
      .select("id")
      .maybeSingle();
    setGuardandoEdicion(false);
    if (error || !data) {
      toast.error(
        error?.message ?? "No se guardaron los cambios. Revisa los permisos RLS de municipalidad.",
      );
      return;
    }
    toast.success("Cambios del negocio guardados.");
    setNegocioEditando(null);
    await refetch();
  };

  const eliminarNegocio = async (negocio: NegocioAdministrable) => {
    if (!confirm(`¿Eliminar permanentemente la publicación "${negocio.nombre}"?`)) return;
    setEliminandoId(negocio.id);
    const { data, error } = await supabaseNegocios
      .from("negocios")
      .delete()
      .eq("id", negocio.id)
      .select("id")
      .maybeSingle();
    if (error || !data) {
      setEliminandoId(null);
      toast.error(error?.message ?? "No se pudo eliminar el negocio. Verifica los permisos.");
      return;
    }
    if (negocio.imagenes.length > 0) {
      const { error: errorImagenes } = await supabase.storage
        .from(BUCKET_IMAGENES_NEGOCIOS)
        .remove(negocio.imagenes);
      if (errorImagenes) {
        console.error(
          "Se eliminó el negocio, pero no se pudieron eliminar todas sus imágenes",
          errorImagenes,
        );
        toast.error("El negocio se eliminó, pero algunas imágenes quedaron en Storage.");
      } else {
        toast.success("Negocio eliminado.");
      }
    } else {
      toast.success("Negocio eliminado.");
    }
    setEliminandoId(null);
    await refetch();
  };

  const cuentasPendientes =
    solicitudesCuentas.data?.filter((solicitud) => solicitud.estado === "pendiente").length ?? 0;
  const prestadoresPendientes =
    solicitudesPrestadores.data?.filter((solicitud) => solicitud.estado === "pendiente").length ??
    0;
  const negociosPendientes = negocios.filter((negocio) => negocio.estado === "pendiente").length;
  const cuentasVisibles =
    solicitudesCuentas.data?.filter(
      (solicitud) => mostrarHistorialCuentas || solicitud.estado === "pendiente",
    ) ?? [];
  const prestadoresVisibles =
    solicitudesPrestadores.data?.filter(
      (solicitud) => mostrarHistorialPrestadores || solicitud.estado === "pendiente",
    ) ?? [];
  const negociosVisibles = negocios.filter(
    (negocio) => filtroNegocios === "todos" || negocio.estado === filtroNegocios,
  );

  return (
    <main className="min-h-screen bg-background pb-20">
      <div className="mx-auto max-w-7xl px-5 py-8 md:py-12">
        <div className="admin-photo-panel flex flex-wrap items-end justify-between gap-6 overflow-hidden rounded-[1.75rem] p-6 text-white shadow-lift md:p-8">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-accent backdrop-blur">
              <LayoutDashboard className="size-3.5" /> Administración municipal
            </p>
            <h1 className="mt-4 font-display text-3xl font-semibold tracking-tight md:text-4xl">
              {t("admin.panelTitulo")}
            </h1>
            <p className="mt-2 max-w-xl text-sm text-white/80 md:text-base">
              {t("admin.panelDescripcion")}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              asChild
              className="rounded-full border-white/40 bg-white/10 text-white backdrop-blur hover:bg-white/20 hover:text-white"
            >
              <Link to="/pymes">
                <ArrowLeft className="mr-2 size-4" /> Volver al sitio
              </Link>
            </Button>
          </div>
        </div>
        <section className="mt-6 grid gap-3 sm:grid-cols-3">
          <article className="editorial-card flex items-center gap-4 rounded-2xl p-4">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
              <ClipboardCheck className="size-5" />
            </span>
            <div>
              <p className="text-sm text-muted-foreground">{t("admin.solicitudesPorRevisar")}</p>
              <p className="text-2xl font-semibold tabular-nums">
                {cuentasPendientes + prestadoresPendientes}
              </p>
            </div>
          </article>
          <article className="editorial-card flex items-center gap-4 rounded-2xl p-4">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-amber-500/10 text-amber-700">
              <Store className="size-5" />
            </span>
            <div>
              <p className="text-sm text-muted-foreground">{t("admin.publicacionesPendientes")}</p>
              <p className="text-2xl font-semibold tabular-nums">{negociosPendientes}</p>
            </div>
          </article>
          <article className="editorial-card flex items-center gap-4 rounded-2xl p-4">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-emerald-500/10 text-emerald-700">
              <Building2 className="size-5" />
            </span>
            <div>
              <p className="text-sm text-muted-foreground">{t("admin.negociosRegistrados")}</p>
              <p className="text-2xl font-semibold tabular-nums">{negocios.length}</p>
            </div>
          </article>
        </section>

        <Tabs defaultValue="solicitudes" className="mt-7">
          <TabsList className="grid h-auto w-full grid-cols-3 rounded-2xl border border-border bg-card p-1 shadow-soft sm:inline-flex sm:w-auto">
            <TabsTrigger
              value="solicitudes"
              className="flex-col gap-1 rounded-xl px-2 py-2 text-xs sm:flex-row sm:gap-2 sm:px-4 sm:py-2.5 sm:text-sm"
            >
              <Users className="hidden size-4 sm:block" />
              <span>{t("admin.tabSolicitudes")}</span>
              {cuentasPendientes + prestadoresPendientes > 0 && (
                <span className="hidden rounded-full bg-primary px-2 py-0.5 text-xs text-primary-foreground sm:inline-flex">
                  {cuentasPendientes + prestadoresPendientes}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger
              value="negocios"
              className="flex-col gap-1 rounded-xl px-2 py-2 text-xs sm:flex-row sm:gap-2 sm:px-4 sm:py-2.5 sm:text-sm"
            >
              <Store className="hidden size-4 sm:block" />
              <span>{t("admin.tabNegocios")}</span>
            </TabsTrigger>
            <TabsTrigger
              value="encuestas"
              className="flex-col gap-1 rounded-xl px-2 py-2 text-xs sm:flex-row sm:gap-2 sm:px-4 sm:py-2.5 sm:text-sm"
            >
              <ClipboardList className="hidden size-4 sm:block" />
              <span>{t("admin.tabEncuestas")}</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="solicitudes" className="mt-6">
            <section className="space-y-8">
              <div>
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <h3 className="font-display text-lg font-semibold">
                      {t("admin.solicitudesCuentas")}
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      {t("admin.solicitudesCuentasDescripcion")}
                    </p>
                  </div>
                  <span className="text-sm text-muted-foreground">
                    {cuentasPendientes} {t("admin.pendientes")}
                  </span>
                  {(solicitudesCuentas.data?.length ?? 0) > cuentasPendientes && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setMostrarHistorialCuentas((mostrar) => !mostrar)}
                    >
                      {mostrarHistorialCuentas
                        ? t("admin.ocultarHistorial")
                        : t("admin.verHistorial")}
                      <span className="ml-1 text-muted-foreground">
                        ({(solicitudesCuentas.data?.length ?? 0) - cuentasPendientes})
                      </span>
                    </Button>
                  )}
                </div>
                {solicitudesCuentas.isLoading && (
                  <p className="mt-4 text-sm text-muted-foreground">
                    {t("admin.cargandoSolicitudesCuentas")}
                  </p>
                )}
                {solicitudesCuentas.isError && (
                  <p role="alert" className="mt-4 text-sm text-destructive">
                    {t("admin.errorSolicitudesCuentas")} {solicitudesCuentas.error.message}
                  </p>
                )}
                {!solicitudesCuentas.isLoading &&
                  !solicitudesCuentas.isError &&
                  cuentasVisibles.length === 0 && (
                    <p className="mt-4 rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground">
                      {(solicitudesCuentas.data?.length ?? 0) === 0
                        ? t("admin.sinSolicitudesCuentas")
                        : t("admin.sinPendientesHistorial")}
                    </p>
                  )}
                {!solicitudesCuentas.isError && cuentasVisibles.length > 0 && (
                  <div className="mt-4 grid gap-3 md:grid-cols-2">
                    {cuentasVisibles.map((solicitud) => (
                      <article
                        key={solicitud.user_id}
                        className="editorial-card flex flex-col gap-4 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h4 className="font-semibold">{solicitud.nombre}</h4>
                            <EtiquetaEstado estado={solicitud.estado} />
                          </div>
                          <p className="mt-1 break-all text-sm text-muted-foreground">
                            {solicitud.email}
                          </p>
                          <p className="mt-2 text-xs text-muted-foreground">
                            {t("admin.fechaRegistro")}:{" "}
                            {new Date(solicitud.created_at).toLocaleDateString("es-CL")}
                          </p>
                        </div>
                        {solicitud.estado === "pendiente" && (
                          <div className="flex shrink-0 gap-2">
                            <Button
                              type="button"
                              size="sm"
                              disabled={revisarCuenta.isPending}
                              onClick={() =>
                                revisarCuenta.mutate({
                                  userId: solicitud.user_id,
                                  estado: "aprobada",
                                })
                              }
                            >
                              <CheckCircle className="mr-1 size-4" />
                              {t("moderacion.aprobar")}
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              disabled={revisarCuenta.isPending}
                              onClick={() =>
                                revisarCuenta.mutate({
                                  userId: solicitud.user_id,
                                  estado: "rechazada",
                                })
                              }
                            >
                              <XCircle className="mr-1 size-4" />
                              {t("moderacion.rechazar")}
                            </Button>
                          </div>
                        )}
                      </article>
                    ))}
                  </div>
                )}
              </div>
              <div>
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <h3 className="font-display text-lg font-semibold">
                      {t("admin.solicitudesPrestadores")}
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      {t("admin.solicitudesPrestadoresDescripcion")}
                    </p>
                  </div>
                  <span className="text-sm text-muted-foreground">
                    {prestadoresPendientes} {t("admin.pendientes")}
                  </span>
                  {(solicitudesPrestadores.data?.length ?? 0) > prestadoresPendientes && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setMostrarHistorialPrestadores((mostrar) => !mostrar)}
                    >
                      {mostrarHistorialPrestadores
                        ? t("admin.ocultarHistorial")
                        : t("admin.verHistorial")}
                      <span className="ml-1 text-muted-foreground">
                        ({(solicitudesPrestadores.data?.length ?? 0) - prestadoresPendientes})
                      </span>
                    </Button>
                  )}
                </div>
                {solicitudesPrestadores.isLoading && (
                  <p className="mt-4 text-sm text-muted-foreground">
                    {t("admin.cargandoSolicitudesPrestadores")}
                  </p>
                )}
                {solicitudesPrestadores.isError && (
                  <p role="alert" className="mt-4 text-sm text-destructive">
                    {t("admin.errorSolicitudesPrestadores")} {solicitudesPrestadores.error.message}
                  </p>
                )}
                {!solicitudesPrestadores.isLoading &&
                  !solicitudesPrestadores.isError &&
                  prestadoresVisibles.length === 0 && (
                    <p className="mt-4 rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground">
                      {(solicitudesPrestadores.data?.length ?? 0) === 0
                        ? t("admin.sinSolicitudesPrestadores")
                        : t("admin.sinPendientesHistorial")}
                    </p>
                  )}
                {!solicitudesPrestadores.isError && prestadoresVisibles.length > 0 && (
                  <div className="mt-4 grid gap-3 md:grid-cols-2">
                    {prestadoresVisibles.map((solicitud) => {
                      const negociosDelSolicitante = negocios.filter(
                        (negocio) => negocio.user_id === solicitud.user_id,
                      );
                      const negocioAsociado =
                        negociosDelSolicitante.length === 1 ? negociosDelSolicitante[0] : null;

                      return (
                        <article
                          key={solicitud.user_id}
                          className="editorial-card flex flex-col gap-4 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <h4 className="font-semibold">
                                {solicitud.nombre} {solicitud.apellido ?? ""}
                              </h4>
                              <EtiquetaEstado estado={solicitud.estado} />
                            </div>
                            <p className="mt-1 break-all text-sm text-muted-foreground">
                              {solicitud.email}
                            </p>
                            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                              <span>
                                {t("pymes.fechaNacimiento")}:{" "}
                                {solicitud.fecha_nacimiento
                                  ? new Date(
                                      `${solicitud.fecha_nacimiento}T00:00:00`,
                                    ).toLocaleDateString("es-CL")
                                  : "Falta"}
                              </span>
                              <span>
                                {t("admin.fechaRegistro")}:{" "}
                                {new Date(solicitud.created_at).toLocaleDateString("es-CL")}
                              </span>
                            </div>
                            <p
                              className={
                                "mt-2 text-sm " +
                                (negocioAsociado ? "text-emerald-700" : "text-amber-700")
                              }
                            >
                              {negocioAsociado
                                ? `${t("pymes.negocioAsociado")}: ${negocioAsociado.nombre} · ${negocioAsociado.rubro}`
                                : cargandoNegocios
                                  ? t("admin.comprobandoNegocio")
                                  : t("admin.negocioNoAsociado")}
                            </p>
                          </div>
                          {solicitud.estado === "pendiente" && (
                            <div className="flex shrink-0 gap-2">
                              <Button
                                type="button"
                                size="sm"
                                disabled={revisarPrestador.isPending}
                                onClick={() =>
                                  revisarPrestador.mutate({ solicitud, estado: "aprobada" })
                                }
                              >
                                <CheckCircle className="mr-1 size-4" />
                                {t("moderacion.aprobar")}
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={revisarPrestador.isPending}
                                onClick={() =>
                                  revisarPrestador.mutate({ solicitud, estado: "rechazada" })
                                }
                              >
                                <XCircle className="mr-1 size-4" />
                                {t("moderacion.rechazar")}
                              </Button>
                            </div>
                          )}
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            </section>
          </TabsContent>

          <TabsContent value="negocios" className="mt-6">
            <section className="space-y-4">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 className="font-display text-2xl font-semibold">{t("admin.tabNegocios")}</h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {t("admin.descripcionNegocios")}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void refetch()}
                  disabled={cargandoNegocios}
                >
                  <RefreshCw className={`mr-2 size-4 ${cargandoNegocios ? "animate-spin" : ""}`} />
                  {t("admin.actualizarNegocios")}
                </Button>
              </div>

              <div
                role="group"
                aria-label={t("admin.filtrosNegocios")}
                className="flex flex-wrap gap-2"
              >
                {(
                  [
                    ["todos", t("admin.filtroTodos"), negocios.length],
                    ["pendiente", t("pymes.estado.pendiente"), negociosPendientes],
                    [
                      "aprobada",
                      t("admin.filtroAprobados"),
                      negocios.filter((negocio) => negocio.estado === "aprobada").length,
                    ],
                    [
                      "rechazada",
                      t("admin.filtroRechazados"),
                      negocios.filter((negocio) => negocio.estado === "rechazada").length,
                    ],
                  ] as const
                ).map(([filtro, etiqueta, cantidad]) => (
                  <Button
                    key={filtro}
                    type="button"
                    size="sm"
                    variant={filtroNegocios === filtro ? "secondary" : "ghost"}
                    aria-pressed={filtroNegocios === filtro}
                    onClick={() => setFiltroNegocios(filtro)}
                    className="rounded-full"
                  >
                    {etiqueta} <span className="ml-1 tabular-nums">{cantidad}</span>
                  </Button>
                ))}
              </div>

              {cargandoNegocios && (
                <p className="rounded-2xl border border-border bg-card p-5 text-sm text-muted-foreground">
                  {t("admin.cargandoNegocios")}
                </p>
              )}
              {errorNegocios && (
                <p
                  role="alert"
                  className="rounded-2xl border border-destructive/30 bg-card p-5 text-sm text-destructive"
                >
                  {t("admin.errorCargaNegocios")}{" "}
                  {detalleErrorNegocios instanceof Error
                    ? detalleErrorNegocios.message
                    : t("admin.errorIntentarNuevamente")}
                </p>
              )}
              {!cargandoNegocios && !errorNegocios && negociosVisibles.length === 0 && (
                <p className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
                  {t("admin.sinNegociosFiltro")}
                </p>
              )}

              {!errorNegocios && negociosVisibles.length > 0 && (
                <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card shadow-soft">
                  {negociosVisibles.map((n) => (
                    <article
                      key={n.id}
                      className="flex flex-col gap-4 p-4 transition-colors hover:bg-muted/20 sm:p-5 lg:flex-row lg:items-center lg:justify-between"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-semibold">{n.nombre}</h3>
                          <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground">
                            {n.rubro}
                          </span>
                          <EtiquetaEstado estado={n.estado} />
                        </div>
                        <p className="mt-2 text-sm text-muted-foreground">
                          {[n.horario, n.promocion ? `Promoción: ${n.promocion}` : null]
                            .filter(Boolean)
                            .join(" · ") || t("admin.sinHorarioPromocion")}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => abrirEdicion(n)}
                          className="rounded-full"
                        >
                          <Pencil className="mr-1.5 size-4" /> Editar
                        </Button>
                        {n.estado === "pendiente" && (
                          <>
                            <Button
                              size="sm"
                              onClick={() => void revisarNegocio(n.id, n.nombre, "aprobada")}
                              className="rounded-full"
                            >
                              <CheckCircle className="mr-1.5 size-4" /> Aprobar
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="rounded-full"
                              onClick={() => {
                                if (confirm(`¿Rechazar la publicación "${n.nombre}"?`)) {
                                  void revisarNegocio(n.id, n.nombre, "rechazada");
                                }
                              }}
                            >
                              <XCircle className="mr-1.5 size-4" /> Rechazar
                            </Button>
                          </>
                        )}
                        <Button
                          size="sm"
                          variant="destructive"
                          className="rounded-full"
                          disabled={eliminandoId === n.id}
                          onClick={() => void eliminarNegocio(n)}
                        >
                          <Trash2 className="mr-1.5 size-4" />
                          {eliminandoId === n.id ? "Eliminando…" : "Eliminar"}
                        </Button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </TabsContent>

          <TabsContent value="encuestas" className="mt-6">
            <EncuestasPanel />
          </TabsContent>
        </Tabs>
      </div>
      <Dialog
        open={negocioEditando !== null}
        onOpenChange={(open) => {
          if (!open && !guardandoEdicion) setNegocioEditando(null);
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Editar publicación</DialogTitle>
            <DialogDescription>Actualiza los datos del negocio seleccionado.</DialogDescription>
          </DialogHeader>
          <form onSubmit={guardarEdicion} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="admin-negocio-nombre">Nombre</Label>
              <Input
                id="admin-negocio-nombre"
                required
                maxLength={100}
                value={datosEdicion.nombre}
                onChange={(event) =>
                  setDatosEdicion({ ...datosEdicion, nombre: event.target.value })
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="admin-negocio-rubro">Rubro</Label>
              <select
                id="admin-negocio-rubro"
                required
                value={datosEdicion.rubro}
                onChange={(event) =>
                  setDatosEdicion({ ...datosEdicion, rubro: event.target.value })
                }
                className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                {["Gastronomía", "Alojamiento", "Cicloturismo", "Artesanía", "Vinos", "Otro"].map(
                  (rubro) => (
                    <option key={rubro} value={rubro}>
                      {rubro}
                    </option>
                  ),
                )}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="admin-negocio-descripcion">Descripción</Label>
              <Textarea
                id="admin-negocio-descripcion"
                maxLength={500}
                value={datosEdicion.descripcion}
                onChange={(event) =>
                  setDatosEdicion({ ...datosEdicion, descripcion: event.target.value })
                }
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="admin-negocio-horario">Horario</Label>
                <Input
                  id="admin-negocio-horario"
                  maxLength={80}
                  value={datosEdicion.horario}
                  onChange={(event) =>
                    setDatosEdicion({ ...datosEdicion, horario: event.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="admin-negocio-promocion">Promoción</Label>
                <Input
                  id="admin-negocio-promocion"
                  maxLength={120}
                  value={datosEdicion.promocion}
                  onChange={(event) =>
                    setDatosEdicion({ ...datosEdicion, promocion: event.target.value })
                  }
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="admin-negocio-telefono">Teléfono</Label>
              <Input
                id="admin-negocio-telefono"
                maxLength={20}
                value={datosEdicion.telefono}
                onChange={(event) =>
                  setDatosEdicion({ ...datosEdicion, telefono: event.target.value })
                }
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={guardandoEdicion}
                onClick={() => setNegocioEditando(null)}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={guardandoEdicion}>
                {guardandoEdicion ? "Guardando…" : "Guardar cambios"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </main>
  );
}
