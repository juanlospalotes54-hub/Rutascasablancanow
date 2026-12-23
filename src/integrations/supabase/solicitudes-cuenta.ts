import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type EstadoSolicitudCuenta = "pendiente" | "aprobada" | "rechazada";

export type SolicitudCuenta = {
  user_id: string;
  nombre: string;
  email: string;
  estado: EstadoSolicitudCuenta;
  created_at: string;
};

type TablaSolicitudesCuenta = {
  Row: SolicitudCuenta;
  Insert: Pick<SolicitudCuenta, "user_id" | "nombre" | "email"> &
    Partial<Pick<SolicitudCuenta, "estado" | "created_at">>;
  Update: Partial<Pick<SolicitudCuenta, "estado">>;
  Relationships: [];
};

type BaseConSolicitudesCuenta = Omit<Database, "public"> & {
  public: Omit<Database["public"], "Tables"> & {
    Tables: Omit<Database["public"]["Tables"], "solicitudes_cuenta"> & {
      solicitudes_cuenta: TablaSolicitudesCuenta;
    };
  };
};

export const supabaseSolicitudesCuenta =
  supabase as unknown as SupabaseClient<BaseConSolicitudesCuenta>;
