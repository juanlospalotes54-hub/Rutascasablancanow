import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { Clock, ImagePlus, MapPin, Pencil, Phone, Tag, Trash2, X } from "lucide-react";
import { PageHero } from "@/components/SiteLayout";
import { AvisosEmprende } from "@/components/AvisosEmprende";
import { MapaDireccionNegocio, type PosicionNegocio } from "@/components/MapaDireccionNegocio";
import {
  BUCKET_IMAGENES_NEGOCIOS,
  firmarImagenesNegocio,
  supabaseNegocios,
  type EstadoNegocio,
  type NegocioModerable,
} from "@/integrations/supabase/negocios-moderacion";
import { supabaseSolicitudesPrestador } from "@/integrations/supabase/solicitudes-prestador";
import { supabase } from "@/integrations/supabase/client";
import { extensionImagenNegocio, MAX_NEGOCIO_IMAGES, TIPOS_IMAGEN_NEGOCIO, validarImagenesNegocio } from "@/lib/negocio-images";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useIdioma } from "@/hooks/idioma-context";
import {
  crearHorarioNegocio,
  DIAS_HORARIO,
  leerHorarioNegocio,
  type DiaHorario,
} from "@/lib/horario-negocio";

export const Route = createFileRoute("/pymes")({
  head: () => ({
    meta: [
      { title: "PYMEs · Rutas Casa Blanca" },
      { name: "description", content: "Restaurantes, cabañas, viñas y emprendimientos locales del valle de Casablanca." },
      { property: "og:title", content: "PYMEs del valle" },
      { property: "og:description", content: "Emprendimientos locales de Casablanca." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Pymes,
});

const RUBROS = ["Gastronomía", "Alojamiento", "Cicloturismo", "Artesanía", "Vinos", "Otro"] as const;
const FORMULARIO_VACIO = { nombre: "", rubro: "Gastronomía", descripcion: "", direccion: "", horario: "", promocion: "", telefono: "" };
type ImagenNegocioConUrl = { ruta: string; url: string };
type NegocioConImagenesUrl = NegocioModerable & { imagenesConUrl: ImagenNegocioConUrl[] };
type ResultadoGeocodificacion = { lat: string; lon: string };

function esResultadoGeocodificacion(valor: unknown): valor is ResultadoGeocodificacion {
  return (
    typeof valor === "object" &&
    valor !== null &&
    "lat" in valor &&
    typeof valor.lat === "string" &&
    "lon" in valor &&
    typeof valor.lon === "string"
  );
}

async function geocodificarDireccion(direccion: string): Promise<PosicionNegocio | null> {
  const parametros = new URLSearchParams({
    q: `${direccion}, Casablanca, Chile`,
    format: "jsonv2",
    limit: "1",
    countrycodes: "cl",
  });
  const respuesta = await fetch(
    `https://nominatim.openstreetmap.org/search?${parametros.toString()}`,
    { headers: { Accept: "application/json" } },
  );
  if (!respuesta.ok) {
    throw new Error(`El servicio de direcciones respondió HTTP ${respuesta.status}.`);
  }
  const resultados: unknown = await respuesta.json();
  if (!Array.isArray(resultados)) {
    throw new Error("El servicio devolvió una respuesta de ubicación no válida.");
  }
  const resultado = resultados[0];
  if (!esResultadoGeocodificacion(resultado)) return null;

  const lat = Number(resultado.lat);
  const lng = Number(resultado.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    throw new Error("El servicio devolvió coordenadas no válidas.");
  }
  return { lat, lng };
}

const esquema = z.object({
  nombre: z.string().trim().min(2, "Escribe el nombre").max(100),
  rubro: z.enum(RUBROS),
  descripcion: z.string().trim().max(500),
  direccion: z.string().trim().max(250),
  horario: z.string().trim().max(80),
  promocion: z.string().trim().max(120),
  telefono: z.string().trim().max(20).regex(/^[0-9+ ()-]*$/, "Teléfono no válido"),
});

function Pymes() {
  const { t } = useIdioma();
  const { session, esMunicipalidad } = useAuth();
  const qc = useQueryClient();
  const [negocioEnEdicion, setNegocioEnEdicion] = useState<NegocioConImagenesUrl | null>(null);
  const [negocioPorEliminar, setNegocioPorEliminar] = useState<NegocioConImagenesUrl | null>(null);
  const estadoTexto: Record<EstadoNegocio, string> = {
    pendiente: t("pymes.estado.pendiente"),
    aprobada: t("pymes.estado.aprobada"),
    rechazada: t("pymes.estado.rechazada"),
  };
  const lista = useQuery({
    queryKey: ["negocios", session?.user.id ?? null],
    queryFn: async () => {
      const { data: aprobados, error } = await supabaseNegocios
        .from("negocios")
        .select("*")
        .eq("estado", "aprobada")
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      let negociosVisibles = [...aprobados];
      if (session) {
        const { data: propios, error: errorPropios } = await supabaseNegocios
          .from("negocios")
          .select("*")
          .eq("user_id", session.user.id)
          .in("estado", ["pendiente", "rechazada"])
          .order("created_at", { ascending: false })
          .limit(200);
        if (errorPropios) throw errorPropios;
        negociosVisibles = [...negociosVisibles, ...propios];
      }
      negociosVisibles.sort((a, b) => b.created_at.localeCompare(a.created_at));
      const negocios = negociosVisibles.map((negocio) => ({ ...negocio, imagenes: negocio.imagenes ?? [] }));
      const rutas = negocios.flatMap((negocio) => negocio.imagenes);
      const urlPorRuta = await firmarImagenesNegocio(rutas);
      return negocios.map((negocio) => ({
        ...negocio,
        imagenesConUrl: negocio.imagenes.map((ruta) => ({ ruta, url: urlPorRuta.get(ruta) ?? "" })),
      }));
    },
  });
  const borrar = useMutation({
    mutationFn: async ({ id, imagenes }: { id: string; imagenes: string[] }) => {
      if (!session) throw new Error(t("pymes.errorPermisoEliminar"));
      const negocio = lista.data?.find((item) => item.id === id);
      if (!negocio || negocio.estado !== "pendiente") {
        throw new Error(t("pymes.errorPermisoEliminar"));
      }
      const esPropietario = negocio.user_id === session.user.id;
      if (!esPropietario && !esMunicipalidad) throw new Error(t("pymes.errorPermisoEliminar"));
      let consulta = supabaseNegocios
        .from("negocios")
        .delete()
        .eq("id", id)
        .eq("estado", "pendiente")
        .select("id");
      if (esPropietario) consulta = consulta.eq("user_id", session.user.id);
      const { data, error } = await consulta.maybeSingle();
      if (error) {
        console.error("No se pudo eliminar la solicitud pendiente", { code: error.code, message: error.message, details: error.details });
        if (error.code === "42501" || error.message.toLowerCase().includes("row-level security")) {
          throw new Error(t("pymes.errorPermisoEliminar"));
        }
        throw new Error(t("pymes.errorEliminarOperacion"));
      }
      if (!data || data.id !== id) {
        console.error("La eliminación no afectó ninguna solicitud pendiente", { id });
        const resultadoLista = await lista.refetch();
        if (resultadoLista.error) {
          console.error("No se pudo actualizar la lista después de una eliminación sin filas", resultadoLista.error);
        }
        throw new Error(t("pymes.errorSinEliminar"));
      }
      const resultadoLista = await lista.refetch();
      if (resultadoLista.error) {
        console.error("No se pudo verificar que la solicitud eliminada desapareciera de la lista", resultadoLista.error);
        throw new Error(t("pymes.errorVerificarEliminar"));
      }
      if (!resultadoLista.data || resultadoLista.data.some((negocio) => negocio.id === id)) {
        console.error("La solicitud eliminada todavía aparece en la lista después de actualizarla", { id });
        throw new Error(t("pymes.errorVerificarEliminar"));
      }
      let imagenesEliminadas = true;
      if (imagenes.length > 0) {
        const { error: errorImagenes } = await supabase.storage.from(BUCKET_IMAGENES_NEGOCIOS).remove(imagenes);
        if (errorImagenes) {
          console.error("El negocio se eliminó, pero no se pudieron borrar sus imágenes", errorImagenes);
          imagenesEliminadas = false;
        }
      }
      return imagenesEliminadas;
    },
    onSuccess: (imagenesEliminadas) => {
      if (imagenesEliminadas) toast.success(t("pymes.eliminada"));
      else toast.error(t("pymes.errorEliminarImagenes"));
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : t("pymes.errorEliminarOperacion")),
  });

  function solicitarEliminacion(negocio: NegocioConImagenesUrl) {
    const esPropietario = session?.user.id === negocio.user_id;
    if (negocio.estado !== "pendiente" || (!esPropietario && !esMunicipalidad)) {
      toast.error(t("pymes.errorPermisoEliminar"));
      return;
    }
    setNegocioPorEliminar(negocio);
  }

  return (
    <main>
      <PageHero eyebrow={t("pymes.eyebrow")} title={t("pymes.titulo")} text={t("pymes.texto")} />
      <div className="mx-auto grid min-w-0 max-w-7xl grid-cols-1 gap-10 px-5 py-12 lg:grid-cols-[minmax(0,1fr)_380px]">
        <section className="min-w-0">
          <AvisosEmprende />
          <h2 className="font-display text-3xl font-semibold">{t("pymes.emprendimientos")}</h2>
          {lista.isLoading && <p className="mt-6 text-muted-foreground">{t("pymes.cargando")}</p>}
          {lista.error && <p role="alert" className="mt-6 text-destructive">{t("pymes.errorCarga")}</p>}
          {lista.data?.length === 0 && <p className="mt-6 text-muted-foreground">{t("pymes.vacias")}</p>}
          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <article className="rounded-3xl bg-card p-6 shadow-soft ring-1 ring-border">
              <span className="rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-secondary-foreground">{t("pymes.demo")}</span>
              <span className="mt-4 inline-block rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-secondary-foreground">{t("pymes.demoRubro")}</span>
              <img src="/images/la-taza-del-valle-cafeteria.jpg" alt={t("pymes.demoNombre")} className="mt-4 h-44 w-full rounded-2xl object-cover" loading="lazy" />
              <h3 className="mt-3 font-display text-2xl font-semibold">{t("pymes.demoNombre")}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{t("pymes.demoDescripcion")}</p>
              <Link
                to="/negocios/$id"
                params={{ id: "taza-del-valle" }}
                className="mt-4 inline-flex items-center gap-2 font-semibold text-primary transition-colors hover:text-primary/80"
              >
                {t("pymes.verDemo")}
              </Link>
            </article>
            {lista.data?.map((n) => (
              <article
                key={n.id}
                className="rounded-3xl bg-card/80 p-6 text-card-foreground shadow-soft ring-1 ring-border/70 backdrop-blur-xl transition duration-300 hover:-translate-y-0.5 hover:shadow-lift hover:ring-primary/25"
              >
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
                  <div className="min-w-0">
                    <span className="rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-secondary-foreground">{n.rubro}</span>
                    <h3 className="mt-3 font-display text-2xl font-semibold text-foreground">{n.nombre}</h3>
                    {(session?.user.id === n.user_id || session?.user.app_metadata["role"] === "moderador") && (
                      <span className="mt-2 inline-block rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-secondary-foreground">{estadoTexto[n.estado]}</span>
                    )}
                  </div>
                  {n.estado === "pendiente" && session?.user.id === n.user_id && (
                    <div className="flex items-center gap-2">
                      <Button size="sm" variant="outline" className="rounded-full" onClick={() => setNegocioEnEdicion(n)}>
                        <Pencil /> {t("pymes.editar")}
                      </Button>
                      <Button
                        size="icon"
                        variant="destructive"
                        aria-label={t("pymes.eliminar")}
                        onClick={() => solicitarEliminacion(n)}
                        disabled={borrar.isPending}
                      >
                        <Trash2 />
                      </Button>
                    </div>
                  )}
                </div>
                {n.estado === "aprobada" && (
                  <Link
                    to="/negocios/$id"
                    params={{ id: n.id }}
                    className="mt-4 inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
                  >
                    {t("pymes.verDemo")}
                  </Link>
                )}
                {n.imagenesConUrl.some(({ url }) => url) && (
                  <div className="mt-4 grid grid-cols-2 gap-2">
                  {n.imagenesConUrl.filter(({ url }) => url).map(({ ruta, url }, index) => (
                    <img key={ruta} src={url} alt={`${n.nombre} · ${t("pymes.imagen")} ${index + 1}`} className="h-36 w-full rounded-2xl object-cover" loading="lazy" />
                    ))}
                  </div>
                )}
                <Tabs defaultValue="descripcion" className="mt-4">
                  <TabsList className="grid w-full grid-cols-2 rounded-xl">
                    <TabsTrigger value="descripcion">{t("pymes.tabDescripcion")}</TabsTrigger>
                    <TabsTrigger value="ubicacion">
                      <MapPin className="mr-1 size-4" />
                      {t("pymes.tabUbicacion")}
                    </TabsTrigger>
                  </TabsList>
                  <TabsContent value="descripcion" className="space-y-3 pt-2">
                    <p className="text-sm text-foreground/80">
                      {n.descripcion || t("pymes.sinDescripcion")}
                    </p>
                    <div className="space-y-1.5 text-sm">
                      {n.horario && <p className="flex items-center gap-2"><Clock className="size-4 shrink-0 text-primary" />{n.horario}</p>}
                      {n.promocion && <p className="flex items-center gap-2"><Tag className="size-4 shrink-0 text-primary" />{n.promocion}</p>}
                      {n.telefono && <p className="flex items-center gap-2"><Phone className="size-4 shrink-0 text-primary" /><a href={`tel:${n.telefono}`}>{n.telefono}</a></p>}
                    </div>
                  </TabsContent>
                  <TabsContent value="ubicacion" className="space-y-3 pt-2">
                    <p className="flex items-start gap-2 text-sm">
                      <MapPin className="mt-0.5 size-4 shrink-0 text-primary" />
                      {n.direccion || t("pymes.sinDireccion")}
                    </p>
                    <MapaDireccionNegocio
                      posicion={
                        n.latitud != null && n.longitud != null
                          ? { lat: n.latitud, lng: n.longitud }
                          : null
                      }
                    />
                    {n.latitud != null && n.longitud != null ? (
                      <a
                        className="inline-flex items-center gap-2 text-sm font-medium text-primary"
                        target="_blank"
                        rel="noopener noreferrer"
                        href={`https://www.google.com/maps/dir/?api=1&destination=${n.latitud},${n.longitud}`}
                      >
                        <MapPin className="size-4" /> {t("pymes.comoLlegar")}
                      </a>
                    ) : (
                      <p role="status" className="text-xs text-muted-foreground">
                        {t("pymes.sinGpsRegistrado")}
                      </p>
                    )}
                  </TabsContent>
                </Tabs>
              </article>
            ))}
          </div>
        </section>
        <aside className="min-w-0">
          {session ? (
            <FormPyme
              userId={session.user.id}
              negocio={negocioEnEdicion}
              onCancelar={() => setNegocioEnEdicion(null)}
              onGuardado={() => setNegocioEnEdicion(null)}
            />
          ) : (
            <div className="sticky top-24 rounded-3xl bg-primary p-8 text-primary-foreground shadow-lift">
              <h2 className="font-display text-2xl font-semibold">{t("pymes.tienes")}</h2>
              <p className="mt-2 opacity-85">{t("pymes.cuenta")}</p>
              <div className="mt-6 grid gap-3">
                <Button asChild variant="secondary" className="w-full rounded-full hover:bg-primary hover:text-primary-foreground"><Link to="/auth">{t("pymes.ingresar")}</Link></Button>
                <Button asChild variant="secondary" className="w-full rounded-full hover:bg-primary hover:text-primary-foreground"><Link to="/auth" search={{ registro: true }}>{t("pymes.registro")}</Link></Button>
              </div>
            </div>
          )}
        </aside>
      </div>
      <AlertDialog
        open={negocioPorEliminar !== null}
        onOpenChange={(open) => {
          if (!open) setNegocioPorEliminar(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("pymes.confirmarEliminarTitulo")}</AlertDialogTitle>
            <AlertDialogDescription>
              <span className="font-semibold text-foreground">{negocioPorEliminar?.nombre}</span>{" "}
              {t("pymes.confirmarEliminarTexto")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={borrar.isPending}>{t("pymes.cancelar")}</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={borrar.isPending || !negocioPorEliminar}
              onClick={() => {
                if (!negocioPorEliminar) return;
                borrar.mutate({
                  id: negocioPorEliminar.id,
                  imagenes: negocioPorEliminar.imagenes ?? [],
                });
                setNegocioPorEliminar(null);
              }}
            >
              {t("pymes.eliminar")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  );
}

function FormPyme({
  userId,
  negocio,
  onCancelar,
  onGuardado,
}: {
  userId: string;
  negocio: NegocioConImagenesUrl | null;
  onCancelar: () => void;
  onGuardado: () => void;
}) {
  const { t } = useIdioma();
  const qc = useQueryClient();
  const [f, setF] = useState({ ...FORMULARIO_VACIO });
  const [diasHorario, setDiasHorario] = useState<DiaHorario[]>([]);
  const [horaApertura, setHoraApertura] = useState("");
  const [horaCierre, setHoraCierre] = useState("");
  const [horarioModificado, setHorarioModificado] = useState(false);
  const [pos, setPos] = useState<{ lat: number; lng: number } | null>(null);
  const [buscandoDireccion, setBuscandoDireccion] = useState(false);
  const [errorDireccion, setErrorDireccion] = useState<string | null>(null);
  const [imagenesExistentes, setImagenesExistentes] = useState<ImagenNegocioConUrl[]>([]);
  const [imagenes, setImagenes] = useState<Array<{ archivo: File; vistaPrevia: string }>>([]);
  const vistasPrevias = useRef(new Set<string>());
  const selectorImagenes = useRef<HTMLInputElement>(null);
  useEffect(() => () => vistasPrevias.current.forEach((url) => URL.revokeObjectURL(url)), []);
  useEffect(() => {
    vistasPrevias.current.forEach((url) => URL.revokeObjectURL(url));
    vistasPrevias.current.clear();
    const horario = leerHorarioNegocio(negocio?.horario ?? "");
    setDiasHorario(horario.dias);
    setHoraApertura(horario.apertura);
    setHoraCierre(horario.cierre);
    setHorarioModificado(false);
    if (negocio) {
      setF({
        nombre: negocio.nombre,
        rubro: negocio.rubro,
        descripcion: negocio.descripcion ?? "",
        direccion: negocio.direccion ?? "",
        horario: negocio.horario ?? "",
        promocion: negocio.promocion ?? "",
        telefono: negocio.telefono ?? "",
      });
      setPos(negocio.latitud != null && negocio.longitud != null ? { lat: negocio.latitud, lng: negocio.longitud } : null);
      setImagenesExistentes(negocio.imagenesConUrl);
      setImagenes([]);
      return;
    }
    setF({ ...FORMULARIO_VACIO });
    setPos(null);
    setImagenesExistentes([]);
    setImagenes([]);
  }, [negocio]);
  const cantidadImagenes = imagenesExistentes.length + imagenes.length;
  const mensajeValidacionImagen: Record<NonNullable<ReturnType<typeof validarImagenesNegocio>>, string> = {
    maximo: t("pymes.imagenesMaximo"),
    tipo: t("pymes.imagenesTipo"),
    tamano: t("pymes.imagenesTamano"),
  };
  const agregarImagenes = (event: React.ChangeEvent<HTMLInputElement>) => {
    const archivos = Array.from(event.currentTarget.files ?? []);
    const error = validarImagenesNegocio(archivos, cantidadImagenes);
    event.currentTarget.value = "";
    if (error) {
      toast.error(mensajeValidacionImagen[error]);
      return;
    }
    const seleccionadas = archivos.map((archivo) => {
      const vistaPrevia = URL.createObjectURL(archivo);
      vistasPrevias.current.add(vistaPrevia);
      return { archivo, vistaPrevia };
    });
    setImagenes((actuales) => [...actuales, ...seleccionadas]);
  };
  const quitarImagen = (vistaPrevia: string) => {
    URL.revokeObjectURL(vistaPrevia);
    vistasPrevias.current.delete(vistaPrevia);
    setImagenes((actuales) => actuales.filter((imagen) => imagen.vistaPrevia !== vistaPrevia));
  };
  const quitarImagenExistente = (ruta: string) => {
    setImagenesExistentes((actuales) => actuales.filter((imagen) => imagen.ruta !== ruta));
  };
  const ubicarDireccion = async () => {
    const direccion = f.direccion.trim();
    if (!direccion) {
      setErrorDireccion(t("pymes.ingresaDireccion"));
      return;
    }

    setBuscandoDireccion(true);
    setErrorDireccion(null);
    try {
      const posicion = await geocodificarDireccion(direccion);
      if (!posicion) throw new Error(t("pymes.direccionNoEncontrada"));
      setPos(posicion);
    } catch (error) {
      const mensaje = error instanceof Error ? error.message : String(error);
      setErrorDireccion(`${t("pymes.errorBuscarDireccion")}: ${mensaje}`);
    } finally {
      setBuscandoDireccion(false);
    }
  };
  const crear = useMutation({
    mutationFn: async () => {
      const resultadoHorario = horarioModificado
        ? crearHorarioNegocio({ dias: diasHorario, apertura: horaApertura, cierre: horaCierre })
        : { valor: f.horario, error: null };
      if (resultadoHorario.error !== null) {
        throw new Error(t(resultadoHorario.error === "incompleto" ? "pymes.horarioIncompleto" : "pymes.horarioRango"));
      }
      const r = esquema.safeParse({ ...f, horario: resultadoHorario.valor });
      if (!r.success) throw new Error(r.error.issues[0]?.message ?? "Datos no válidos");
      if (r.data.direccion && !pos) throw new Error(t("pymes.ubicacionRequerida"));
      const errorImagenes = validarImagenesNegocio(imagenes.map(({ archivo }) => archivo), imagenesExistentes.length);
      if (errorImagenes) throw new Error(mensajeValidacionImagen[errorImagenes]);
      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (authError) {
        console.error("No se pudo verificar la sesión antes de guardar el negocio", authError);
        throw new Error(`[${authError.code}] ${authError.message}`);
      }
      if (!authData.user || authData.user.id !== userId) {
        throw new Error(t("pymes.iniciarSesion"));
      }
      if (!negocio) {
        const { data: solicitud, error: errorSolicitud } = await supabaseSolicitudesPrestador
          .from("solicitudes_prestador")
          .select("user_id")
          .eq("user_id", authData.user.id)
          .eq("estado", "pendiente")
          .maybeSingle();
        if (errorSolicitud) {
          console.error("No se pudo verificar la solicitud pendiente del prestador", {
            code: errorSolicitud.code,
            message: errorSolicitud.message,
            details: errorSolicitud.details,
          });
          throw new Error(`[${errorSolicitud.code}] ${errorSolicitud.message}`);
        }
        if (!solicitud) throw new Error(t("pymes.solicitudPrestadorRequerida"));
        const { data: existentes, error: errorExistentes } = await supabaseNegocios
          .from("negocios")
          .select("id")
          .eq("user_id", authData.user.id)
          .limit(1);
        if (errorExistentes) {
          console.error("No se pudo comprobar si ya existe un negocio para el prestador", {
            code: errorExistentes.code,
            message: errorExistentes.message,
            details: errorExistentes.details,
          });
          throw new Error(`[${errorExistentes.code}] ${errorExistentes.message}`);
        }
        if (existentes.length > 0) throw new Error(t("pymes.negocioExistente"));
      }
      const carpetaImagenes = negocio?.id ?? crypto.randomUUID();
      const rutasSubidas: string[] = [];
      let rutasFinales: string[] = [];
      let negocioGuardadoId: string | null = null;
      let negocioPersistido = false;
      try {
        for (const { archivo } of imagenes) {
          const extension = extensionImagenNegocio(archivo.type);
          const ruta = `${authData.user.id}/${carpetaImagenes}/${crypto.randomUUID()}.${extension}`;
          const { error: errorSubida } = await supabase.storage.from(BUCKET_IMAGENES_NEGOCIOS).upload(ruta, archivo, {
            cacheControl: "3600",
            contentType: archivo.type,
            upsert: false,
          });
          if (errorSubida) {
            console.error("No se pudo cargar una imagen del negocio", { message: errorSubida.message });
            throw new Error(`${t("pymes.errorSubirImagen")}: ${errorSubida.message}`);
          }
          rutasSubidas.push(ruta);
        }
        rutasFinales = [...imagenesExistentes.map(({ ruta }) => ruta), ...rutasSubidas];
        const datos = {
          ...r.data,
          latitud: pos?.lat ?? null,
          longitud: pos?.lng ?? null,
          imagenes: rutasFinales,
          imagen_principal: rutasFinales[0] ?? null,
        };
        if (negocio) {
          const { data, error } = await supabaseNegocios
            .from("negocios")
            .update(datos)
            .eq("id", negocio.id)
            .eq("user_id", userId)
            .eq("estado", "pendiente")
            .select("id")
            .maybeSingle();
          if (error) {
            console.error("No se pudo editar la solicitud pendiente", { code: error.code, message: error.message, details: error.details });
            throw new Error(`[${error.code}] ${error.message}`);
          }
          if (!data) throw new Error(t("pymes.errorPendiente"));
          negocioGuardadoId = data.id;
          negocioPersistido = true;
        } else {
          const { data, error } = await supabaseNegocios
            .from("negocios")
            .insert({
              ...datos,
              user_id: authData.user.id,
              estado: "pendiente",
            })
            .select("id")
            .single();
          if (error) {
            console.error("No se pudo publicar el negocio", { code: error.code, message: error.message, details: error.details });
            throw new Error(`[${error.code}] ${error.message}`);
          }
          negocioGuardadoId = data.id;
          negocioPersistido = true;
        }
      } catch (error) {
        if (!negocioPersistido && rutasSubidas.length > 0) {
          const { error: errorLimpieza } = await supabase.storage.from(BUCKET_IMAGENES_NEGOCIOS).remove(rutasSubidas);
          if (errorLimpieza) {
            console.error("No se pudieron limpiar imágenes de una solicitud fallida", errorLimpieza);
            throw new Error(`${error instanceof Error ? error.message : String(error)}. ${t("pymes.errorLimpiarImagenes")}`);
          }
        }
        throw error;
      }
      if (!negocioGuardadoId) {
        throw new Error("Supabase no devolvió el identificador de la publicación.");
      }
      const { data: negocioVerificado, error: errorVerificacion } = await supabaseNegocios
        .from("negocios")
        .select("*")
        .eq("id", negocioGuardadoId)
        .eq("user_id", authData.user.id)
        .maybeSingle();
      if (errorVerificacion) {
        console.error("No se pudo verificar la publicación guardada", {
          code: errorVerificacion.code,
          message: errorVerificacion.message,
          details: errorVerificacion.details,
        });
        throw new Error(`La publicación se guardó, pero no se pudo verificar: [${errorVerificacion.code}] ${errorVerificacion.message}`);
      }
      if (
        !negocioVerificado ||
        negocioVerificado.estado !== "pendiente" ||
        negocioVerificado.nombre !== r.data.nombre ||
        negocioVerificado.rubro !== r.data.rubro ||
        negocioVerificado.descripcion !== r.data.descripcion ||
        negocioVerificado.direccion !== r.data.direccion ||
        negocioVerificado.horario !== r.data.horario ||
        negocioVerificado.promocion !== r.data.promocion ||
        negocioVerificado.telefono !== r.data.telefono ||
        negocioVerificado.imagen_principal !== (rutasFinales[0] ?? null) ||
        (negocioVerificado.imagenes ?? []).join("\n") !== rutasFinales.join("\n") ||
        negocioVerificado.latitud !== (pos?.lat ?? null) ||
        negocioVerificado.longitud !== (pos?.lng ?? null)
      ) {
        throw new Error("No se pudo confirmar que la publicación quedó guardada como pendiente.");
      }
      const imagenesRetiradas = negocio?.imagenes.filter((ruta) => !rutasFinales.includes(ruta)) ?? [];
      let errorLimpiezaImagenes = false;
      if (imagenesRetiradas.length > 0) {
        const { error } = await supabase.storage.from(BUCKET_IMAGENES_NEGOCIOS).remove(imagenesRetiradas);
        if (error) {
          console.error("Se guardó el negocio, pero no se pudieron quitar algunas imágenes", error);
          errorLimpiezaImagenes = true;
        }
      }
      return { editado: Boolean(negocio), errorLimpiezaImagenes };
    },
    onSuccess: ({ editado, errorLimpiezaImagenes }) => {
      toast.success(t(editado ? "pymes.solicitudActualizada" : "pymes.solicitudEnviada"));
      if (errorLimpiezaImagenes) toast.error(t("pymes.errorLimpiarImagenesAntiguas"));
      setF({ ...FORMULARIO_VACIO });
      setDiasHorario([]);
      setHoraApertura("");
      setHoraCierre("");
      setHorarioModificado(false);
      setPos(null);
      setErrorDireccion(null);
      imagenes.forEach(({ vistaPrevia }) => URL.revokeObjectURL(vistaPrevia));
      vistasPrevias.current.clear();
      setImagenes([]);
      setImagenesExistentes([]);
      onGuardado();
      qc.invalidateQueries({ queryKey: ["negocios"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Error"),
  });
  const set = (k: keyof typeof FORMULARIO_VACIO) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });

  return (
    <form onSubmit={(e) => { e.preventDefault(); crear.mutate(); }} className="sticky top-24 space-y-4 rounded-3xl bg-card p-6 shadow-soft ring-1 ring-border">
      <h2 className="font-display text-2xl font-semibold">{t(negocio ? "pymes.editar" : "pymes.publica")}</h2>
      <p role="status" className="rounded-xl border border-amber-500/25 bg-amber-500/5 p-3 text-xs text-amber-900">
        {t("pymes.estadoRevision")}
      </p>
      <div className="space-y-2"><Label htmlFor="nombre">{t("pymes.nombre")}</Label><Input id="nombre" maxLength={100} value={f.nombre} onChange={set("nombre")} required /></div>
      <div className="space-y-2"><Label htmlFor="rubro">{t("pymes.rubro")}</Label>
        <select id="rubro" value={f.rubro} onChange={set("rubro")} className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm">{RUBROS.map((r) => <option key={r}>{r}</option>)}</select></div>
      <div className="space-y-2"><Label htmlFor="descripcion">{t("pymes.descripcion")}</Label><Textarea id="descripcion" maxLength={500} value={f.descripcion} onChange={set("descripcion")} /></div>
      <div className="space-y-2">
        <Label htmlFor="direccion">{t("pymes.direccion")}</Label>
        <Input
          id="direccion"
          maxLength={250}
          value={f.direccion}
          onChange={(event) => {
            setF((actual) => ({ ...actual, direccion: event.target.value }));
            setPos(null);
            setErrorDireccion(null);
          }}
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="w-full rounded-full"
          onClick={() => void ubicarDireccion()}
          disabled={crear.isPending || buscandoDireccion}
        >
          <MapPin className="mr-2 size-4" />
          {buscandoDireccion ? t("pymes.buscandoDireccion") : t("pymes.buscarDireccion")}
        </Button>
        <p className="text-xs text-muted-foreground">{t("pymes.mapaInstruccion")}</p>
        {errorDireccion && <p role="alert" className="text-xs text-destructive">{errorDireccion}</p>}
        <MapaDireccionNegocio posicion={pos} alCambiar={setPos} interactivo />
        {pos && (
          <p className="text-xs text-muted-foreground">
            GPS: {pos.lat.toFixed(5)}, {pos.lng.toFixed(5)}
          </p>
        )}
      </div>
      <fieldset className="space-y-3">
        <legend className="text-sm font-medium">{t("pymes.horario")}</legend>
        <Tabs defaultValue="dias">
          <TabsList className="grid w-full grid-cols-2 rounded-xl">
            <TabsTrigger value="dias">{t("pymes.tabDias")}</TabsTrigger>
            <TabsTrigger value="horas">{t("pymes.tabHoras")}</TabsTrigger>
          </TabsList>
          <TabsContent value="dias" className="pt-3">
            <p className="mb-2 text-xs text-muted-foreground">{t("pymes.diasAtencion")}</p>
            <div className="grid grid-cols-2 gap-2">
              {DIAS_HORARIO.map((dia) => (
                <label
                  key={dia.id}
                  className="flex min-h-11 min-w-0 cursor-pointer items-center gap-2 rounded-xl border border-border/80 bg-background/70 px-2.5 py-2 text-sm text-foreground transition-colors hover:border-primary/40 hover:bg-primary/5 has-[:checked]:border-primary/50 has-[:checked]:bg-primary/10 has-[:checked]:text-primary focus-within:ring-2 focus-within:ring-ring"
                >
                  <input
                    type="checkbox"
                    className="size-4 shrink-0 accent-primary"
                    checked={diasHorario.includes(dia.id)}
                    onChange={(event) => {
                      setHorarioModificado(true);
                      setDiasHorario((actuales) =>
                        event.target.checked
                          ? [...actuales, dia.id]
                          : actuales.filter((actual) => actual !== dia.id),
                      );
                    }}
                    disabled={crear.isPending}
                  />
                  <span className="min-w-0 whitespace-nowrap font-medium">{t(dia.clave)}</span>
                </label>
              ))}
            </div>
          </TabsContent>
          <TabsContent value="horas" className="grid grid-cols-2 gap-3 pt-3">
            <div className="space-y-2">
              <Label htmlFor="hora-apertura">{t("pymes.horaApertura")}</Label>
              <Input
                id="hora-apertura"
                type="time"
                value={horaApertura}
                onChange={(event) => {
                  setHorarioModificado(true);
                  setHoraApertura(event.target.value);
                }}
                disabled={crear.isPending}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="hora-cierre">{t("pymes.horaCierre")}</Label>
              <Input
                id="hora-cierre"
                type="time"
                value={horaCierre}
                onChange={(event) => {
                  setHorarioModificado(true);
                  setHoraCierre(event.target.value);
                }}
                disabled={crear.isPending}
              />
            </div>
          </TabsContent>
        </Tabs>
        {f.horario && !horarioModificado && diasHorario.length === 0 && (
          <p className="text-xs text-muted-foreground">{t("pymes.horarioActual")}: {f.horario}</p>
        )}
      </fieldset>
      <div className="space-y-2"><Label htmlFor="promocion">{t("pymes.promocion")}</Label><Input id="promocion" maxLength={120} value={f.promocion} onChange={set("promocion")} /></div>
      <div className="space-y-2"><Label htmlFor="telefono">{t("pymes.telefono")}</Label><Input id="telefono" maxLength={20} value={f.telefono} onChange={set("telefono")} /></div>
      <div className="space-y-2">
        <Label htmlFor="imagenes">{t("pymes.imagenes")}</Label>
        <Input
          ref={selectorImagenes}
          id="imagenes"
          type="file"
          accept={TIPOS_IMAGEN_NEGOCIO.join(",")}
          multiple
          onChange={agregarImagenes}
          disabled={crear.isPending || cantidadImagenes >= MAX_NEGOCIO_IMAGES}
          className="sr-only"
        />
        <Button
          type="button"
          size="lg"
          className="h-12 w-full rounded-full bg-primary text-base font-semibold text-primary-foreground shadow-md transition-transform hover:-translate-y-0.5 hover:bg-primary/90"
          onClick={() => selectorImagenes.current?.click()}
          disabled={crear.isPending || cantidadImagenes >= MAX_NEGOCIO_IMAGES}
        >
          <ImagePlus className="size-5" /> {t("pymes.seleccionarImagenes")}
        </Button>
        <p className="text-xs text-muted-foreground">{t("pymes.imagenesAyuda")} ({cantidadImagenes}/{MAX_NEGOCIO_IMAGES})</p>
        {cantidadImagenes > 0 && (
          <div className="grid grid-cols-2 gap-2">
            {imagenesExistentes.map(({ ruta, url }, index) => (
              <div key={ruta} className="relative">
                {url ? (
                  <img src={url} alt={`${t("pymes.imagen")} ${index + 1}`} className="h-28 w-full rounded-xl object-cover" />
                ) : (
                  <div className="flex h-28 items-center justify-center rounded-xl bg-muted text-sm text-muted-foreground">{t("pymes.imagenNoDisponible")}</div>
                )}
                <Button type="button" size="icon" variant="destructive" aria-label={`${t("pymes.quitarImagen")} ${index + 1}`} className="absolute right-1 top-1 size-7 rounded-full" onClick={() => quitarImagenExistente(ruta)} disabled={crear.isPending}>
                  <X className="size-4" />
                </Button>
              </div>
            ))}
            {imagenes.map(({ archivo, vistaPrevia }, index) => (
              <div key={vistaPrevia} className="relative">
                <img src={vistaPrevia} alt={`${archivo.name} · ${t("pymes.imagen")} ${imagenesExistentes.length + index + 1}`} className="h-28 w-full rounded-xl object-cover" />
                <Button type="button" size="icon" variant="destructive" aria-label={`${t("pymes.quitarImagen")} ${imagenesExistentes.length + index + 1}`} className="absolute right-1 top-1 size-7 rounded-full" onClick={() => quitarImagen(vistaPrevia)} disabled={crear.isPending}>
                  <X className="size-4" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>
      <Button type="button" variant="outline" className="w-full rounded-full" onClick={() =>
        navigator.geolocation?.getCurrentPosition((p) => { setPos({ lat: p.coords.latitude, lng: p.coords.longitude }); toast.success("Ubicación agregada"); }, () => toast.error("No pudimos obtener tu ubicación"))
      }><MapPin /> {pos ? t("pymes.ubicacionok") : t("pymes.ubicacion")}</Button>
      {negocio && <Button type="button" variant="outline" className="w-full rounded-full" onClick={onCancelar} disabled={crear.isPending}>{t("pymes.cancelar")}</Button>}
      <Button type="submit" className="w-full rounded-full" disabled={crear.isPending}>{crear.isPending ? t(negocio ? "pymes.guardandoCambios" : "pymes.publicando") : t(negocio ? "pymes.guardarCambios" : "pymes.publicar")}</Button>
    </form>
  );
}
