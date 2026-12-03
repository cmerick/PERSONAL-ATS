import { describe, expect, it } from "vitest";
import { sha256 } from "../src/modules/shared/utils/hash.js";
import { buildIdentityKey, looksLikeDuplicateIdentity } from "../src/modules/shared/utils/identity.js";

describe("identificação de duplicidades", () => {
  it("gera o mesmo hash para o mesmo conteúdo", () => {
    const a = sha256(Buffer.from("curriculo-pdf"));
    const b = sha256(Buffer.from("curriculo-pdf"));
    const c = sha256(Buffer.from("outro-curriculo"));

    expect(a).toBe(b);
    expect(a).not.toBe(c);
  });

  it("identifica o mesmo candidato por e-mail, não apenas pelo nome", () => {
    expect(
      looksLikeDuplicateIdentity(
        { email: "ana@email.com", phone: null },
        { email: "ANA@email.com", phone: "11999999999" },
      ),
    ).toBe(true);

    expect(
      looksLikeDuplicateIdentity(
        { email: "ana@email.com" },
        { email: "bruno@email.com" },
      ),
    ).toBe(false);
  });

  it("não gera chave de identidade só com nome", () => {
    expect(buildIdentityKey(null, null)).toBeNull();
  });
});
