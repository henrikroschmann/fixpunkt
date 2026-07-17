import type { TokenParts } from "../domain/tokenizer";

export interface OrpSplit {
  left: string;
  focus: string;
  right: string;
  index: number;
}

export function calculateOrpIndex(core: string): number {
  const length = [...core].length;
  if (length <= 1) return 0;
  if (length <= 5) return 1;
  if (length <= 9) return 2;
  if (length <= 13) return 3;
  return Math.min(4, length - 1);
}

export function splitForOrp({ prefix, core, suffix }: TokenParts): OrpSplit {
  const characters = [...core];
  if (characters.length === 0) return { left: prefix, focus: "", right: suffix, index: 0 };
  const index = Math.min(calculateOrpIndex(core), characters.length - 1);
  return {
    left: prefix + characters.slice(0, index).join(""),
    focus: characters[index],
    right: characters.slice(index + 1).join("") + suffix,
    index,
  };
}
