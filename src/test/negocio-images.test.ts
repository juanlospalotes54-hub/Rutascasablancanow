import { describe, expect, it } from "vitest";
import { MAX_NEGOCIO_IMAGE_SIZE, validarImagenesNegocio } from "@/lib/negocio-images";

describe("validarImagenesNegocio", () => {
  it("permite completar el máximo de cinco imágenes", () => {
    const archivos = Array.from({ length: 3 }, () => ({ type: "image/jpeg", size: 1024 }));
    expect(validarImagenesNegocio(archivos, 2)).toBeNull();
  });

  it("rechaza más de cinco imágenes contando las ya seleccionadas", () => {
    expect(validarImagenesNegocio([{ type: "image/png", size: 1024 }], 5)).toBe("maximo");
  });

  it("rechaza formatos no admitidos y archivos sobre el límite de tamaño", () => {
    expect(validarImagenesNegocio([{ type: "image/gif", size: 1024 }], 0)).toBe("tipo");
    expect(
      validarImagenesNegocio([{ type: "image/webp", size: MAX_NEGOCIO_IMAGE_SIZE + 1 }], 0),
    ).toBe("tamano");
  });
});
