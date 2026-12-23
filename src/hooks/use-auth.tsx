import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { supabaseSolicitudesPrestador } from "@/integrations/supabase/solicitudes-prestador";
import { supabaseSolicitudesCuenta } from "@/integrations/supabase/solicitudes-cuenta";

export type RolUsuario = "admin" | "prestador" | "usuario" | null;
export type EstadoAprobacionCuenta = "pendiente" | "aprobada" | "rechazada" | "error" | null;
type CuentaOperativa = { id_cuenta: number | null; rol: string | null };

/** Función que obtiene el rol desde cuentas_operativas y roles (has_role) del usuario autenticado */
export async function obtenerRolUsuario(user: {
  id: string;
  email?: string | null;
}): Promise<RolUsuario> {
  if (!user) return null;
  let rol: RolUsuario = null;
  let esMunicipalidad = false;

  const { data: municipal, error: errorRol } = await supabase.rpc("has_role", {
    _user_id: user.id,
    _role: "municipalidad",
  });
  if (errorRol) {
    console.error("No se pudo verificar el rol municipal", {
      code: errorRol.code,
      message: errorRol.message,
    });
  } else {
    esMunicipalidad = municipal === true;
  }

  const { data: cuentaData, error: errorCuenta } = await supabase
    .from("cuentas_operativas" as never)
    .select("rol")
    .eq("email", user.email ?? "")
    .maybeSingle();

  if (errorCuenta) {
    console.error("No se pudo consultar la cuenta operativa", {
      code: errorCuenta.code,
      message: errorCuenta.message,
    });
  } else if (cuentaData) {
    const cuenta = cuentaData as unknown as Pick<CuentaOperativa, "rol">;
    if (cuenta.rol === "admin") rol = "admin";
    else if (cuenta.rol === "prestador") rol = "prestador";
  }

  if (!rol) {
    const { data: solicitud, error } = await supabaseSolicitudesPrestador
      .from("solicitudes_prestador")
      .select("estado")
      .eq("user_id", user.id)
      .maybeSingle();

    if (error) {
      console.error("No se pudo consultar la aprobación del prestador", {
        code: error.code,
        message: error.message,
      });
    } else if (solicitud?.estado === "aprobada") {
      rol = "prestador";
    }
  }

  if (!rol) {
    if (esMunicipalidad || user.email === "administrador@municipalidad.cl" || user.id === "7") {
      rol = "admin";
    } else if (user.email === "prestador@pyme.cl" || user.id === "4") {
      rol = "prestador";
    } else {
      rol = "usuario";
    }
  }

  return rol;
}

type AuthState = {
  session: Session | null;
  esMunicipalidad: boolean;
  rol: RolUsuario;
  idCuenta: number | null;
  estadoAprobacionCuenta: EstadoAprobacionCuenta;
  cargando: boolean;
};

const Ctx = createContext<AuthState>({
  session: null,
  esMunicipalidad: false,
  rol: null,
  idCuenta: null,
  estadoAprobacionCuenta: null,
  cargando: true,
});

/** Único suscriptor a los cambios de sesión de la app. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const qc = useQueryClient();
  const [state, setState] = useState<AuthState>({
    session: null,
    esMunicipalidad: false,
    rol: null,
    idCuenta: null,
    estadoAprobacionCuenta: null,
    cargando: true,
  });

  useEffect(() => {
    async function cargar(session: Session | null) {
      let esMunicipalidad = false;
      let rol: RolUsuario = null;
      let idCuenta: number | null = null;
      let estadoAprobacionCuenta: EstadoAprobacionCuenta = null;

      if (session) {
        rol = await obtenerRolUsuario(session.user);
        esMunicipalidad = rol === "admin";

        if (!esMunicipalidad) {
          const { data: solicitudCuenta, error: errorSolicitudCuenta } =
            await supabaseSolicitudesCuenta
              .from("solicitudes_cuenta")
              .select("estado")
              .eq("user_id", session.user.id)
              .maybeSingle();

          if (errorSolicitudCuenta) {
            console.error("No se pudo consultar la aprobación de la cuenta", {
              code: errorSolicitudCuenta.code,
              message: errorSolicitudCuenta.message,
            });
            estadoAprobacionCuenta = "error";
          } else if (solicitudCuenta) {
            estadoAprobacionCuenta = solicitudCuenta.estado;
          } else if (session.user.user_metadata["requiere_aprobacion"] === true) {
            estadoAprobacionCuenta = "error";
          }
        }

        const { data: cuentaData, error: errorCuenta } = await supabase
          .from("cuentas_operativas" as never)
          .select("id_cuenta")
          .eq("email", session.user.email ?? "")
          .maybeSingle();

        if (errorCuenta) {
          console.error("No se pudo consultar el ID de la cuenta operativa", {
            code: errorCuenta.code,
            message: errorCuenta.message,
          });
        } else if (cuentaData) {
          idCuenta = (cuentaData as unknown as Pick<CuentaOperativa, "id_cuenta">).id_cuenta;
        }

        if (!idCuenta) {
          if (rol === "admin") idCuenta = 7;
          else if (rol === "prestador") idCuenta = 4;
        }
      }

      setState({
        session,
        esMunicipalidad,
        rol,
        idCuenta,
        estadoAprobacionCuenta,
        cargando: false,
      });
    }
    supabase.auth.getSession().then(({ data }) => cargar(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      void cargar(session);
      router.invalidate();
      if (event !== "SIGNED_OUT") qc.invalidateQueries();
    });
    return () => sub.subscription.unsubscribe();
  }, [router, qc]);

  return <Ctx.Provider value={state}>{children}</Ctx.Provider>;
}

export const useAuth = () => useContext(Ctx);
