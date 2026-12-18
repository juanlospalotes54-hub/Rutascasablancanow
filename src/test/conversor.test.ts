import { describe, expect, it } from "vitest";
import { aClp, desdeClp, tarifaTaxi } from "@/lib/conversor";

describe("conversor", () => {
  it("convierte dólares, euros, yuanes y reales a CLP", () => {
    expect(aClp(10, "USD", { USD: 950, EUR: 1030, CNY: 130, BRL: 180 })).toBe(9500);
    expect(aClp(10, "EUR", { USD: 950, EUR: 1030, CNY: 130, BRL: 180 })).toBe(10300);
    expect(aClp(10, "CNY", { USD: 950, EUR: 1030, CNY: 130, BRL: 180 })).toBe(1300);
    expect(aClp(10, "BRL", { USD: 950, EUR: 1030, CNY: 130, BRL: 180 })).toBe(1800);
  });
  it("ignora montos negativos", () => expect(aClp(-5, "USD")).toBe(0));
  it("convierte CLP a otras monedas", () => {
    expect(desdeClp(9500, "USD", { USD: 950, EUR: 1030, CNY: 130, BRL: 180 })).toBe(10);
    expect(desdeClp(1300, "CNY", { USD: 950, EUR: 1030, CNY: 130, BRL: 180 })).toBe(10);
  });
  it("estima taxi por km", () => expect(tarifaTaxi(4)).toBe(5700));
  it("redondea la conversión a pesos enteros", () => {
    expect(aClp(1.5, "USD", { USD: 1.1, EUR: 1, CNY: 1, BRL: 1 })).toBe(2);
  });
  it("rechaza montos no finitos al convertir a CLP", () => {
    expect(aClp(Number.NaN, "USD")).toBe(0);
    expect(aClp(Number.POSITIVE_INFINITY, "USD")).toBe(0);
  });
  it("limita la conversión desde CLP a dos decimales", () => {
    expect(desdeClp(1000, "USD", { USD: 3, EUR: 1, CNY: 1, BRL: 1 })).toBe(333.33);
  });
  it("rechaza montos negativos o no finitos al convertir desde CLP", () => {
    expect(desdeClp(-1, "USD")).toBe(0);
    expect(desdeClp(Number.POSITIVE_INFINITY, "USD")).toBe(0);
  });
});
