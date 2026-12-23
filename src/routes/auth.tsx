import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useIdioma } from "@/hooks/idioma-context";

export const Route = createFileRoute("/auth")({
  validateSearch: (search: Record<string, unknown>): { registro?: boolean } => {
    if (search["registro"] === true || search["registro"] === "true") return { registro: true };
    return {};
  },
  head: () => ({
    meta: [
      { title: "Ingresar · Rutas Casa Blanca" },
      { name: "description", content: "Ingresa o crea tu cuenta en Rutas Casa Blanca." },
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

const esquemaRegistro = esquema.extend({
  nombre: z.string().trim().min(2, "Escribe tu nombre").max(100),
  apellido: z.string().trim().min(2, "Escribe tu apellido").max(100),
  telefono: z.string().trim().min(8, "Ingresa un teléfono válido").max(20).regex(/^[0-9+ ()-]+$/, "Teléfono no válido"),
  nacionalidad: z.string().trim().min(2, "Indica tu nacionalidad").max(80),
  fecha: z.string().min(1, "Indica tu fecha de nacimiento").refine((f) => {
    const d = new Date(f); const hoy = new Date();
    const min = new Date(hoy.getFullYear() - 18, hoy.getMonth(), hoy.getDate());
    return !isNaN(d.getTime()) && d.getFullYear() > 1900 && d <= min;
  }, "Debes ser mayor de 18 años"),
});

function Auth() {
  const { t } = useIdioma();
  const { registro } = Route.useSearch();
  const [modo, setModo] = useState<"ingresar" | "registro">(registro ? "registro" : "ingresar");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [nombre, setNombre] = useState("");
  const [apellido, setApellido] = useState("");
  const [telefono, setTelefono] = useState("");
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
      const rr = esquemaRegistro.safeParse({ email, password, nombre, apellido, telefono, fecha, nacionalidad });
      if (!rr.success) { toast.error(rr.error.issues[0]?.message ?? "Datos no válidos"); return; }
      setEnviando(true);
      try {
        const { data, error } = await supabase.auth.signUp({
          email: rr.data.email,
          password: rr.data.password,
          options: {
            emailRedirectTo: `${window.location.origin}/pymes`,
            data: {
              tipo_cuenta: "prestador",
              nombre: rr.data.nombre,
              apellido: rr.data.apellido,
              fecha_nacimiento: rr.data.fecha,
              nacionalidad: rr.data.nacionalidad,
              telefono: rr.data.telefono,
            },
          },
        });
        if (error) {
          const m = error.message.toLowerCase();
          const mensaje = m.includes("weak") || m.includes("pwned")
            ? "Esa contraseña es muy común o fue filtrada. Elige otra más segura."
            : m.includes("not allowed")
              ? "Usa un correo real que pueda recibir mensajes."
              : m.includes("registered")
                ? "Ese correo ya tiene una cuenta. Ingresa."
                : "No pudimos crear la cuenta.";
          toast.error(mensaje, { description: error.message });
          return;
        }
        if (!data.user) {
          toast.error("Supabase no confirmó la creación de la cuenta.");
          return;
        }
        setRevisarCorreo(true);
      } catch (error) {
        const message = error instanceof Error ? error.message : "Error de red desconocido.";
        toast.error("No pudimos crear la cuenta.", { description: message });
      } finally {
        setEnviando(false);
      }
    } else {
      setEnviando(true);
      try {
        const { data, error } = await supabase.auth.signInWithPassword(r.data);
        if (error) {
          toast.error("Correo o contraseña incorrectos", { description: error.message });
          return;
        }
        if (!data.session) {
          toast.error("Supabase no devolvió una sesión activa.");
          return;
        }
        navigate({ to: "/pymes" });
      } catch (error) {
        const message = error instanceof Error ? error.message : "Error de red desconocido.";
        toast.error("No se pudo iniciar sesión.", { description: message });
      } finally {
        setEnviando(false);
      }
    }
  }

  return (
    <main className="flex min-h-[calc(100vh-61px)] items-center justify-center px-5 py-16">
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
                {modo === "registro" && (
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2"><Label htmlFor="nombre">{t("auth.nombreRegistro")}</Label><Input id="nombre" autoComplete="given-name" maxLength={100} value={nombre} onChange={(e) => setNombre(e.target.value)} required /></div>
                    <div className="space-y-2"><Label htmlFor="apellido">{t("auth.apellido")}</Label><Input id="apellido" autoComplete="family-name" maxLength={100} value={apellido} onChange={(e) => setApellido(e.target.value)} required /></div>
                  </div>
                )}
                <div className="space-y-2"><Label htmlFor="email">{t("auth.correo")}</Label><Input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></div>
                {modo === "registro" && (
                  <>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-2"><Label htmlFor="telefono">{t("auth.telefono")}</Label><Input id="telefono" type="tel" autoComplete="tel" maxLength={20} value={telefono} onChange={(e) => setTelefono(e.target.value)} required /></div>
                      <div className="space-y-2"><Label htmlFor="fecha">{t("auth.fecha")}</Label><Input id="fecha" type="date" autoComplete="bday" max={new Date().toISOString().slice(0, 10)} min="1900-01-02" value={fecha} onChange={(e) => setFecha(e.target.value)} required /></div>
                    </div>
                    <div className="space-y-2"><Label htmlFor="nacionalidad">{t("auth.nacionalidad")}</Label><Input id="nacionalidad" autoComplete="country-name" maxLength={80} value={nacionalidad} onChange={(e) => setNacionalidad(e.target.value)} required /></div>
                  </>
                )}
                <div className="space-y-2"><Label htmlFor="password">{t("auth.password")}</Label><Input id="password" type="password" autoComplete={modo === "ingresar" ? "current-password" : "new-password"} value={password} onChange={(e) => setPassword(e.target.value)} required /></div>
                <Button type="submit" className="w-full rounded-full shadow-[0_7px_0_0_rgba(92,13,44,0.35),0_12px_24px_rgba(92,13,44,0.22)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_9px_0_0_rgba(92,13,44,0.35),0_14px_28px_rgba(92,13,44,0.28)] active:translate-y-[5px] active:shadow-[0_2px_0_0_rgba(92,13,44,0.35),0_6px_14px_rgba(92,13,44,0.18)] disabled:translate-y-0 disabled:shadow-none" disabled={enviando}>{enviando ? t("auth.momento") : modo === "ingresar" ? t("nav.ingresar") : t("auth.crear")}</Button>
              </form>
              {modo === "registro" && <button type="button" className="mt-6 w-full rounded-full border border-primary/25 bg-primary/10 px-5 py-3 text-sm font-semibold text-primary shadow-[0_5px_0_0_rgba(92,13,44,0.16),0_10px_20px_rgba(92,13,44,0.10)] transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:bg-primary/15 hover:shadow-[0_7px_0_0_rgba(92,13,44,0.18),0_14px_24px_rgba(92,13,44,0.14)] active:translate-y-[3px] active:shadow-[0_2px_0_0_rgba(92,13,44,0.16),0_5px_12px_rgba(92,13,44,0.10)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50" onClick={() => setModo("ingresar")}>
                {t("auth.yacuenta")}
              </button>}
            </>
          )}
        </div>
    </main>
  );
}
