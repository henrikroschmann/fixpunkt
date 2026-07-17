export interface TokenParts {
  raw: string;
  prefix: string;
  core: string;
  suffix: string;
}

const lexicalCharacter = /[\p{L}\p{N}]/u;
const whitespace = /^\s+$/u;

export function tokenize(text: string, locale?: string): string[] {
  const Segmenter = Intl.Segmenter;
  if (typeof Segmenter === "undefined") return text.split(/\s+/u).filter(Boolean);

  const tokens: string[] = [];
  let token = "";
  for (const segment of new Segmenter(locale, { granularity: "word" }).segment(text)) {
    if (whitespace.test(segment.segment)) {
      if (token) tokens.push(token);
      token = "";
    } else {
      token += segment.segment;
    }
  }
  if (token) tokens.push(token);
  return tokens;
}

export function splitToken(raw: string): TokenParts {
  const characters = [...raw];
  const first = characters.findIndex((character) => lexicalCharacter.test(character));
  if (first === -1) return { raw, prefix: raw, core: "", suffix: "" };

  let last = characters.length - 1;
  while (!lexicalCharacter.test(characters[last])) last -= 1;
  return {
    raw,
    prefix: characters.slice(0, first).join(""),
    core: characters.slice(first, last + 1).join(""),
    suffix: characters.slice(last + 1).join(""),
  };
}
