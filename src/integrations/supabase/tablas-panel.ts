import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type PrestadorPerfil = {
  user_id: string;
  email: string | null;
  fecha_nacimiento: string | null;
  nombre: string | null;
  apellido: string | null;
  establecimiento_id: string | null;
  created_at: string | null;
  nacionalidad: string | null;
  estado: string | null;
  telefono: string | null;
};

export type RespuestaEncuesta = {
  id: number | string;
  satisfaccion: number | null;
  motivo: string | null;
  rango_edad: string | null;
  nacionalidad: string | null;
  comentario: string | null;
  nombre: string | null;
  email: string | null;
  created_at: string | null;
  cantidad_visitantes: number | null;
};

type TablaExtendida<Row, Insert> = {
  Row: Row;
  Insert: Insert;
  Update: Partial<Row>;
  Relationships: [];
};

type InsertEncuesta = Pick<RespuestaEncuesta, "satisfaccion" | "cantidad_visitantes"> &
  Partial<Omit<RespuestaEncuesta, "id" | "created_at" | "satisfaccion" | "cantidad_visitantes">>;

type DatabaseConTablasPanel = Omit<Database, "public"> & {
  public: Omit<Database["public"], "Tables"> & {
    Tables: Omit<Database["public"]["Tables"], "prestadores" | "encuestas"> & {
      prestadores: TablaExtendida<PrestadorPerfil, Partial<PrestadorPerfil>>;
      encuestas: TablaExtendida<RespuestaEncuesta, InsertEncuesta>;
    };
  };
};

export const supabaseExtendido =
  supabase as unknown as SupabaseClient<DatabaseConTablasPanel>;
