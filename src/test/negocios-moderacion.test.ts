import { beforeEach, describe, expect, it, vi } from "vitest";

const { createSignedUrls } = vi.hoisted(() => ({
  createSignedUrls: vi.fn(),
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    storage: {
      from: () => ({ createSignedUrls }),
    },
  },
}));

import {
  firmarImagenesNegocio,
  firmarImagenesNegocioParcial,
} from "@/integrations/supabase/negocios-moderacion";

describe("firmarImagenesNegocio", () => {
  beforeEach(() => createSignedUrls.mockReset());

  it("conserva URLs accesibles cuando otra foto está bloqueada por Storage", async () => {
    createSignedUrls.mockResolvedValue({
      data: [
        { path: "usuario/negocio/foto.jpg", signedUrl: "https://storage/foto.jpg", error: null },
        { path: "usuario/negocio/privada.jpg", signedUrl: null, error: "Unauthorized" },
      ],
      error: null,
    });

    const resultado = await firmarImagenesNegocioParcial([
      "usuario/negocio/foto.jpg",
      "usuario/negocio/privada.jpg",
    ]);

    expect(resultado.urls.get("usuario/negocio/foto.jpg")).toBe("https://storage/foto.jpg");
    expect(resultado.rutasNoAutorizadas).toEqual(["usuario/negocio/privada.jpg"]);
  });

  it("mantiene el error explícito en el flujo estricto de firma", async () => {
    createSignedUrls.mockResolvedValue({
      data: [{ path: "usuario/negocio/privada.jpg", signedUrl: null, error: "Unauthorized" }],
      error: null,
    });

    await expect(firmarImagenesNegocio(["usuario/negocio/privada.jpg"])).rejects.toThrow(
      "Supabase Storage no autorizó una o más fotos.",
    );
  });
});
