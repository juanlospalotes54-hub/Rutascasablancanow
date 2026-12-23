import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { traducirConArgos } from "@/lib/argos-translate";

const idiomas = ["es", "en", "fr", "pt"] as const;
const entradaTraduccion = z.object({
  texto: z.string().trim().min(1).max(800),
  origen: z.enum(idiomas),
  destino: z.enum(idiomas),
});

export const traducirTexto = createServerFn({ method: "POST" })
  .validator(entradaTraduccion)
  .handler(async ({ data }) => {
    if (data.origen === data.destino) return data.texto;

    const endpoint = process.env["ARGOS_TRANSLATE_URL"]?.trim();
    if (!endpoint) {
      throw new Error(
        "Argos Translate no está configurado. Define ARGOS_TRANSLATE_URL con la URL base de tu instancia LibreTranslate.",
      );
    }
    return traducirConArgos({
      texto: data.texto,
      origen: data.origen,
      destino: data.destino,
      endpoint,
    });
  });
