import type { ReactNode } from "react";
import { Clock3, LogOut, RefreshCw, XCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { useIdioma } from "@/hooks/idioma-context";
import { supabase } from "@/integrations/supabase/client";

export function AccountApprovalGate({ children }: { children: ReactNode }) {
  const { session, estadoAprobacionCuenta, cargando } = useAuth();
  const { t } = useIdioma();

  if (!session) return children;

  if (cargando) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p className="text-muted-foreground">{t("auth.verificandoAprobacion")}</p>
      </main>
    );
  }

  if (estadoAprobacionCuenta === null || estadoAprobacionCuenta === "aprobada") {
    return children;
  }

  const rechazado = estadoAprobacionCuenta === "rechazada";
  const error = estadoAprobacionCuenta === "error";

  async function cerrarSesion() {
    const { error: errorSalida } = await supabase.auth.signOut();
    if (errorSalida) {
      toast.error(t("auth.errorSalir"), { description: errorSalida.message });
    }
  }

  return (
    <main className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-12">
      <section
        aria-live="polite"
        className="w-full max-w-xl rounded-3xl border border-border bg-card p-8 text-center shadow-lift md:p-12"
      >
        <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary">
          {error ? (
            <RefreshCw className="size-7" />
          ) : rechazado ? (
            <XCircle className="size-7" />
          ) : (
            <Clock3 className="size-7" />
          )}
        </div>
        <h1 className="mt-5 font-display text-2xl font-semibold">
          {error
            ? t("auth.errorAprobacionTitulo")
            : rechazado
              ? t("auth.cuentaRechazadaTitulo")
              : t("auth.cuentaPendienteTitulo")}
        </h1>
        <p className="mt-3 text-muted-foreground">
          {error
            ? t("auth.errorAprobacionTexto")
            : rechazado
              ? t("auth.cuentaRechazadaTexto")
              : t("auth.cuentaPendienteTexto")}
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          {error && (
            <Button type="button" onClick={() => window.location.reload()}>
              <RefreshCw className="mr-2 size-4" />
              {t("auth.actualizarEstado")}
            </Button>
          )}
          <Button type="button" variant="outline" onClick={cerrarSesion}>
            <LogOut className="mr-2 size-4" />
            {t("nav.salir")}
          </Button>
        </div>
      </section>
    </main>
  );
}
