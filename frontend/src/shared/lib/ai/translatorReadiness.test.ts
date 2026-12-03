import { describe, expect, it } from "vitest";
import { getTranslatorReadiness } from "./translator";

describe("estado do tradutor", () => {
  it("marca pronto quando os pacotes locais já existem", () => {
    expect(
      getTranslatorReadiness({
        supported: true,
        ptToEn: "available",
        enToPt: "available",
        detector: "available",
      }),
    ).toBe("ready");
  });

  it("marca pendente quando ainda falta baixar", () => {
    expect(
      getTranslatorReadiness({
        supported: true,
        ptToEn: "downloadable",
        enToPt: "available",
        detector: "available",
      }),
    ).toBe("pending");
  });

  it("marca indisponível sem a API", () => {
    expect(
      getTranslatorReadiness({
        supported: false,
        ptToEn: "unsupported",
        enToPt: "unsupported",
        detector: "unsupported",
      }),
    ).toBe("unavailable");
  });

  it("marca pronto se a instância já está aberta", () => {
    expect(
      getTranslatorReadiness(
        {
          supported: true,
          ptToEn: "downloading",
          enToPt: "available",
          detector: "available",
        },
        true,
      ),
    ).toBe("ready");
  });
});
