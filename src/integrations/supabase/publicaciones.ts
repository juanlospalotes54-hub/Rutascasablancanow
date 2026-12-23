import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type TipoPublicacion = "general" | "promocion" | "evento" | "novedad";

export type PublicacionAprobada = {
  id_publicacion: string;
  titulo: string;
  contenido: string;
  tipo_publicacion: TipoPublicacion;
  estado: "aprobada";
  fecha: string;
};

type PublicacionInsert = Omit<PublicacionAprobada, "id_publicacion" | "estado"> & {
  id_publicacion?: string;
  estado?: "pendiente" | "aprobada" | "rechazada";
};

type PublicacionesTable = {
  Row: PublicacionAprobada;
  Insert: PublicacionInsert;
  Update: Partial<PublicacionInsert>;
  Relationships: [];
};

type DatabaseConPublicaciones = Omit<Database, "public"> & {
  public: Omit<Database["public"], "Tables"> & {
    Tables: Omit<Database["public"]["Tables"], "publicaciones"> & {
      publicaciones: PublicacionesTable;
    };
  };
};

export const supabasePublicaciones =
  supabase as unknown as SupabaseClient<DatabaseConPublicaciones>;
