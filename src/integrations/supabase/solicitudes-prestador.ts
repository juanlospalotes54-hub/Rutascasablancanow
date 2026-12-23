import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type EstadoSolicitudPrestador = "pendiente" | "aprobada" | "rechazada";

export type SolicitudPrestador = {
  user_id: string;
  nombre: string;
  apellido: string | null;
  email: string;
  fecha_nacimiento: string | null;
  nacionalidad: string | null;
  telefono: string | null;
  estado: EstadoSolicitudPrestador;
  created_at: string;
  establecimiento_id: string | null;
};

type TablaSolicitudesPrestador = {
  Row: SolicitudPrestador;
  Insert: Pick<
    SolicitudPrestador,
    "user_id" | "nombre" | "apellido" | "email" | "fecha_nacimiento" | "nacionalidad" | "telefono"
  > &
    Partial<Pick<SolicitudPrestador, "estado" | "created_at">>;
  Update: Partial<
    Pick<
      SolicitudPrestador,
      "nombre" | "apellido" | "email" | "fecha_nacimiento" | "nacionalidad" | "telefono" | "estado"
    >
  >;
  Relationships: [];
};

type BaseConSolicitudesPrestador = Omit<Database, "public"> & {
  public: Omit<Database["public"], "Tables"> & {
    Tables: Omit<Database["public"]["Tables"], "solicitudes_prestador"> & {
      solicitudes_prestador: TablaSolicitudesPrestador;
    };
  };
};

export const supabaseSolicitudesPrestador =
  supabase as unknown as SupabaseClient<BaseConSolicitudesPrestador>;
