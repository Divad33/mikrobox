import { describe, expect, it } from "vitest";
import {
  bytesToHex,
  decodeLength,
  encodeLength,
  encodeSentence,
  hexToBytes,
} from "../encoding";

describe("encodeLength / decodeLength", () => {
  it.each([0, 1, 0x7f, 0x80, 0x3fff, 0x4000, 0x1fffff, 0x200000, 0xfffffff])(
    "round trips length %i",
    (n) => {
      const enc = encodeLength(n);
      const dec = decodeLength(enc, 0);
      expect(dec).not.toBeNull();
      expect(dec!.length).toBe(n);
      expect(dec!.bytesUsed).toBe(enc.length);
    },
  );

  it("returns null when not enough bytes available", () => {
    const enc = encodeLength(1000);
    expect(decodeLength(enc.slice(0, 1), 0)).toBeNull();
  });
});

describe("encodeSentence", () => {
  it("encodes /login command with attribute words and trailing zero", () => {
    const enc = encodeSentence([
      "/login",
      "=name=admin",
      "=password=secret",
    ]);
    // Layout: <len>"/login"<len>"=name=admin"<len>"=password=secret"<0>
    expect(enc[0]).toBe(6);
    expect(new TextDecoder().decode(enc.slice(1, 7))).toBe("/login");

    expect(enc[7]).toBe(11);
    expect(new TextDecoder().decode(enc.slice(8, 19))).toBe("=name=admin");

    expect(enc[19]).toBe(16);
    expect(new TextDecoder().decode(enc.slice(20, 36))).toBe(
      "=password=secret",
    );

    expect(enc[enc.length - 1]).toBe(0);
  });
});

describe("hex helpers", () => {
  it("round trips bytes <-> hex", () => {
    const bytes = new Uint8Array([0x00, 0x01, 0x7f, 0x80, 0xff]);
    expect(bytesToHex(bytes)).toBe("00017f80ff");
    expect(Array.from(hexToBytes("00017f80ff"))).toEqual(Array.from(bytes));
  });
});
