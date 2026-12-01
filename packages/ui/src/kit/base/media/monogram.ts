import { identityTints } from "../../../catalog";

/** Keep the identity and its tint stable across rows, renders and themes. */
export function monogramOf(name: string) {
  const words = name.normalize("NFC").match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}]*/gu);
  if (!words?.length) return undefined;
  const first = words[0]!;
  const last = words.at(-1)!;
  const initial = (word: string) => word.match(/^.[\p{M}]*/u)![0];
  const initials = words.length === 1 ? initial(first) : initial(first) + initial(last);
  let hash = 0;
  for (const char of words.join(" ").toLowerCase()) hash = (Math.imul(hash, 31) + char.codePointAt(0)!) | 0;
  return { initials: initials.toUpperCase(), tint: identityTints[(hash >>> 0) % identityTints.length]! };
}
