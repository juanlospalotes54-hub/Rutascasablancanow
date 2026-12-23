import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { verificarRolMunicipal } from "@/integrations/supabase/roles";
import { esAdministradorMunicipal } from "@/hooks/use-auth";
import { useIdioma } from "@/hooks/idioma-context";
import {
  supabaseSolicitudesPrestador,
  type SolicitudPrestador,
} from "@/integrations/supabase/solicitudes-prestador";
import {
  supabaseExtendido,
  type PrestadorPerfil,
} from "@/integrations/supabase/tablas-panel";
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
  ChevronDown,
  ChevronUp,
  CheckCircle,
  ClipboardCheck,
  ClipboardList,
  LayoutDashboard,
  Pencil,
  RefreshCw,
  Search,
  Store,
  Trash2,
  Users,
  XCircle,
} from "lucide-react";

type NegocioAdministrable = NegocioModerable;

function normalizarNombreBusqueda(nombre: string) {
  return nombre.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase();
}

function EtiquetaEstado({ estado }: { estado: string | null }) {
  const { t } = useIdioma();
  const pendiente = estado === "pendiente";
  const aprobada = estado === "aprobada";
  const etiqueta = pendiente
    ? t("pymes.estado.pendiente")
    : aprobada
      ? t("pymes.estado.aprobada")
      : estado === "rechazada"
        ? t("pymes.estado.rechazada")
        : estado || "—";

  return (
    <span
      className={
        "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold " +
        (pendiente
          ? "bg-amber-500/10 text-amber-700"
          : aprobada
            ? "bg-emerald-500/10 text-emerald-700"
            : estado === "rechazada"
              ? "bg-destructive/10 text-destructive"
              : "bg-muted text-muted-foreground")
      }
    >
      {etiqueta}
    </span>
  );
}

function describirErrorOperacion(error: { code?: string; message: string }) {
  const mensaje = error.message.toLowerCase();
  if (
    error.code === "42501" ||
    mensaje.includes("row-level security") ||
    mensaje.includes("permission denied")
  ) {
    return `Permiso denegado por las políticas RLS: ${error.message}`;
  }
  return `[${error.code ?? "Supabase"}] ${error.message}`;
}

export const Route = createFileRoute("/_authenticated/admin")({
  ssr: false,
  beforeLoad: async () => {
    const { data, error: errorUsuario } = await supabase.auth.getUser();
    if (errorUsuario) throw errorUsuario;
    if (!data.user) throw redirect({ to: "/auth" });
    const isAdmin = esAdministradorMunicipal(data.user);
    const { data: hasRole, error: errorRol } = await verificarRolMunicipal(data.user.id);
    const puedeGestionar = !errorRol && hasRole === true;
    if (!puedeGestionar && !isAdmin) throw redirect({ to: "/pymes" });
    return {
      user: data.user,
      puedeGestionar,
      errorRolMunicipal: errorRol ? describirErrorOperacion(errorRol) : null,
    };
  },
  component: AdminPanel,
});

function AdminPanel() {
  const { puedeGestionar, errorRolMunicipal } = Route.useRouteContext();
  const { t } = useIdioma();
  const queryClient = useQueryClient();
  const [negocioEditando, setNegocioEditando] = useState<NegocioAdministrable | null>(null);
  const [datosEdicion, setDatosEdicion] = useState({
    nombre: "",
    rubro: "",
    descripcion: "",
    direccion: "",
    horario: "",
    promocion: "",
    telefono: "",
  });
  const [guardandoEdicion, setGuardandoEdicion] = useState(false);
  const [eliminandoId, setEliminandoId] = useState<string | null>(null);
  const [busquedaPrestador, setBusquedaPrestador] = useState("");
  const [mostrarTodasSolicitudes, setMostrarTodasSolicitudes] = useState(false);
  const [mostrarTodosPerfiles, setMostrarTodosPerfiles] = useState(false);
  const [filtroSolicitudesPrestador, setFiltroSolicitudesPrestador] = useState<
    "todos" | "pendiente" | "aprobada" | "rechazada"
  >("todos");
  const [filtroPerfilesPrestador, setFiltroPerfilesPrestador] = useState<
    "todos" | "pendiente" | "aprobada" | "rechazada"
  >("todos");
  const [filtroNegocios, setFiltroNegocios] = useState<
    "todos" | "pendiente" | "aprobada" | "rechazada"
  >("todos");

  const solicitudesPrestadores = useQuery<SolicitudPrestador[]>({
    queryKey: ["admin_solicitudes_prestador"],
    queryFn: async () => {
      const { data, error } = await supabaseSolicitudesPrestador
        .from("solicitudes_prestador")
        .select(
          "user_id, nombre, apellido, email, fecha_nacimiento, nacionalidad, telefono, estado, created_at, establecimiento_id",
        )
        .order("created_at", { ascending: false });
      if (error) {
        throw new Error(describirErrorSolicitud(error, "la consulta de solicitudes de prestador"));
      }
      return data ?? [];
    },
    refetchInterval: 15_000,
  });

  const perfilesPrestadores = useQuery<PrestadorPerfil[]>({
    queryKey: ["admin_perfiles_prestador"],
    queryFn: async () => {
      const { data, error } = await supabaseExtendido
        .from("prestadores")
        .select(
          "user_id, email, fecha_nacimiento, nombre, apellido, establecimiento_id, created_at, nacionalidad, estado, telefono",
        )
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
    refetchInterval: 15_000,
  });

  const revisarPrestador = useMutation({
    mutationFn: async ({
      solicitud,
      estado,
    }: {
      solicitud: SolicitudPrestador;
      estado: "aprobada" | "rechazada";
    }) => {
      if (!puedeGestionar) {
        throw new Error("Tu sesión no tiene permiso municipal para modificar solicitudes según RLS.");
      }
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
      const { data: verificada, error: errorVerificacion } = await supabaseSolicitudesPrestador
        .from("solicitudes_prestador")
        .select("user_id, estado")
        .eq("user_id", solicitud.user_id)
        .maybeSingle();
      if (errorVerificacion) throw new Error(describirErrorOperacion(errorVerificacion));
      if (!verificada || verificada.estado !== estado) {
        throw new Error("No se pudo confirmar el nuevo estado de la solicitud del prestador.");
      }
    },
    onSuccess: async (_, { estado }) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["admin_solicitudes_prestador"] }),
        queryClient.invalidateQueries({ queryKey: ["admin_perfiles_prestador"] }),
      ]);
      toast.success(
        estado === "aprobada" ? t("admin.prestadorAprobado") : t("admin.prestadorRechazado"),
      );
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
    refetchInterval: 15_000,
  });

  const revisarNegocio = async (id: string, nombre: string, estado: "aprobada" | "rechazada") => {
    if (!puedeGestionar) {
      toast.error("Tu sesión no tiene permiso municipal para revisar publicaciones según RLS.");
      return;
    }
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
        description: describirErrorOperacion(error),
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
    const resultadoLista = await refetch();
    if (resultadoLista.error) {
      toast.error(`No se pudo confirmar la revisión de "${nombre}".`, {
        description: describirErrorOperacion(resultadoLista.error),
      });
      return;
    }
    const verificado = resultadoLista.data?.find((negocio) => negocio.id === id);
    if (!verificado || verificado.estado !== estado) {
      toast.error(`No se pudo confirmar la revisión de "${nombre}".`);
      return;
    }
    toast.success(`Publicación "${nombre}" ${estado === "aprobada" ? "aprobada" : "rechazada"}.`);
  };

  const abrirEdicion = (negocio: NegocioAdministrable) => {
    setDatosEdicion({
      nombre: negocio.nombre,
      rubro: negocio.rubro,
      descripcion: negocio.descripcion ?? "",
      direccion: negocio.direccion ?? "",
      horario: negocio.horario ?? "",
      promocion: negocio.promocion ?? "",
      telefono: negocio.telefono ?? "",
    });
    setNegocioEditando(negocio);
  };

  const guardarEdicion = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!negocioEditando) return;
    if (!puedeGestionar) {
      toast.error("Tu sesión no tiene permiso municipal para editar publicaciones según RLS.");
      return;
    }
    setGuardandoEdicion(true);
    try {
      const datos = {
        nombre: datosEdicion.nombre.trim(),
        rubro: datosEdicion.rubro.trim(),
        descripcion: datosEdicion.descripcion.trim(),
        direccion: datosEdicion.direccion.trim(),
        horario: datosEdicion.horario.trim(),
        promocion: datosEdicion.promocion.trim(),
        telefono: datosEdicion.telefono.trim(),
      };
      const { data, error } = await supabaseNegocios
        .from("negocios")
        .update(datos)
        .eq("id", negocioEditando.id)
        .select("id")
        .maybeSingle();
      if (error) throw new Error(describirErrorOperacion(error));
      if (!data) throw new Error("No se actualizó ninguna publicación; verifica los permisos RLS.");

      const resultadoLista = await refetch();
      if (resultadoLista.error) {
        throw new Error(`No se pudo verificar la publicación actualizada: ${describirErrorOperacion(resultadoLista.error)}`);
      }
      const verificado = resultadoLista.data?.find((negocio) => negocio.id === data.id);
      if (
        !verificado ||
        verificado.nombre !== datos.nombre ||
        verificado.rubro !== datos.rubro ||
        verificado.descripcion !== datos.descripcion ||
        verificado.direccion !== datos.direccion ||
        verificado.horario !== datos.horario ||
        verificado.promocion !== datos.promocion ||
        verificado.telefono !== datos.telefono
      ) {
        throw new Error("No se pudo confirmar que todos los cambios quedaron guardados.");
      }
      toast.success("Cambios del negocio guardados y verificados.");
      setNegocioEditando(null);
    } catch (error) {
      toast.error("No se pudieron guardar o verificar los cambios.", {
        description: error instanceof Error ? error.message : String(error),
      });
    } finally {
      setGuardandoEdicion(false);
    }
  };

  const eliminarNegocio = async (negocio: NegocioAdministrable) => {
    if (!puedeGestionar) {
      toast.error("Tu sesión no tiene permiso municipal para eliminar publicaciones según RLS.");
      return;
    }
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
      toast.error("No se pudo eliminar el negocio.", {
        description: error ? describirErrorOperacion(error) : "RLS no devolvió una fila eliminada.",
      });
      return;
    }
    const resultadoLista = await refetch();
    if (resultadoLista.error || resultadoLista.data?.some((actual) => actual.id === negocio.id)) {
      setEliminandoId(null);
      toast.error("No se pudo confirmar que la publicación desapareció de la lista.", {
        description: resultadoLista.error
          ? describirErrorOperacion(resultadoLista.error)
          : "La publicación todavía aparece después de actualizar la lista.",
      });
      return;
    }
    const imagenes = negocio.imagenes ?? [];
    if (imagenes.length > 0) {
      const { error: errorImagenes } = await supabase.storage
        .from(BUCKET_IMAGENES_NEGOCIOS)
        .remove(imagenes);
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

  const prestadoresPendientes =
    solicitudesPrestadores.data?.filter((solicitud) => solicitud.estado === "pendiente").length ??
    0;
  const perfilesPrestadoresPendientes =
    perfilesPrestadores.data?.filter((perfil) => perfil.estado === "pendiente").length ?? 0;
  const negociosPendientes = negocios.filter((negocio) => negocio.estado === "pendiente").length;
  const solicitudesPendientesVisible =
    solicitudesPrestadores.isLoading ||
    solicitudesPrestadores.isError
      ? "—"
      : String(prestadoresPendientes);
  const negociosRegistradosVisible =
    cargandoNegocios || errorNegocios ? "—" : String(negocios.length);
  const negociosPendientesVisible =
    cargandoNegocios || errorNegocios ? "—" : String(negociosPendientes);
  const perfilesPrestadoresTotalVisible =
    perfilesPrestadores.isLoading || perfilesPrestadores.isError
      ? "—"
      : String(perfilesPrestadores.data?.length ?? 0);
  const prestadoresVisibles =
    solicitudesPrestadores.data?.filter(
      (solicitud) =>
        filtroSolicitudesPrestador === "todos" ||
        solicitud.estado === filtroSolicitudesPrestador,
    ) ?? [];
  const perfilesPrestadoresVisibles =
    perfilesPrestadores.data?.filter(
      (perfil) => filtroPerfilesPrestador === "todos" || perfil.estado === filtroPerfilesPrestador,
    ) ?? [];
  const solicitudesMostradas = mostrarTodasSolicitudes
    ? prestadoresVisibles
    : prestadoresVisibles.slice(0, 3);
  const perfilesMostrados = mostrarTodosPerfiles
    ? perfilesPrestadoresVisibles
    : perfilesPrestadoresVisibles.slice(0, 3);
  const nombreBuscado = normalizarNombreBusqueda(busquedaPrestador.trim());
  const solicitudesEncontradas =
    nombreBuscado === ""
      ? []
      : (solicitudesPrestadores.data ?? []).filter((solicitud) =>
          normalizarNombreBusqueda(`${solicitud.nombre} ${solicitud.apellido ?? ""}`).includes(
            nombreBuscado,
          ),
        );
  const perfilesEncontrados =
    nombreBuscado === ""
      ? []
      : (perfilesPrestadores.data ?? []).filter((perfil) =>
          normalizarNombreBusqueda(
            `${perfil.nombre ?? ""} ${perfil.apellido ?? ""}`,
          ).includes(nombreBuscado),
        );
  const negociosVisibles = negocios.filter(
    (negocio) => filtroNegocios === "todos" || negocio.estado === filtroNegocios,
  );

  return (
    <main className="min-h-screen bg-background pb-20">
      <div className="mx-auto max-w-7xl px-5 py-8 md:py-12">
        <div className="flex flex-wrap items-end justify-between gap-6 overflow-hidden rounded-[1.75rem] bg-gradient-to-br from-slate-900 via-slate-800 to-[#4a1428] p-6 text-white shadow-lift ring-1 ring-black/10 md:p-8">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-amber-300 backdrop-blur">
              <LayoutDashboard className="size-3.5" /> Administración municipal
            </p>
            <h1 className="mt-4 font-display text-3xl font-semibold tracking-tight text-white md:text-4xl">
              {t("admin.panelTitulo")}
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-white/85 md:text-base">
              {t("admin.panelDescripcion")}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              asChild
              className="rounded-full border-white/40 bg-white/10 text-white shadow-sm backdrop-blur transition hover:border-white/60 hover:bg-white/20 hover:text-white"
            >
              <Link to="/pymes">
                <ArrowLeft className="mr-2 size-4" /> Volver al sitio
              </Link>
            </Button>
          </div>
        </div>
        {errorRolMunicipal && (
          <p role="alert" className="mt-4 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
            No se pudo comprobar el permiso municipal. El panel permanecerá en modo lectura. {errorRolMunicipal}
          </p>
        )}
        {!puedeGestionar && !errorRolMunicipal && (
          <p role="status" className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 text-sm text-amber-900">
            Sesión de solo lectura: las revisiones y eliminaciones requieren el permiso municipal que autoriza RLS.
          </p>
        )}
        <section className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <article className="editorial-card flex items-center gap-4 rounded-2xl p-4">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
              <ClipboardCheck className="size-5" />
            </span>
            <div>
              <p className="text-sm text-muted-foreground">{t("admin.solicitudesPorRevisar")}</p>
              <p className="text-2xl font-semibold tabular-nums">
                {solicitudesPendientesVisible}
              </p>
            </div>
          </article>
          <article className="editorial-card flex items-center gap-4 rounded-2xl p-4">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-amber-500/10 text-amber-700">
              <Store className="size-5" />
            </span>
            <div>
              <p className="text-sm text-muted-foreground">{t("admin.publicacionesPendientes")}</p>
              <p className="text-2xl font-semibold tabular-nums">{negociosPendientesVisible}</p>
            </div>
          </article>
          <article className="editorial-card flex items-center gap-4 rounded-2xl p-4">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-emerald-500/10 text-emerald-700">
              <Building2 className="size-5" />
            </span>
            <div>
              <p className="text-sm text-muted-foreground">{t("admin.negociosRegistrados")}</p>
              <p className="text-2xl font-semibold tabular-nums">{negociosRegistradosVisible}</p>
            </div>
          </article>
          <article className="editorial-card flex items-center gap-4 rounded-2xl p-4">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-sky-500/10 text-sky-700">
              <Users className="size-5" />
            </span>
            <div>
              <p className="text-sm text-muted-foreground">Perfiles de prestadores</p>
              <p className="text-2xl font-semibold tabular-nums">{perfilesPrestadoresTotalVisible}</p>
            </div>
          </article>
        </section>

        <Tabs defaultValue="solicitudes" className="mt-7">
          <TabsList className="grid h-auto w-full grid-cols-2 rounded-2xl border border-border bg-card p-1 shadow-soft sm:inline-flex sm:w-auto">
            <TabsTrigger
              value="solicitudes"
              className="flex-col gap-1 rounded-xl px-2 py-2 text-xs sm:flex-row sm:gap-2 sm:px-4 sm:py-2.5 sm:text-sm"
            >
              <Users className="hidden size-4 sm:block" />
              <span>{t("admin.tabSolicitudes")}</span>
              {!solicitudesPrestadores.isLoading &&
                !solicitudesPrestadores.isError &&
                prestadoresPendientes > 0 && (
                <span className="hidden rounded-full bg-primary px-2 py-0.5 text-xs text-primary-foreground sm:inline-flex">
                  {prestadoresPendientes}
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
            <TabsTrigger
              value="buscar"
              className="flex-col gap-1 rounded-xl px-2 py-2 text-xs sm:flex-row sm:gap-2 sm:px-4 sm:py-2.5 sm:text-sm"
            >
              <Search className="hidden size-4 sm:block" />
              <span>{t("admin.tabBuscarPrestadores")}</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="solicitudes" className="mt-6">
            <section className="space-y-6">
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
                    {solicitudesPrestadores.isLoading || solicitudesPrestadores.isError
                      ? "—"
                      : `${prestadoresPendientes} ${t("admin.pendientes")}`}
                  </span>
                </div>
                <div
                  role="group"
                  aria-label={t("admin.filtrosNegocios")}
                  className="mt-4 flex flex-wrap gap-2"
                >
                  {(
                    [
                      [
                        "todos",
                        t("admin.filtroTodos"),
                        solicitudesPrestadores.isLoading || solicitudesPrestadores.isError
                          ? "—"
                          : solicitudesPrestadores.data?.length ?? 0,
                      ],
                      [
                        "pendiente",
                        t("admin.filtroPendientes"),
                        solicitudesPrestadores.isLoading || solicitudesPrestadores.isError
                          ? "—"
                          : prestadoresPendientes,
                      ],
                      [
                        "aprobada",
                        t("admin.filtroAprobadas"),
                        solicitudesPrestadores.isLoading || solicitudesPrestadores.isError
                          ? "—"
                          : solicitudesPrestadores.data?.filter((item) => item.estado === "aprobada").length ?? 0,
                      ],
                      [
                        "rechazada",
                        t("admin.filtroRechazadas"),
                        solicitudesPrestadores.isLoading || solicitudesPrestadores.isError
                          ? "—"
                          : solicitudesPrestadores.data?.filter((item) => item.estado === "rechazada").length ?? 0,
                      ],
                    ] as const
                  ).map(([filtro, etiqueta, cantidad]) => (
                    <Button
                      key={filtro}
                      type="button"
                      size="sm"
                      variant={filtroSolicitudesPrestador === filtro ? "secondary" : "ghost"}
                      aria-pressed={filtroSolicitudesPrestador === filtro}
                      onClick={() => {
                        setFiltroSolicitudesPrestador(filtro);
                        setMostrarTodasSolicitudes(false);
                      }}
                      className="rounded-full"
                    >
                      {etiqueta} <span className="ml-1 tabular-nums">{cantidad}</span>
                    </Button>
                  ))}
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
                        : t("admin.sinSolicitudesFiltro")}
                    </p>
                  )}
                {!solicitudesPrestadores.isError && prestadoresVisibles.length > 0 && (
                  <div id="lista-solicitudes-prestador" className="mt-4 space-y-2">
                    {solicitudesMostradas.map((solicitud) => {
                      const negociosDelSolicitante = negocios.filter(
                        (negocio) => negocio.user_id === solicitud.user_id,
                      );
                      const negocioAsociado =
                        negociosDelSolicitante.length === 1 ? negociosDelSolicitante[0] : null;

                      return (
                        <article
                          key={solicitud.user_id}
                          className="editorial-card flex flex-col gap-3 rounded-xl p-3 sm:flex-row sm:items-center sm:justify-between"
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
                              <span>{t("pymes.telefono")}: {solicitud.telefono || "—"}</span>
                              <span>{t("auth.nacionalidad")}: {solicitud.nacionalidad || "—"}</span>
                              <span>
                                {t("admin.fechaRegistro")}:{" "}
                                {new Date(solicitud.created_at).toLocaleDateString("es-CL")}
                              </span>
                              {solicitud.establecimiento_id && (
                                <span>Establecimiento: {solicitud.establecimiento_id}</span>
                              )}
                            </div>
                            <p
                              className={
                                "mt-1 text-xs " +
                                (negocioAsociado ? "text-emerald-700" : "text-amber-700")
                              }
                            >
                              {errorNegocios
                                ? t("admin.errorCargaNegocios")
                                : negocioAsociado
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
                                disabled={!puedeGestionar || revisarPrestador.isPending}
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
                                disabled={!puedeGestionar || revisarPrestador.isPending}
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
                {!solicitudesPrestadores.isLoading &&
                  !solicitudesPrestadores.isError &&
                  prestadoresVisibles.length > 3 && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="mt-3 rounded-full"
                      aria-expanded={mostrarTodasSolicitudes}
                      aria-controls="lista-solicitudes-prestador"
                      onClick={() => setMostrarTodasSolicitudes((mostrar) => !mostrar)}
                    >
                      {mostrarTodasSolicitudes ? (
                        <>
                          <ChevronUp className="mr-2 size-4" />
                          {t("admin.mostrarMenos")}
                        </>
                      ) : (
                        <>
                          <ChevronDown className="mr-2 size-4" />
                          {t("admin.mostrarTodos")} ({prestadoresVisibles.length})
                        </>
                      )}
                    </Button>
                  )}
              </div>
              <div className="border-t border-border pt-4">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <h3 className="font-display text-lg font-semibold">Perfiles de prestadores</h3>
                    <p className="text-sm text-muted-foreground">
                      Perfiles existentes de public.prestadores, separados de las solicitudes.
                    </p>
                  </div>
                  <span className="text-sm text-muted-foreground">
                    {perfilesPrestadores.isLoading || perfilesPrestadores.isError
                      ? "—"
                      : `${perfilesPrestadores.data?.length ?? 0} perfiles · ${perfilesPrestadoresPendientes} pendientes`}
                  </span>
                </div>
                <div
                  role="group"
                  aria-label="Filtros de perfiles de prestadores"
                  className="mt-4 flex flex-wrap gap-2"
                >
                  {(
                    [
                      [
                        "todos",
                        t("admin.filtroTodos"),
                        perfilesPrestadores.isLoading || perfilesPrestadores.isError
                          ? "—"
                          : perfilesPrestadores.data?.length ?? 0,
                      ],
                      [
                        "pendiente",
                        t("admin.filtroPendientes"),
                        perfilesPrestadores.isLoading || perfilesPrestadores.isError
                          ? "—"
                          : perfilesPrestadoresPendientes,
                      ],
                      [
                        "aprobada",
                        t("admin.filtroAprobadas"),
                        perfilesPrestadores.isLoading || perfilesPrestadores.isError
                          ? "—"
                          : perfilesPrestadores.data?.filter((perfil) => perfil.estado === "aprobada").length ?? 0,
                      ],
                      [
                        "rechazada",
                        t("admin.filtroRechazadas"),
                        perfilesPrestadores.isLoading || perfilesPrestadores.isError
                          ? "—"
                          : perfilesPrestadores.data?.filter((perfil) => perfil.estado === "rechazada").length ?? 0,
                      ],
                    ] as const
                  ).map(([filtro, etiqueta, cantidad]) => (
                    <Button
                      key={filtro}
                      type="button"
                      size="sm"
                      variant={filtroPerfilesPrestador === filtro ? "secondary" : "ghost"}
                      aria-pressed={filtroPerfilesPrestador === filtro}
                      onClick={() => {
                        setFiltroPerfilesPrestador(filtro);
                        setMostrarTodosPerfiles(false);
                      }}
                      className="rounded-full"
                    >
                      {etiqueta} <span className="ml-1 tabular-nums">{cantidad}</span>
                    </Button>
                  ))}
                </div>
                {perfilesPrestadores.isLoading && (
                  <p className="mt-4 text-sm text-muted-foreground">Cargando perfiles…</p>
                )}
                {perfilesPrestadores.isError && (
                  <p role="alert" className="mt-4 text-sm text-destructive">
                    No se pudieron cargar los perfiles de prestadores: {perfilesPrestadores.error.message}
                  </p>
                )}
                {!perfilesPrestadores.isLoading &&
                  !perfilesPrestadores.isError &&
                  perfilesPrestadoresVisibles.length === 0 && (
                    <p className="mt-4 rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground">
                      {(perfilesPrestadores.data?.length ?? 0) === 0
                        ? "No hay perfiles de prestadores."
                        : "No hay perfiles en este estado."}
                    </p>
                  )}
                {!perfilesPrestadores.isError && perfilesPrestadoresVisibles.length > 0 && (
                  <div id="lista-perfiles-prestador" className="mt-4 space-y-2">
                    {perfilesMostrados.map((perfil) => (
                      <article key={perfil.user_id} className="editorial-card rounded-xl p-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="font-semibold">
                            {[perfil.nombre, perfil.apellido].filter(Boolean).join(" ") || "Sin nombre"}
                          </h4>
                          <EtiquetaEstado estado={perfil.estado} />
                        </div>
                        <p className="mt-1 break-all text-sm text-muted-foreground">{perfil.email || "Sin correo"}</p>
                        <dl className="mt-2 grid gap-x-4 gap-y-1 text-xs sm:grid-cols-4">
                          <div><dt className="text-muted-foreground">{t("pymes.fechaNacimiento")}</dt><dd>{perfil.fecha_nacimiento || "—"}</dd></div>
                          <div><dt className="text-muted-foreground">{t("pymes.telefono")}</dt><dd>{perfil.telefono || "—"}</dd></div>
                          <div><dt className="text-muted-foreground">{t("auth.nacionalidad")}</dt><dd>{perfil.nacionalidad || "—"}</dd></div>
                          <div><dt className="text-muted-foreground">{t("admin.fechaRegistro")}</dt><dd>{perfil.created_at ? new Date(perfil.created_at).toLocaleDateString("es-CL") : "—"}</dd></div>
                          <div><dt className="text-muted-foreground">Establecimiento</dt><dd>{perfil.establecimiento_id || "—"}</dd></div>
                          <div className="sm:col-span-3"><dt className="text-muted-foreground">ID usuario</dt><dd className="break-all">{perfil.user_id}</dd></div>
                        </dl>
                      </article>
                    ))}
                  </div>
                )}
                {!perfilesPrestadores.isLoading &&
                  !perfilesPrestadores.isError &&
                  perfilesPrestadoresVisibles.length > 3 && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="mt-3 rounded-full"
                      aria-expanded={mostrarTodosPerfiles}
                      aria-controls="lista-perfiles-prestador"
                      onClick={() => setMostrarTodosPerfiles((mostrar) => !mostrar)}
                    >
                      {mostrarTodosPerfiles ? (
                        <>
                          <ChevronUp className="mr-2 size-4" />
                          {t("admin.mostrarMenos")}
                        </>
                      ) : (
                        <>
                          <ChevronDown className="mr-2 size-4" />
                          {t("admin.mostrarTodos")} ({perfilesPrestadoresVisibles.length})
                        </>
                      )}
                    </Button>
                  )}
              </div>
            </section>
          </TabsContent>

          <TabsContent value="buscar" className="mt-6">
            <section className="space-y-5">
              <div>
                <h2 className="font-display text-2xl font-semibold">
                  {t("admin.buscarPorNombre")}
                </h2>
                <div className="relative mt-3 max-w-xl">
                  <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="buscar-prestador"
                    type="search"
                    value={busquedaPrestador}
                    onChange={(event) => setBusquedaPrestador(event.target.value)}
                    placeholder={t("admin.buscarPlaceholder")}
                    aria-label={t("admin.buscarPorNombre")}
                    className="pl-9"
                  />
                </div>
              </div>

              {busquedaPrestador.trim() !== "" && (
                <div className="grid gap-6 lg:grid-cols-2">
                  <section className="space-y-3">
                    <h3 className="font-display text-lg font-semibold">
                      {t("admin.solicitudesPrestadores")} ({solicitudesEncontradas.length})
                    </h3>
                    {solicitudesPrestadores.isLoading && (
                      <p className="text-sm text-muted-foreground">
                        {t("admin.cargandoSolicitudesPrestadores")}
                      </p>
                    )}
                    {solicitudesPrestadores.isError && (
                      <p role="alert" className="text-sm text-destructive">
                        {t("admin.errorSolicitudesPrestadores")} {solicitudesPrestadores.error.message}
                      </p>
                    )}
                    {!solicitudesPrestadores.isLoading &&
                      !solicitudesPrestadores.isError &&
                      solicitudesEncontradas.map((solicitud) => (
                        <article
                          key={solicitud.user_id}
                          className="editorial-card flex flex-wrap items-center justify-between gap-3 rounded-xl p-3"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <h4 className="font-semibold">
                                {solicitud.nombre} {solicitud.apellido ?? ""}
                              </h4>
                              <EtiquetaEstado estado={solicitud.estado} />
                            </div>
                            <p className="break-all text-sm text-muted-foreground">
                              {solicitud.email}
                            </p>
                            <p className="mt-1 text-xs text-muted-foreground">
                              {t("pymes.telefono")}: {solicitud.telefono || "—"} ·{" "}
                              {t("auth.nacionalidad")}: {solicitud.nacionalidad || "—"}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {t("pymes.fechaNacimiento")}: {solicitud.fecha_nacimiento || "—"} ·{" "}
                              {t("admin.fechaRegistro")}:{" "}
                              {new Date(solicitud.created_at).toLocaleDateString("es-CL")} ·{" "}
                              Establecimiento: {solicitud.establecimiento_id || "—"}
                            </p>
                          </div>
                          {solicitud.estado === "pendiente" && (
                            <div className="flex gap-2">
                              <Button
                                type="button"
                                size="sm"
                                disabled={!puedeGestionar || revisarPrestador.isPending}
                                onClick={() =>
                                  revisarPrestador.mutate({ solicitud, estado: "aprobada" })
                                }
                              >
                                {t("moderacion.aprobar")}
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={!puedeGestionar || revisarPrestador.isPending}
                                onClick={() =>
                                  revisarPrestador.mutate({ solicitud, estado: "rechazada" })
                                }
                              >
                                {t("moderacion.rechazar")}
                              </Button>
                            </div>
                          )}
                        </article>
                      ))}
                  </section>

                  <section className="space-y-3">
                    <h3 className="font-display text-lg font-semibold">
                      Perfiles de prestadores ({perfilesEncontrados.length})
                    </h3>
                    {perfilesPrestadores.isLoading && (
                      <p className="text-sm text-muted-foreground">Cargando perfiles…</p>
                    )}
                    {perfilesPrestadores.isError && (
                      <p role="alert" className="text-sm text-destructive">
                        No se pudieron cargar los perfiles: {perfilesPrestadores.error.message}
                      </p>
                    )}
                    {!perfilesPrestadores.isLoading &&
                      !perfilesPrestadores.isError &&
                      perfilesEncontrados.map((perfil) => (
                        <article
                          key={perfil.user_id}
                          className="editorial-card flex flex-wrap items-center justify-between gap-3 rounded-xl p-3"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <h4 className="font-semibold">
                                {[perfil.nombre, perfil.apellido].filter(Boolean).join(" ") ||
                                  "Sin nombre"}
                              </h4>
                              <EtiquetaEstado estado={perfil.estado} />
                            </div>
                            <p className="break-all text-sm text-muted-foreground">
                              {perfil.email || "Sin correo"}
                            </p>
                            <p className="mt-1 text-xs text-muted-foreground">
                              {t("pymes.telefono")}: {perfil.telefono || "—"} ·{" "}
                              {t("auth.nacionalidad")}: {perfil.nacionalidad || "—"}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {t("pymes.fechaNacimiento")}: {perfil.fecha_nacimiento || "—"} ·{" "}
                              {t("admin.fechaRegistro")}:{" "}
                              {perfil.created_at
                                ? new Date(perfil.created_at).toLocaleDateString("es-CL")
                                : "—"}{" "}
                              · Establecimiento: {perfil.establecimiento_id || "—"}
                            </p>
                          </div>
                        </article>
                      ))}
                  </section>

                  {!solicitudesPrestadores.isLoading &&
                    !perfilesPrestadores.isLoading &&
                    !solicitudesPrestadores.isError &&
                    !perfilesPrestadores.isError &&
                    solicitudesEncontradas.length === 0 &&
                    perfilesEncontrados.length === 0 && (
                      <p className="rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground lg:col-span-2">
                        {t("admin.sinResultadosBusqueda")}
                      </p>
                    )}
                </div>
              )}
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
                    [
                      "todos",
                      t("admin.filtroTodos"),
                      cargandoNegocios || errorNegocios ? "—" : negocios.length,
                    ],
                    [
                      "pendiente",
                      t("admin.filtroPendientes"),
                      cargandoNegocios || errorNegocios ? "—" : negociosPendientes,
                    ],
                    [
                      "aprobada",
                      t("admin.filtroAprobadas"),
                      cargandoNegocios || errorNegocios
                        ? "—"
                        : negocios.filter((negocio) => negocio.estado === "aprobada").length,
                    ],
                    [
                      "rechazada",
                      t("admin.filtroRechazadas"),
                      cargandoNegocios || errorNegocios
                        ? "—"
                        : negocios.filter((negocio) => negocio.estado === "rechazada").length,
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
                        <dl className="mt-3 grid gap-x-5 gap-y-2 text-sm sm:grid-cols-2 xl:grid-cols-3">
                          <div><dt className="text-muted-foreground">ID publicación</dt><dd className="break-all">{n.id}</dd></div>
                          <div><dt className="text-muted-foreground">ID prestador</dt><dd className="break-all">{n.user_id}</dd></div>
                          <div><dt className="text-muted-foreground">{t("admin.fechaRegistro")}</dt><dd>{new Date(n.created_at).toLocaleString("es-CL")}</dd></div>
                          <div><dt className="text-muted-foreground">{t("pymes.descripcion")}</dt><dd className="whitespace-pre-wrap">{n.descripcion || "—"}</dd></div>
                          <div><dt className="text-muted-foreground">{t("pymes.direccion")}</dt><dd>{n.direccion || "—"}</dd></div>
                          <div><dt className="text-muted-foreground">{t("pymes.telefono")}</dt><dd>{n.telefono || "—"}</dd></div>
                          <div><dt className="text-muted-foreground">{t("pymes.horario")}</dt><dd>{n.horario || "—"}</dd></div>
                          <div><dt className="text-muted-foreground">{t("pymes.promocion")}</dt><dd>{n.promocion || "—"}</dd></div>
                          <div><dt className="text-muted-foreground">Coordenadas</dt><dd>{n.latitud ?? "—"}, {n.longitud ?? "—"}</dd></div>
                          <div><dt className="text-muted-foreground">Imagen principal</dt><dd className="break-all">{n.imagen_principal || "—"}</dd></div>
                          <div><dt className="text-muted-foreground">Imágenes adicionales</dt><dd className="break-all">{n.imagenes?.length ? n.imagenes.join(", ") : "—"}</dd></div>
                          <div><dt className="text-muted-foreground">Fecha de revisión</dt><dd>{n.fecha_revision ? new Date(n.fecha_revision).toLocaleString("es-CL") : "—"}</dd></div>
                          <div><dt className="text-muted-foreground">Revisado por</dt><dd className="break-all">{n.revisado_por || "—"}</dd></div>
                          <div className="sm:col-span-2 xl:col-span-3"><dt className="text-muted-foreground">Comentario de revisión</dt><dd className="whitespace-pre-wrap">{n.comentario_revision || "—"}</dd></div>
                        </dl>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => abrirEdicion(n)}
                          disabled={!puedeGestionar}
                          className="rounded-full"
                        >
                          <Pencil className="mr-1.5 size-4" /> Editar
                        </Button>
                        {n.estado === "pendiente" && (
                          <>
                            <Button
                              size="sm"
                              onClick={() => void revisarNegocio(n.id, n.nombre, "aprobada")}
                              disabled={!puedeGestionar}
                              className="rounded-full"
                            >
                              <CheckCircle className="mr-1.5 size-4" /> Aprobar
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="rounded-full"
                              disabled={!puedeGestionar}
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
                          disabled={!puedeGestionar || eliminandoId === n.id}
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
            <div className="space-y-2">
              <Label htmlFor="admin-negocio-direccion">{t("pymes.direccion")}</Label>
              <Input
                id="admin-negocio-direccion"
                maxLength={250}
                value={datosEdicion.direccion}
                onChange={(event) =>
                  setDatosEdicion({ ...datosEdicion, direccion: event.target.value })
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
