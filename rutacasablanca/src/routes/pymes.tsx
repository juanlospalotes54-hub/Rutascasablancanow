import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { Clock, MapPin, Phone, Tag, Trash2 } from "lucide-react";
import { PageHero } from "@/components/SiteLayout";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useIdioma } from "@/hooks/use-idioma";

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
  const lista = useQuery({
    queryKey: ["negocios"],
    queryFn: async () => {
      const { data, error } = await supabase.from("negocios").select("*").order("created_at", { ascending: false }).limit(200);
      if (error) throw error;
      return data;
    },
  });
  const borrar = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("negocios").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("PYME eliminada"); qc.invalidateQueries({ queryKey: ["negocios"] }); },
    onError: () => toast.error("No se pudo eliminar"),
  });

  return (
    <main>
      <PageHero eyebrow={t("pymes.eyebrow")} title={t("pymes.titulo")} text={t("pymes.texto")} image="/images/vino.jpg" />
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-12 lg:grid-cols-[1fr_380px]">
        <section>
          <h2 className="font-display text-3xl font-semibold">{t("pymes.emprendimientos")}</h2>
          {lista.isLoading && <p className="mt-6 text-muted-foreground">{t("pymes.cargando")}</p>}
          {lista.data?.length === 0 && <p className="mt-6 text-muted-foreground">{t("pymes.vacias")}</p>}
          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            {lista.data?.map((n) => (
              <article key={n.id} className="rounded-3xl bg-card p-6 shadow-soft ring-1 ring-border">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
                  <div className="min-w-0">
                    <span className="rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-secondary-foreground">{n.rubro}</span>
                    <h3 className="mt-3 font-display text-2xl font-semibold">{n.nombre}</h3>
                  </div>
                  {session?.user.id === n.user_id && (
                    <Button size="icon" variant="ghost" aria-label={t("pymes.eliminar")} onClick={() => borrar.mutate(n.id)}><Trash2 /></Button>
                  )}
                </div>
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
          {session ? <FormPyme userId={session.user.id} /> : (
            <div className="sticky top-24 rounded-3xl bg-primary p-8 text-primary-foreground shadow-lift">
              <h2 className="font-display text-2xl font-semibold">{t("pymes.tienes")}</h2>
              <p className="mt-2 opacity-85">{t("pymes.cuenta")}</p>
              <Button asChild variant="secondary" className="mt-6 rounded-full"><Link to="/auth">{t("pymes.ingresar")}</Link></Button>
            </div>
          )}
        </aside>
      </div>
    </main>
  );
}

function FormPyme({ userId }: { userId: string }) {
  const { t } = useIdioma();
  const qc = useQueryClient();
  const vacio = { nombre: "", rubro: "Gastronomía", descripcion: "", horario: "", promocion: "", telefono: "" };
  const [f, setF] = useState(vacio);
  const [pos, setPos] = useState<{ lat: number; lng: number } | null>(null);
  const crear = useMutation({
    mutationFn: async () => {
      const r = esquema.safeParse(f);
      if (!r.success) throw new Error(r.error.issues[0]?.message ?? "Datos no válidos");
      const { error } = await supabase.from("negocios").insert({ ...r.data, user_id: userId, latitud: pos?.lat ?? null, longitud: pos?.lng ?? null });
      if (error) throw new Error("No se pudo publicar");
    },
    onSuccess: () => { toast.success("¡PYME publicada!"); setF(vacio); setPos(null); qc.invalidateQueries({ queryKey: ["negocios"] }); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Error"),
  });
  const set = (k: keyof typeof vacio) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });

  return (
    <form onSubmit={(e) => { e.preventDefault(); crear.mutate(); }} className="sticky top-24 space-y-4 rounded-3xl bg-card p-6 shadow-soft ring-1 ring-border">
      <h2 className="font-display text-2xl font-semibold">{t("pymes.publica")}</h2>
      <div className="space-y-2"><Label htmlFor="nombre">{t("pymes.nombre")}</Label><Input id="nombre" maxLength={100} value={f.nombre} onChange={set("nombre")} required /></div>
      <div className="space-y-2"><Label htmlFor="rubro">{t("pymes.rubro")}</Label>
        <select id="rubro" value={f.rubro} onChange={set("rubro")} className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm">{RUBROS.map((r) => <option key={r}>{r}</option>)}</select></div>
      <div className="space-y-2"><Label htmlFor="descripcion">{t("pymes.descripcion")}</Label><Textarea id="descripcion" maxLength={500} value={f.descripcion} onChange={set("descripcion")} /></div>
      <div className="space-y-2"><Label htmlFor="horario">{t("pymes.horario")}</Label><Input id="horario" maxLength={80} placeholder="Lun a Dom 10:00–19:00" value={f.horario} onChange={set("horario")} /></div>
      <div className="space-y-2"><Label htmlFor="promocion">{t("pymes.promocion")}</Label><Input id="promocion" maxLength={120} value={f.promocion} onChange={set("promocion")} /></div>
      <div className="space-y-2"><Label htmlFor="telefono">{t("pymes.telefono")}</Label><Input id="telefono" maxLength={20} value={f.telefono} onChange={set("telefono")} /></div>
      <Button type="button" variant="outline" className="w-full rounded-full" onClick={() =>
        navigator.geolocation?.getCurrentPosition((p) => { setPos({ lat: p.coords.latitude, lng: p.coords.longitude }); toast.success("Ubicación agregada"); }, () => toast.error("No pudimos obtener tu ubicación"))
      }><MapPin /> {pos ? t("pymes.ubicacionok") : t("pymes.ubicacion")}</Button>
      <Button type="submit" className="w-full rounded-full" disabled={crear.isPending}>{crear.isPending ? t("pymes.publicando") : t("pymes.publicar")}</Button>
    </form>
  );
}
