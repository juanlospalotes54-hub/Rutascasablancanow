import { useEffect, useState, type ReactNode } from "react";
import { Ctx, DICTS, type Idioma } from "@/hooks/idioma-context";

export function IdiomaProvider({ children }: { children: ReactNode }) {
  const [idioma, setIdiomaState] = useState<Idioma>("es");
  useEffect(() => {
    const g = localStorage.getItem("idioma");
    if (g && g in DICTS) setIdiomaState(g as Idioma);
  }, []);
  useEffect(() => { document.documentElement.lang = idioma === "pt" ? "pt-BR" : idioma === "zh" ? "zh-CN" : idioma; }, [idioma]);
  const setIdioma = (i: Idioma) => { setIdiomaState(i); localStorage.setItem("idioma", i); };
  return <Ctx.Provider value={{ idioma, setIdioma, t: (k) => DICTS[idioma][k] ?? DICTS.es[k] }}>{children}</Ctx.Provider>;
}
