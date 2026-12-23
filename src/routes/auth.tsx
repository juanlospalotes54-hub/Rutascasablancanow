import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { FondoRotativo } from "@/components/FondoRotativo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useIdioma } from "@/hooks/idioma-context";
import { obtenerRolUsuario } from "@/hooks/use-auth";

export const Route = createFileRoute("/auth")({
  validateSearch: (search: Record<string, unknown>): { registro?: boolean; tipo?: "prestador" } => {
    const registro = search["registro"] === true || search["registro"] === "true";
    return {
      ...(registro ? { registro: true } : {}),
      ...(search["tipo"] === "prestador" ? { tipo: "prestador" as const } : {}),
    };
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

const NACIONALIDADES = [
  "Chilena",
  "Argentina",
  "Peruana",
  "Boliviana",
  "Brasileña",
  "Colombiana",
  "Venezolana",
  "Uruguaya",
  "Paraguaya",
  "Ecuatoriana",
  "Mexicana",
  "Estadounidense",
  "Canadiense",
  "Española",
  "Francesa",
  "Alemana",
  "Italiana",
  "Británica",
  "China",
  "Japonesa",
  "Otra",
];

const esquemaRegistro = esquema
  .extend({
    nombre: z.string().trim().min(2, "Escribe tu nombre").max(100),
    apellido: z.string().trim().min(2, "Escribe tu apellido").max(100),
    confirmar: z.string().trim(),
    fecha: z
      .string()
      .min(1, "Indica tu fecha de nacimiento")
      .refine((f) => {
        const d = new Date(f);
        const hoy = new Date();
        const min = new Date(hoy.getFullYear() - 18, hoy.getMonth(), hoy.getDate());
        return !isNaN(d.getTime()) && d.getFullYear() > 1900 && d <= min;
      }, "Debes ser mayor de 18 años"),
    nacionalidad: z.string().min(1, "Elige tu nacionalidad").max(60),
  })
  .refine((d) => d.email.toLowerCase() === d.confirmar.toLowerCase(), {
    message: "Los correos no coinciden",
  });

function Auth() {
  const { t } = useIdioma();
  const { registro, tipo } = Route.useSearch();
  const modo = registro ? "registro" : "ingresar";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [nombre, setNombre] = useState("");
  const [apellido, setApellido] = useState("");
  const [confirmar, setConfirmar] = useState("");
  const [fecha, setFecha] = useState("");
  const [nacionalidad, setNacionalidad] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [revisarCorreo, setRevisarCorreo] = useState(false);
  const navigate = useNavigate();

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    const r = esquema.safeParse({ email, password });
    if (!r.success) {
      toast.error(r.error.issues[0]?.message ?? "Datos no válidos");
      return;
    }
    if (modo === "registro") {
      const rr = esquemaRegistro.safeParse({
        email,
        password,
        nombre,
        apellido,
        confirmar,
        fecha,
        nacionalidad,
      });
      if (!rr.success) {
        toast.error(rr.error.issues[0]?.message ?? "Datos no válidos");
        return;
      }
      setEnviando(true);
      const { error } = await supabase.auth.signUp({
        email: rr.data.email,
        password: rr.data.password,
        options: {
          emailRedirectTo: window.location.origin + "/pymes",
          data: {
            nombre: rr.data.nombre,
            apellido: rr.data.apellido,
            fecha_nacimiento: rr.data.fecha,
            nacionalidad: rr.data.nacionalidad,
            tipo_cuenta: tipo === "prestador" ? "prestador" : "usuario",
            requiere_aprobacion: true,
          },
        },
      });
      setEnviando(false);
      if (error) {
        const m = error.message.toLowerCase();
        toast.error(
          m.includes("weak") || m.includes("pwned")
            ? "Esa contraseña es muy común o fue filtrada. Elige otra más segura."
            : m.includes("not allowed")
              ? "Usa un correo real que pueda recibir mensajes."
              : m.includes("registered")
                ? "Ese correo ya tiene una cuenta. Ingresa."
                : "No pudimos crear la cuenta. Intenta de nuevo.",
        );
        return;
      }
      setRevisarCorreo(true);
    } else {
      setEnviando(true);
      const { data, error } = await supabase.auth.signInWithPassword(r.data);
      if (error) {
        toast.error("Correo o contraseña incorrectos");
        setEnviando(false);
        return;
      }
      toast.success("¡Bienvenido!");
      if (!data.user) {
        setEnviando(false);
        return;
      }
      const rol = await obtenerRolUsuario(data.user);
      const destino =
        rol === "admin" ? "/admin" : rol === "prestador" ? "/panel-prestador" : "/pymes";
      setEnviando(false);
      navigate({ to: destino });
    }
  }

  return (
    <main className="relative isolate min-h-[calc(100vh-61px)] px-4 py-8 md:px-6 md:py-12">
      <FondoRotativo />
      <div className="mx-auto grid max-w-6xl overflow-hidden rounded-[1.75rem] border border-border/80 bg-card shadow-lift lg:min-h-[680px] lg:grid-cols-[1.02fr_0.98fr]">
        <div className="auth-photo-panel relative h-44 lg:hidden" aria-hidden="true">
          <div className="absolute inset-x-5 bottom-4 font-display text-xl font-semibold text-white">
            Rutas Casa Blanca
          </div>
        </div>
        <aside className="auth-photo-panel relative hidden min-h-[680px] flex-col justify-end p-10 text-white lg:flex xl:p-14">
          <div className="relative z-10">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-accent">
              {t("hero.chip")}
            </p>
            <h2 className="mt-4 max-w-lg font-display text-4xl font-semibold leading-tight xl:text-5xl">
              {t("auth.hero.titulo")}
            </h2>
            <p className="mt-4 max-w-md text-base leading-relaxed text-white/80">
              {t("auth.hero.texto")}
            </p>
          </div>
          <span className="absolute left-10 top-10 z-10 rounded-full border border-white/35 bg-white/10 px-4 py-2 text-xs font-medium tracking-wide backdrop-blur-md xl:left-14 xl:top-14">
            Casablanca · Chile
          </span>
        </aside>
        <section className="flex items-center justify-center px-6 py-9 md:px-12 md:py-12 lg:px-14">
          <div className="w-full max-w-md">
            {revisarCorreo ? (
              <div className="text-center">
                <h1 className="font-display text-3xl font-semibold">{t("auth.revisa")}</h1>
                <p className="mt-3 text-muted-foreground">
                  Te enviamos un enlace a <b>{email}</b> para confirmar tu cuenta.{" "}
                  {t("auth.esperaAprobacion")}
                </p>
              </div>
            ) : (
              <>
                <h1 className="font-display text-4xl font-semibold">
                  {modo === "ingresar" ? t("nav.ingresar") : t("auth.crear")}
                </h1>
                <p className="mt-2 text-muted-foreground">
                  {modo === "ingresar" ? t("auth.bienvenido") : t("auth.registro")}
                </p>
                <form onSubmit={enviar} className="mt-8 space-y-4">
                  {modo === "registro" && (
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor="nombre">{t("auth.nombre")}</Label>
                        <Input
                          id="nombre"
                          autoComplete="given-name"
                          maxLength={100}
                          value={nombre}
                          onChange={(e) => setNombre(e.target.value)}
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="apellido">{t("auth.apellido")}</Label>
                        <Input
                          id="apellido"
                          autoComplete="family-name"
                          maxLength={100}
                          value={apellido}
                          onChange={(e) => setApellido(e.target.value)}
                          required
                        />
                      </div>
                    </div>
                  )}
                  <div className="space-y-2">
                    <Label htmlFor="email">{t("auth.correo")}</Label>
                    <Input
                      id="email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                  {modo === "registro" && (
                    <>
                      <div className="space-y-2">
                        <Label htmlFor="confirmar">{t("auth.confirmarcorreo")}</Label>
                        <Input
                          id="confirmar"
                          type="email"
                          autoComplete="off"
                          value={confirmar}
                          onChange={(e) => setConfirmar(e.target.value)}
                          onPaste={(e) => e.preventDefault()}
                          required
                        />
                      </div>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-2">
                          <Label htmlFor="fecha">{t("auth.fecha")}</Label>
                          <Input
                            id="fecha"
                            type="date"
                            autoComplete="bday"
                            max={new Date().toISOString().slice(0, 10)}
                            min="1900-01-02"
                            value={fecha}
                            onChange={(e) => setFecha(e.target.value)}
                            required
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="nacionalidad">{t("auth.nacionalidad")}</Label>
                          <select
                            id="nacionalidad"
                            value={nacionalidad}
                            onChange={(e) => setNacionalidad(e.target.value)}
                            required
                            className="flex h-11 w-full rounded-xl border border-input bg-background px-3 text-sm shadow-xs transition focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <option value="" disabled>
                              Elige…
                            </option>
                            {NACIONALIDADES.map((n) => (
                              <option key={n} value={n}>
                                {n}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </>
                  )}
                  <div className="space-y-2">
                    <Label htmlFor="password">{t("auth.password")}</Label>
                    <Input
                      id="password"
                      type="password"
                      autoComplete={modo === "ingresar" ? "current-password" : "new-password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                  </div>
                  <Button
                    type="submit"
                    className="h-12 w-full rounded-full text-sm font-semibold shadow-md transition-all hover:-translate-y-0.5 hover:shadow-lift active:translate-y-0 disabled:translate-y-0"
                    disabled={enviando}
                  >
                    {enviando
                      ? t("auth.momento")
                      : modo === "ingresar"
                        ? t("nav.ingresar")
                        : t("auth.crear")}
                  </Button>
                </form>
              </>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
