import { describe, expect, it } from "vitest";
import { traducirConArgos } from "@/lib/argos-translate";

describe("traducirConArgos", () => {
  it("envía el texto y los idiomas a la instancia Argos y devuelve su traducción", async () => {
    const fetcher: typeof fetch = async (input, init) => {
      expect(String(input)).toBe("https://argos.example/api/translate");
      expect(init?.method).toBe("POST");
      expect(JSON.parse(String(init?.body))).toEqual({
        q: "Hola mundo",
        source: "es",
        target: "en",
        format: "text",
      });
      return new Response(JSON.stringify({ translatedText: "Hello world" }), { status: 200 });
    };

    await expect(
      traducirConArgos(
        {
          texto: "Hola mundo",
          origen: "es",
          destino: "en",
          endpoint: "https://argos.example/api/",
        },
        fetcher,
      ),
    ).resolves.toBe("Hello world");
  });

  it("muestra un error claro cuando Argos limita las solicitudes", async () => {
    let intentos = 0;
    const fetcher: typeof fetch = async () => {
      intentos += 1;
      return new Response(null, { status: 429 });
    };

    await expect(
      traducirConArgos(
        {
          texto: "Hola",
          origen: "es",
          destino: "en",
          endpoint: "https://argos.example",
        },
        fetcher,
      ),
    ).rejects.toThrow("El servicio de traducción está ocupado");
    expect(intentos).toBe(1);
  });

  it("reintenta una caída de red transitoria", async () => {
    let intentos = 0;
    const fetcher: typeof fetch = async () => {
      intentos += 1;
      if (intentos === 1) throw new TypeError("fetch failed");
      return new Response(JSON.stringify({ translatedText: "Hello" }), { status: 200 });
    };

    await expect(
      traducirConArgos(
        {
          texto: "Hola",
          origen: "es",
          destino: "en",
          endpoint: "https://argos.example",
        },
        fetcher,
      ),
    ).resolves.toBe("Hello");
    expect(intentos).toBe(2);
  });

  it("explica cuando el servicio no se puede alcanzar tras los reintentos", async () => {
    let intentos = 0;
    const fetcher: typeof fetch = async () => {
      intentos += 1;
      throw new TypeError("fetch failed");
    };

    await expect(
      traducirConArgos(
        {
          texto: "Hola",
          origen: "es",
          destino: "en",
          endpoint: "https://argos.example",
        },
        fetcher,
      ),
    ).rejects.toThrow("No se pudo conectar con el servicio de traducción");
    expect(intentos).toBe(3);
  });

  it("reintenta errores temporales del servidor y los informa claramente", async () => {
    let intentos = 0;
    const fetcher: typeof fetch = async () => {
      intentos += 1;
      return new Response(null, { status: 503 });
    };

    await expect(
      traducirConArgos(
        {
          texto: "Hola",
          origen: "es",
          destino: "en",
          endpoint: "https://argos.example",
        },
        fetcher,
      ),
    ).rejects.toThrow("no está disponible (HTTP 503)");
    expect(intentos).toBe(3);
  });
});
