import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export const ESTADOS_NEGOCIO = ["pendiente", "aprobada", "rechazada"] as const;
export type EstadoNegocio = (typeof ESTADOS_NEGOCIO)[number];
export const BUCKET_IMAGENES_NEGOCIOS = "negocios-imagenes";

type NegociosTable = Database["public"]["Tables"]["negocios"];
type NegociosModerables = {
  Row: NegociosTable["Row"] & { estado: EstadoNegocio; imagenes: string[] };
  Insert: NegociosTable["Insert"] & { estado?: EstadoNegocio; imagenes?: string[] };
  Update: NegociosTable["Update"] & { estado?: EstadoNegocio; imagenes?: string[] };
  Relationships: NegociosTable["Relationships"];
};
export type NegocioModerable = NegociosModerables["Row"];
type DatabaseConModeracion = Omit<Database, "public"> & {
  public: Omit<Database["public"], "Tables"> & {
    Tables: Omit<Database["public"]["Tables"], "negocios"> & {
      negocios: NegociosModerables;
    };
  };
};

// Extiende los tipos generados mientras se regeneran desde el esquema actualizado.
export const supabaseNegocios = supabase as unknown as SupabaseClient<DatabaseConModeracion>;

export async function firmarImagenesNegocio(rutas: string[]): Promise<Map<string, string>> {
  if (rutas.length === 0) return new Map();
  const urls = new Map<string, string>();
  for (let inicio = 0; inicio < rutas.length; inicio += 100) {
    const { data, error } = await supabase.storage
      .from(BUCKET_IMAGENES_NEGOCIOS)
      .createSignedUrls(rutas.slice(inicio, inicio + 100), 60 * 60);
    if (error) throw error;
    data.forEach(({ path, signedUrl }) => {
      if (path && signedUrl) urls.set(path, signedUrl);
    });
  }
  return urls;
}
