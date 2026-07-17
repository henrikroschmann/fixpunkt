import { describe, expect, it } from "vitest";
import { splitToken } from "../domain/tokenizer";
import { calculateOrpIndex, splitForOrp } from "./orp";

describe("ORP", () => {
  it("uses Unicode code points and clamps long and empty cores", () => {
    expect(calculateOrpIndex("")).toBe(0);
    expect(calculateOrpIndex("å")).toBe(0);
    expect(calculateOrpIndex("a😀bcde")).toBe(2);
    expect(calculateOrpIndex("extraordinärt")).toBe(3);
    expect(calculateOrpIndex("pneumonoultramicroscopicsilicovolcanoconiosis")).toBe(4);
  });

  it("keeps punctuation outside the focused core", () => {
    expect(splitForOrp(splitToken("“förståelse,”"))).toEqual({ left: "“för", focus: "s", right: "tåelse,”", index: 3 });
  });

  it("returns no focus character for punctuation-only tokens", () => {
    expect(splitForOrp(splitToken("..."))).toEqual({ left: "...", focus: "", right: "", index: 0 });
  });
});
