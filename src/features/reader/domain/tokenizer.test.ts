import { describe, expect, it } from "vitest";
import { splitToken, tokenize } from "./tokenizer";

describe("tokenizer", () => {
  it("keeps punctuation with its visible token while splitting whitespace", () => {
    expect(tokenize('Hej, världen!  Nästa rad.')).toEqual(["Hej,", "världen!", "Nästa", "rad."]);
  });

  it("separates surrounding punctuation without losing it", () => {
    expect(splitToken('“Hej!”')).toEqual({ raw: '“Hej!”', prefix: "“", core: "Hej", suffix: "!”" });
  });

  it("preserves apostrophes and hyphens inside a lexical core", () => {
    expect(splitToken("l'esprit-critique")).toMatchObject({ core: "l'esprit-critique" });
  });

  it("handles punctuation-only and emoji-surrounded tokens", () => {
    expect(splitToken("... ")).toMatchObject({ core: "" });
    expect(splitToken("🙂räv!🙂")).toMatchObject({ prefix: "🙂", core: "räv", suffix: "!🙂" });
  });
});
