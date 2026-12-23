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

export type ResultadoImagenesNegocio = {
  urls: Map<string, string>;
  rutasNoAutorizadas: string[];
};

export async function firmarImagenesNegocioParcial(
  rutas: string[],
): Promise<ResultadoImagenesNegocio> {
  if (rutas.length === 0) return { urls: new Map(), rutasNoAutorizadas: [] };
  const urls = new Map<string, string>();
  const rutasNoAutorizadas: string[] = [];
  const rutasUnicas = [...new Set(rutas)];
  for (let inicio = 0; inicio < rutasUnicas.length; inicio += 100) {
    const rutasDelGrupo = rutasUnicas.slice(inicio, inicio + 100);
    const { data, error } = await supabase.storage
      .from(BUCKET_IMAGENES_NEGOCIOS)
      .createSignedUrls(rutasDelGrupo, 60 * 60);
    if (error) throw error;
    const urlsDelGrupo = new Map<string, string>();
    data.forEach(({ path, signedUrl }) => {
      if (path && signedUrl) urlsDelGrupo.set(path, signedUrl);
    });
    for (const ruta of rutasDelGrupo) {
      const url = urlsDelGrupo.get(ruta);
      if (url) {
        urls.set(ruta, url);
      } else {
        rutasNoAutorizadas.push(ruta);
      }
    }
  }
  return { urls, rutasNoAutorizadas };
}

export async function firmarImagenesNegocio(rutas: string[]): Promise<Map<string, string>> {
  const resultado = await firmarImagenesNegocioParcial(rutas);
  if (resultado.rutasNoAutorizadas.length > 0) {
    throw new Error(
      "Supabase Storage no autorizó una o más fotos. Verifica la política SELECT para imágenes de negocios aprobados y de sus propietarios.",
    );
  }
  return resultado.urls;
}
