import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { Clock, ExternalLink, ImagePlus, MapPin, Pencil, Phone, Tag, Trash2, X } from "lucide-react";
import { PageHero } from "@/components/SiteLayout";
import {
  BUCKET_IMAGENES_NEGOCIOS,
  firmarImagenesNegocio,
  supabaseNegocios,
  type EstadoNegocio,
  type NegocioModerable,
} from "@/integrations/supabase/negocios-moderacion";
import { supabase } from "@/integrations/supabase/client";
import { extensionImagenNegocio, MAX_NEGOCIO_IMAGES, TIPOS_IMAGEN_NEGOCIO, validarImagenesNegocio } from "@/lib/negocio-images";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useIdioma } from "@/hooks/idioma-context";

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
const FORMULARIO_VACIO = { nombre: "", rubro: "Gastronomía", descripcion: "", horario: "", promocion: "", telefono: "" };
type ImagenNegocioConUrl = { ruta: string; url: string };
type NegocioConImagenesUrl = NegocioModerable & { imagenesConUrl: ImagenNegocioConUrl[] };

const esquema = z.object({
  nombre: z.string().trim().min(2, "Escribe el nombre").max(100),
  rubro: z.enum(RUBROS),
  descripcion: z.string().trim().max(500),
  horario: z.string().trim().max(80),
  promocion: z.string().trim().max(120),
  telefono: z.string().trim().max(20).regex(/^[0-9+ ()-]*$/, "Teléfono no válido"),
});

function Pymes() {
  const { t } = useIdioma();
  const { session } = useAuth();
  const qc = useQueryClient();
  const [negocioEnEdicion, setNegocioEnEdicion] = useState<NegocioConImagenesUrl | null>(null);
  const estadoTexto: Record<EstadoNegocio, string> = {
    pendiente: t("pymes.estado.pendiente"),
    aprobada: t("pymes.estado.aprobada"),
    rechazada: t("pymes.estado.rechazada"),
  };
  const lista = useQuery({
    queryKey: ["negocios"],
    queryFn: async () => {
      const { data, error } = await supabaseNegocios.from("negocios").select("*").order("created_at", { ascending: false }).limit(200);
      if (error) throw error;
      const negocios = data.map((negocio) => ({ ...negocio, imagenes: negocio.imagenes ?? [] }));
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
      const { data, error } = await supabaseNegocios
        .from("negocios")
        .delete()
        .eq("id", id)
        .eq("estado", "pendiente")
        .select("id")
        .maybeSingle();
      if (error) {
        console.error("No se pudo eliminar la solicitud pendiente", { code: error.code, message: error.message, details: error.details });
        throw new Error(`[${error.code}] ${error.message}`);
      }
      if (!data) throw new Error(t("pymes.errorPendiente"));
      if (imagenes.length > 0) {
        const { error: errorImagenes } = await supabase.storage.from(BUCKET_IMAGENES_NEGOCIOS).remove(imagenes);
        if (errorImagenes) {
          console.error("El negocio se eliminó, pero no se pudieron borrar sus imágenes", errorImagenes);
          return false;
        }
      }
      return true;
    },
    onSuccess: (imagenesEliminadas) => {
      qc.invalidateQueries({ queryKey: ["negocios"] });
      if (imagenesEliminadas) toast.success("PYME eliminada");
      else toast.error(t("pymes.errorEliminarImagenes"));
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "No se pudo eliminar"),
  });

  return (
    <main>
      <PageHero eyebrow={t("pymes.eyebrow")} title={t("pymes.titulo")} text={t("pymes.texto")} image="/images/vino.jpg" />
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-12 lg:grid-cols-[1fr_380px]">
        <section>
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
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex items-center gap-2 font-semibold text-primary transition-colors hover:text-primary/80"
              >
                {t("pymes.verDemo")} <ExternalLink className="size-4" />
              </Link>
            </article>
            {lista.data?.map((n) => (
              <article key={n.id} className="rounded-3xl bg-card p-6 shadow-soft ring-1 ring-border">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
                  <div className="min-w-0">
                    <span className="rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-secondary-foreground">{n.rubro}</span>
                    <h3 className="mt-3 font-display text-2xl font-semibold">{n.nombre}</h3>
                    {(session?.user.id === n.user_id || session?.user.app_metadata["role"] === "moderador") && (
                      <span className="mt-2 inline-block rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-secondary-foreground">{estadoTexto[n.estado]}</span>
                    )}
                  </div>
                  {session?.user.id === n.user_id && n.estado === "pendiente" && (
                  <div className="flex items-center gap-2">
                    <Button size="sm" variant="outline" className="rounded-full" onClick={() => setNegocioEnEdicion(n)}>
                      <Pencil /> {t("pymes.editar")}
                    </Button>
                    <Button
                      size="icon"
                      variant="destructive"
                      aria-label={t("pymes.eliminar")}
                      onClick={() => borrar.mutate({ id: n.id, imagenes: n.imagenes ?? [] })}
                      disabled={borrar.isPending}
                    >
                      <Trash2 />
                    </Button>
                  </div>
                  )}
                </div>
                {n.imagenesConUrl.some(({ url }) => url) && (
                  <div className="mt-4 grid grid-cols-2 gap-2">
                  {n.imagenesConUrl.filter(({ url }) => url).map(({ ruta, url }, index) => (
                    <img key={ruta} src={url} alt={`${n.nombre} · ${t("pymes.imagen")} ${index + 1}`} className="h-36 w-full rounded-2xl object-cover" loading="lazy" />
                    ))}
                  </div>
                )}
                {n.descripcion && <p className="mt-2 text-sm text-muted-foreground">{n.descripcion}</p>}
                <div className="mt-4 space-y-1.5 text-sm">
                  {n.horario && <p className="flex items-center gap-2"><Clock className="size-4 shrink-0 text-primary" />{n.horario}</p>}
                  {n.promocion && <p className="flex items-center gap-2"><Tag className="size-4 shrink-0 text-primary" />{n.promocion}</p>}
                  {n.telefono && <p className="flex items-center gap-2"><Phone className="size-4 shrink-0 text-primary" /><a href={`tel:${n.telefono}`}>{n.telefono}</a></p>}
                  {n.latitud != null && n.longitud != null && (
                    <a className="flex items-center gap-2 text-primary" target="_blank" rel="noopener" href={`https://www.google.com/maps/dir/?api=1&destination=${n.latitud},${n.longitud}`}><MapPin className="size-4" />Cómo llegar</a>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>
        <aside>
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
  const [pos, setPos] = useState<{ lat: number; lng: number } | null>(null);
  const [imagenesExistentes, setImagenesExistentes] = useState<ImagenNegocioConUrl[]>([]);
  const [imagenes, setImagenes] = useState<Array<{ archivo: File; vistaPrevia: string }>>([]);
  const vistasPrevias = useRef(new Set<string>());
  const selectorImagenes = useRef<HTMLInputElement>(null);
  useEffect(() => () => vistasPrevias.current.forEach((url) => URL.revokeObjectURL(url)), []);
  useEffect(() => {
    vistasPrevias.current.forEach((url) => URL.revokeObjectURL(url));
    vistasPrevias.current.clear();
    if (negocio) {
      setF({
        nombre: negocio.nombre,
        rubro: negocio.rubro,
        descripcion: negocio.descripcion ?? "",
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
  const crear = useMutation({
    mutationFn: async () => {
      const r = esquema.safeParse(f);
      if (!r.success) throw new Error(r.error.issues[0]?.message ?? "Datos no válidos");
      const errorImagenes = validarImagenesNegocio(imagenes.map(({ archivo }) => archivo), imagenesExistentes.length);
      if (errorImagenes) throw new Error(mensajeValidacionImagen[errorImagenes]);
      const id = negocio?.id ?? crypto.randomUUID();
      const rutasSubidas: string[] = [];
      let rutasFinales: string[] = [];
      try {
        for (const { archivo } of imagenes) {
          const extension = extensionImagenNegocio(archivo.type);
          const ruta = `${userId}/${id}/${crypto.randomUUID()}.${extension}`;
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
        } else {
          const { error } = await supabaseNegocios.from("negocios").insert({
            ...datos,
            id,
            user_id: userId,
          });
          if (error) {
            console.error("No se pudo publicar el negocio", { code: error.code, message: error.message, details: error.details });
            throw new Error(`[${error.code}] ${error.message}`);
          }
        }
      } catch (error) {
        if (rutasSubidas.length > 0) {
          const { error: errorLimpieza } = await supabase.storage.from(BUCKET_IMAGENES_NEGOCIOS).remove(rutasSubidas);
          if (errorLimpieza) {
            console.error("No se pudieron limpiar imágenes de una solicitud fallida", errorLimpieza);
            throw new Error(`${error instanceof Error ? error.message : String(error)}. ${t("pymes.errorLimpiarImagenes")}`);
          }
        }
        throw error;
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
      setPos(null);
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
      <div className="space-y-2"><Label htmlFor="nombre">{t("pymes.nombre")}</Label><Input id="nombre" maxLength={100} value={f.nombre} onChange={set("nombre")} required /></div>
      <div className="space-y-2"><Label htmlFor="rubro">{t("pymes.rubro")}</Label>
        <select id="rubro" value={f.rubro} onChange={set("rubro")} className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm">{RUBROS.map((r) => <option key={r}>{r}</option>)}</select></div>
      <div className="space-y-2"><Label htmlFor="descripcion">{t("pymes.descripcion")}</Label><Textarea id="descripcion" maxLength={500} value={f.descripcion} onChange={set("descripcion")} /></div>
      <div className="space-y-2"><Label htmlFor="horario">{t("pymes.horario")}</Label><Input id="horario" maxLength={80} placeholder="Lun a Dom 10:00–19:00" value={f.horario} onChange={set("horario")} /></div>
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
