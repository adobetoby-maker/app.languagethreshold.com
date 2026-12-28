// Text representation for the private sm-AS listening test. Preserve the difference
// between macrons and short vowels, and between an apostrophe and a word boundary.
export function samoaSentence(text: string) {
  return text
    .normalize("NFC")
    .toLowerCase()
    .replace(/[ʻ’‘ʼ`]/gu, "'")
    .trim()
    .replace(/\s+/gu, " ");
}

// Model token IDs, including its blank token (0) between letters.
const ids: Record<string, number> = {
  " ": 23,
  "'": 24,
  "-": 7,
  a: 17,
  e: 13,
  f: 11,
  g: 1,
  h: 16,
  i: 10,
  k: 20,
  l: 12,
  m: 6,
  n: 19,
  o: 0,
  p: 8,
  r: 9,
  s: 25,
  t: 14,
  u: 5,
  v: 4,
  ā: 15,
  ē: 2,
  ī: 21,
  ō: 3,
  ū: 22,
};
// Approximate common borrowed letters in names. Never fold Samoan long vowels.
const borrowed: Record<string, string> = {
  b: "p",
  c: "k",
  d: "t",
  j: "s",
  q: "k",
  w: "v",
  x: "ks",
  y: "i",
  z: "s",
};
const digits = ["selo", "tasi", "lua", "tolu", "fā", "lima", "ono", "fitu", "valu", "iva"];

export function samoaInputs(sentence: string) {
  if (sentence.length > 1500) throw new Error("Split this sentence into shorter lines.");
  const words = samoaSentence(sentence)
    .replace(/[bcdjqwxyz]/g, (c) => borrowed[c])
    .replace(/[0-9]/g, (d) => " " + digits[Number(d)] + " ")
    .replace(/[^\p{L}'-]+/gu, " ")
    .trim()
    .split(/\s+/u);
  const parts: string[] = [];
  let part = "";
  for (const word of words) {
    if (word.length > 80) throw new Error("Word is too long.");
    if (part && part.length + word.length > 79) {
      parts.push(part);
      part = "";
    }
    part = part ? part + " " + word : word;
  }
  if (part) parts.push(part);
  if (!parts.length || parts.length > 20) throw new Error("No playable sentence.");
  return parts.map((line) => {
    if (!/[aeiouāēīōū]/.test(line)) throw new Error("No vowel.");
    // Very short inputs need padding for the model's relative attention window.
    const letters = line.padEnd(3, " ");
    const tokens = new Int32Array(letters.length * 2 + 1);
    for (let i = 0; i < letters.length; i++) {
      const id = ids[letters[i]];
      if (id === undefined) throw new Error("Unsupported character.");
      tokens[2 * i + 1] = id;
    }
    return tokens;
  });
}

export function samoaWav(samples: Int16Array, rate = 16000) {
  const header = new ArrayBuffer(44);
  const view = new DataView(header);
  view.setUint32(0, 0x52494646);
  view.setUint32(4, 36 + samples.byteLength, true);
  view.setUint32(8, 0x57415645);
  view.setUint32(12, 0x666d7420);
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  view.setUint32(36, 0x64617461);
  view.setUint32(40, samples.byteLength, true);
  return new Blob([header, samples as Int16Array<ArrayBuffer>], { type: "audio/wav" });
}
