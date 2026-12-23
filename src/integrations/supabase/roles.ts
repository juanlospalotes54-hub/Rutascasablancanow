import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

type DatabaseConFirmaRol = Omit<Database, "public"> & {
  public: Omit<Database["public"], "Functions"> & {
    Functions: Omit<Database["public"]["Functions"], "has_role"> & {
      has_role: {
        Args: {
          p_user_id: string;
          p_role: Database["public"]["Enums"]["app_role"];
        };
        Returns: boolean;
      };
    };
  };
};

const supabaseConFirmaRol = supabase as unknown as SupabaseClient<DatabaseConFirmaRol>;

export function verificarRolMunicipal(userId: string) {
  return supabaseConFirmaRol.rpc("has_role", {
    p_user_id: userId,
    p_role: "municipalidad",
  });
}
