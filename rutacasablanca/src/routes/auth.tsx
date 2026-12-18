import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { ArrowRight, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useIdioma } from "@/hooks/use-idioma";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Ingresar · Rutas Casa Blanca" },
      { name: "description", content: "Ingresa o crea tu cuenta para publicar tu PYME." },
      { property: "og:title", content: "Ingresar" },
      { property: "og:description", content: "Accede a Rutas Casa Blanca." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Auth,
});

const esquema = z.object({
  email: z.string().trim().email("Correo no válido").max(255),
  password: z.string().min(8, "La contraseña debe tener al menos 8 caracteres").max(72),
});

const NACIONALIDADES = ["Chilena", "Argentina", "Peruana", "Boliviana", "Brasileña", "Colombiana", "Venezolana", "Uruguaya", "Paraguaya", "Ecuatoriana", "Mexicana", "Estadounidense", "Canadiense", "Española", "Francesa", "Alemana", "Italiana", "Británica", "China", "Japonesa", "Otra"];

const esquemaRegistro = esquema.extend({
  nombre: z.string().trim().min(2, "Escribe tu nombre").max(100),
  confirmar: z.string().trim(),
  fecha: z.string().min(1, "Indica tu fecha de nacimiento").refine((f) => {
    const d = new Date(f); const hoy = new Date();
    const min = new Date(hoy.getFullYear() - 18, hoy.getMonth(), hoy.getDate());
    return !isNaN(d.getTime()) && d.getFullYear() > 1900 && d <= min;
  }, "Debes ser mayor de 18 años"),
  nacionalidad: z.string().min(1, "Elige tu nacionalidad").max(60),
}).refine((d) => d.email.toLowerCase() === d.confirmar.toLowerCase(), { message: "Los correos no coinciden" });

function Auth() {
  const { t } = useIdioma();
  const [modo, setModo] = useState<"ingresar" | "registro">("ingresar");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [nombre, setNombre] = useState("");
  const [confirmar, setConfirmar] = useState("");
  const [fecha, setFecha] = useState("");
  const [nacionalidad, setNacionalidad] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [revisarCorreo, setRevisarCorreo] = useState(false);
  const navigate = useNavigate();

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    const r = esquema.safeParse({ email, password });
    if (!r.success) { toast.error(r.error.issues[0]?.message ?? "Datos no válidos"); return; }
    if (modo === "registro") {
      const rr = esquemaRegistro.safeParse({ email, password, nombre, confirmar, fecha, nacionalidad });
      if (!rr.success) { toast.error(rr.error.issues[0]?.message ?? "Datos no válidos"); return; }
      setEnviando(true);
      const { error } = await supabase.auth.signUp({ email: rr.data.email, password: rr.data.password, options: { emailRedirectTo: window.location.origin + "/pymes", data: { nombre: rr.data.nombre, fecha_nacimiento: rr.data.fecha, nacionalidad: rr.data.nacionalidad } } });
      setEnviando(false);
      if (error) {
        const m = error.message.toLowerCase();
        toast.error(m.includes("weak") || m.includes("pwned") ? "Esa contraseña es muy común o fue filtrada. Elige otra más segura." : m.includes("not allowed") ? "Usa un correo real que pueda recibir mensajes." : m.includes("registered") ? "Ese correo ya tiene una cuenta. Ingresa." : "No pudimos crear la cuenta. Intenta de nuevo.");
        return;
      }
      setRevisarCorreo(true);
    } else {
      setEnviando(true);
      const { error } = await supabase.auth.signInWithPassword(r.data);
      setEnviando(false);
      if (error) { toast.error("Correo o contraseña incorrectos"); return; }
      navigate({ to: "/pymes" });
    }
  }

  return (
    <main className="grid min-h-[calc(100vh-61px)] lg:grid-cols-2">
      <div className="relative hidden lg:block">
        <img src="/images/hero.jpg" alt="" className="absolute inset-0 size-full object-cover" />
        <div className="absolute inset-0 bg-hero-overlay" />
        <div className="absolute bottom-12 left-12 max-w-md text-white">
          <h2 className="font-display text-4xl font-semibold">{t("auth.hero.titulo")}</h2>
          <p className="mt-3 text-white/80">{t("auth.hero.texto")}</p>
        </div>
      </div>
      <div className="flex items-center justify-center px-5 py-16">
        <div className="w-full max-w-sm">
          {revisarCorreo ? (
            <div className="text-center">
              <h1 className="font-display text-3xl font-semibold">{t("auth.revisa")}</h1>
              <p className="mt-3 text-muted-foreground">Te enviamos un enlace a <b>{email}</b> para confirmar tu cuenta.</p>
            </div>
          ) : (
            <>
              <h1 className="font-display text-4xl font-semibold">{modo === "ingresar" ? t("nav.ingresar") : t("auth.crear")}</h1>
              <p className="mt-2 text-muted-foreground">{modo === "ingresar" ? t("auth.bienvenido") : t("auth.registro")}</p>
              <form onSubmit={enviar} className="mt-8 space-y-4">
                {modo === "registro" && <div className="space-y-2"><Label htmlFor="nombre">{t("auth.nombre")}</Label><Input id="nombre" autoComplete="name" maxLength={100} value={nombre} onChange={(e) => setNombre(e.target.value)} required /></div>}
                <div className="space-y-2"><Label htmlFor="email">{t("auth.correo")}</Label><Input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></div>
                {modo === "registro" && (
                  <>
                    <div className="space-y-2"><Label htmlFor="confirmar">{t("auth.confirmarcorreo")}</Label><Input id="confirmar" type="email" autoComplete="off" value={confirmar} onChange={(e) => setConfirmar(e.target.value)} onPaste={(e) => e.preventDefault()} required /></div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-2"><Label htmlFor="fecha">{t("auth.fecha")}</Label><Input id="fecha" type="date" autoComplete="bday" max={new Date().toISOString().slice(0, 10)} min="1900-01-02" value={fecha} onChange={(e) => setFecha(e.target.value)} required /></div>
                      <div className="space-y-2"><Label htmlFor="nacionalidad">{t("auth.nacionalidad")}</Label>
                        <select id="nacionalidad" value={nacionalidad} onChange={(e) => setNacionalidad(e.target.value)} required className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs">
                          <option value="" disabled>Elige…</option>
                          {NACIONALIDADES.map((n) => <option key={n} value={n}>{n}</option>)}
                        </select>
                      </div>
                    </div>
                  </>
                )}
                <div className="space-y-2"><Label htmlFor="password">{t("auth.password")}</Label><Input id="password" type="password" autoComplete={modo === "ingresar" ? "current-password" : "new-password"} value={password} onChange={(e) => setPassword(e.target.value)} required /></div>
                <Button type="submit" className="w-full rounded-full shadow-[0_7px_0_0_rgba(92,13,44,0.35),0_12px_24px_rgba(92,13,44,0.22)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_9px_0_0_rgba(92,13,44,0.35),0_14px_28px_rgba(92,13,44,0.28)] active:translate-y-[5px] active:shadow-[0_2px_0_0_rgba(92,13,44,0.35),0_6px_14px_rgba(92,13,44,0.18)] disabled:translate-y-0 disabled:shadow-none" disabled={enviando}>{enviando ? t("auth.momento") : modo === "ingresar" ? t("nav.ingresar") : t("auth.crear")}</Button>
              </form>
              {modo === "ingresar" ? (
                <button type="button" onClick={() => setModo("registro")} className="group mt-8 flex w-full items-center gap-4 rounded-2xl border-2 border-dashed border-primary/40 bg-primary/5 p-4 text-left transition hover:border-primary hover:bg-primary/10">
                  <span className="grid size-11 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground"><UserPlus className="size-5" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{t("auth.sincuenta")}</span>
                    <span className="mt-0.5 block text-sm text-muted-foreground">{t("auth.publica")}</span>
                  </span>
                  <ArrowRight className="size-5 shrink-0 text-primary transition group-hover:translate-x-1" />
                </button>
              ) : (
                <button type="button" className="mt-6 w-full rounded-full border border-primary/25 bg-primary/10 px-5 py-3 text-sm font-semibold text-primary shadow-[0_5px_0_0_rgba(92,13,44,0.16),0_10px_20px_rgba(92,13,44,0.10)] transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:bg-primary/15 hover:shadow-[0_7px_0_0_rgba(92,13,44,0.18),0_14px_24px_rgba(92,13,44,0.14)] active:translate-y-[3px] active:shadow-[0_2px_0_0_rgba(92,13,44,0.16),0_5px_12px_rgba(92,13,44,0.10)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50" onClick={() => setModo("ingresar")}>{t("auth.yacuenta")}</button>
              )}
            </>
          )}
        </div>
      </div>
    </main>
  );
}
