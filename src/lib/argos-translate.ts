import { z } from "zod";

const respuestaArgos = z.object({
  translatedText: z.string().trim().min(1),
});
const MAX_INTENTOS = 3;
const TIEMPO_LIMITE_MS = 10_000;
const ESPERAS_REINTENTO_MS = [300, 900] as const;

function esFalloDeConexion(error: unknown) {
  return error instanceof TypeError || (error instanceof Error && error.name === "AbortError");
}

function esperar(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

export async function traducirConArgos(
  {
    texto,
    origen,
    destino,
    endpoint,
  }: {
    texto: string;
    origen: string;
    destino: string;
    endpoint: string;
  },
  fetcher: typeof fetch = fetch,
) {
  const url = new URL(endpoint);
  if (
    url.protocol !== "https:" &&
    !(url.protocol === "http:" && ["localhost", "127.0.0.1", "::1"].includes(url.hostname))
  ) {
    throw new Error("La instancia Argos debe usar HTTPS, excepto localhost durante el desarrollo.");
  }
  if (url.search || url.hash) {
    throw new Error("Configura ARGOS_TRANSLATE_URL como URL base, sin parámetros.");
  }
  url.pathname = `${url.pathname.replace(/\/+$/, "")}/translate`;

  let response: Response | undefined;
  for (let intento = 0; intento < MAX_INTENTOS; intento += 1) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), TIEMPO_LIMITE_MS);
    try {
      response = await fetcher(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ q: texto, source: origen, target: destino, format: "text" }),
        signal: controller.signal,
      });
    } catch (cause) {
      if (intento < MAX_INTENTOS - 1 && esFalloDeConexion(cause)) {
        await esperar(ESPERAS_REINTENTO_MS[intento]!);
        continue;
      }
      if (esFalloDeConexion(cause)) {
        throw new Error(
          "No se pudo conectar con el servicio de traducción. Comprueba que Argos/LibreTranslate esté disponible e inténtalo de nuevo.",
          { cause },
        );
      }
      throw cause;
    } finally {
      clearTimeout(timeout);
    }

    if (response.ok) break;
    if (response.status === 429) {
      throw new Error(
        "El servicio de traducción está ocupado. Espera un momento e inténtalo otra vez.",
      );
    }
    if (response.status === 400) {
      throw new Error("Argos no puede traducir esta combinación de idiomas o frase.");
    }
    if (response.status < 500 || intento === MAX_INTENTOS - 1) {
      throw new Error(`El servicio de traducción no está disponible (HTTP ${response.status}).`);
    }
    await esperar(ESPERAS_REINTENTO_MS[intento]!);
  }

  if (!response?.ok) {
    throw new Error("El servicio de traducción no respondió. Inténtalo de nuevo.");
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch (cause) {
    if (cause instanceof SyntaxError) {
      throw new Error("El servidor Argos devolvió una respuesta inválida.", { cause });
    }
    throw cause;
  }
  const parsed = respuestaArgos.safeParse(payload);
  if (!parsed.success) {
    throw new Error("El servidor Argos no devolvió una traducción válida.");
  }
  return parsed.data.translatedText;
}
