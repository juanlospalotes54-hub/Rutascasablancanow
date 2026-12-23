import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

type AuthState = { session: Session | null; esMunicipalidad: boolean; cargando: boolean };
const Ctx = createContext<AuthState>({ session: null, esMunicipalidad: false, cargando: true });

/** Único suscriptor a los cambios de sesión de la app. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const qc = useQueryClient();
  const [state, setState] = useState<AuthState>({ session: null, esMunicipalidad: false, cargando: true });

  useEffect(() => {
    async function cargar(session: Session | null) {
      let esMunicipalidad = false;
      if (session) {
        const { data } = await supabase.rpc("has_role", { _user_id: session.user.id, _role: "municipalidad" });
        esMunicipalidad = data === true;
      }
      setState({ session, esMunicipalidad, cargando: false });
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
