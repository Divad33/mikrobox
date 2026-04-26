/**
 * RouterOS API word/length encoding.
 * Reference: https://wiki.mikrotik.com/wiki/Manual:API#Protocol
 */

export function encodeLength(len: number): Uint8Array {
  if (len < 0) throw new Error("Length cannot be negative");
  if (len < 0x80) {
    return new Uint8Array([len]);
  }
  if (len < 0x4000) {
    const v = len | 0x8000;
    return new Uint8Array([(v >> 8) & 0xff, v & 0xff]);
  }
  if (len < 0x200000) {
    const v = len | 0xc00000;
    return new Uint8Array([(v >> 16) & 0xff, (v >> 8) & 0xff, v & 0xff]);
  }
  if (len < 0x10000000) {
    const v = len | 0xe0000000;
    return new Uint8Array([
      (v >> 24) & 0xff,
      (v >> 16) & 0xff,
      (v >> 8) & 0xff,
      v & 0xff,
    ]);
  }
  return new Uint8Array([
    0xf0,
    (len >> 24) & 0xff,
    (len >> 16) & 0xff,
    (len >> 8) & 0xff,
    len & 0xff,
  ]);
}

export interface DecodedLength {
  length: number;
  bytesUsed: number;
}

/**
 * Decode a length prefix from bytes starting at offset. Returns null if not
 * enough bytes are available yet.
 */
export function decodeLength(
  bytes: Uint8Array,
  offset: number,
): DecodedLength | null {
  if (offset >= bytes.length) return null;
  const b0 = bytes[offset];

  if ((b0 & 0x80) === 0x00) {
    return { length: b0, bytesUsed: 1 };
  }
  if ((b0 & 0xc0) === 0x80) {
    if (offset + 1 >= bytes.length) return null;
    const length = ((b0 & 0x3f) << 8) | bytes[offset + 1];
    return { length, bytesUsed: 2 };
  }
  if ((b0 & 0xe0) === 0xc0) {
    if (offset + 2 >= bytes.length) return null;
    const length =
      ((b0 & 0x1f) << 16) | (bytes[offset + 1] << 8) | bytes[offset + 2];
    return { length, bytesUsed: 3 };
  }
  if ((b0 & 0xf0) === 0xe0) {
    if (offset + 3 >= bytes.length) return null;
    const length =
      ((b0 & 0x0f) << 24) |
      (bytes[offset + 1] << 16) |
      (bytes[offset + 2] << 8) |
      bytes[offset + 3];
    return { length, bytesUsed: 4 };
  }
  if (b0 === 0xf0) {
    if (offset + 4 >= bytes.length) return null;
    const length =
      (bytes[offset + 1] << 24) |
      (bytes[offset + 2] << 16) |
      (bytes[offset + 3] << 8) |
      bytes[offset + 4];
    return { length: length >>> 0, bytesUsed: 5 };
  }
  throw new Error(`Invalid length prefix byte 0x${b0.toString(16)}`);
}

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder("utf-8");

export function encodeWord(word: string): Uint8Array {
  const data = textEncoder.encode(word);
  const len = encodeLength(data.length);
  const out = new Uint8Array(len.length + data.length);
  out.set(len, 0);
  out.set(data, len.length);
  return out;
}

export function encodeSentence(words: string[]): Uint8Array {
  const parts: Uint8Array[] = words.map(encodeWord);
  parts.push(new Uint8Array([0]));
  let total = 0;
  for (const p of parts) total += p.length;
  const out = new Uint8Array(total);
  let off = 0;
  for (const p of parts) {
    out.set(p, off);
    off += p.length;
  }
  return out;
}

export function decodeWord(bytes: Uint8Array): string {
  return textDecoder.decode(bytes);
}

export function bytesToHex(bytes: Uint8Array): string {
  let s = "";
  for (let i = 0; i < bytes.length; i++) {
    s += bytes[i].toString(16).padStart(2, "0");
  }
  return s;
}

export function hexToBytes(hex: string): Uint8Array {
  const clean = hex.replace(/\s+/g, "");
  if (clean.length % 2 !== 0) throw new Error("Invalid hex length");
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.substr(i * 2, 2), 16);
  }
  return out;
}
