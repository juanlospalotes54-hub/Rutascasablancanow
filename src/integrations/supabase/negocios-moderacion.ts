import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export const ESTADOS_NEGOCIO = ["pendiente", "aprobada", "rechazada"] as const;
export type EstadoNegocio = (typeof ESTADOS_NEGOCIO)[number];
export const BUCKET_IMAGENES_NEGOCIOS = "negocios-imagenes";

type NegociosTable = Database["public"]["Tables"]["negocios"];
type NegociosModerables = {
  Row: NegociosTable["Row"] & {
    estado: EstadoNegocio;
    imagenes: string[];
    direccion: string | null;
    imagen_principal: string | null;
    fecha_revision: string | null;
    revisado_por: string | null;
    comentario_revision: string | null;
  };
  Insert: NegociosTable["Insert"] & {
    estado?: EstadoNegocio;
    imagenes?: string[];
    direccion?: string | null;
    imagen_principal?: string | null;
    fecha_revision?: string | null;
    revisado_por?: string | null;
    comentario_revision?: string | null;
  };
  Update: NegociosTable["Update"] & {
    estado?: EstadoNegocio;
    imagenes?: string[];
    direccion?: string | null;
    imagen_principal?: string | null;
    fecha_revision?: string | null;
    revisado_por?: string | null;
    comentario_revision?: string | null;
  };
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
  const { urls, rutasNoAutorizadas } = await firmarImagenesNegocioParcial(rutas);
  if (rutasNoAutorizadas.length > 0) {
    throw new Error("Supabase Storage no autorizó una o más fotos.");
  }
  return urls;
}

export async function firmarImagenesNegocioParcial(
  rutas: string[],
): Promise<{ urls: Map<string, string>; rutasNoAutorizadas: string[] }> {
  const rutasUnicas = [...new Set(rutas)];
  if (rutasUnicas.length === 0) return { urls: new Map(), rutasNoAutorizadas: [] };

  const urls = new Map<string, string>();
  const rutasNoAutorizadas: string[] = [];
  for (let inicio = 0; inicio < rutasUnicas.length; inicio += 100) {
    const { data, error } = await supabase.storage
      .from(BUCKET_IMAGENES_NEGOCIOS)
      .createSignedUrls(rutasUnicas.slice(inicio, inicio + 100), 60 * 60);
    if (error) throw error;
    data.forEach(({ path, signedUrl }) => {
      if (path && signedUrl) urls.set(path, signedUrl);
      else if (path) rutasNoAutorizadas.push(path);
    });
  }
  return { urls, rutasNoAutorizadas };
}
