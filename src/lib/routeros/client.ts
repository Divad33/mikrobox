import { CapacitorTcpTransport } from "./transport";
import type { Transport } from "./transport";
import {
  decodeLength,
  decodeWord,
  encodeSentence,
} from "./encoding";

/**
 * RouterOS API sentence. Each sentence starts with a "reply word" like
 * "!done", "!re", "!trap" or "!fatal", followed by attribute words like
 * "=key=value" and optionally tag/api words.
 */
export interface Sentence {
  reply: string;
  attrs: Record<string, string>;
  raw: string[];
}

export interface ConnectOptions {
  host: string;
  port?: number;
  username: string;
  password: string;
  /** Optional TLS port (8729) — handled by future TLS-capable transport. */
  tls?: boolean;
}

export class RouterOSError extends Error {
  category?: string;
  constructor(message: string, category?: string) {
    super(message);
    this.name = "RouterOSError";
    this.category = category;
  }
}

/**
 * Async, sentence-oriented RouterOS API client.
 *
 * Supports the modern (v6.43+) plain login flow, which works for v6.49.
 */
export class RouterOSClient {
  private transport: Transport;
  private buffer: Uint8Array = new Uint8Array(0);
  private connected = false;

  constructor(transport?: Transport) {
    this.transport = transport ?? new CapacitorTcpTransport();
  }

  isConnected(): boolean {
    return this.connected;
  }

  async connect(opts: ConnectOptions): Promise<void> {
    const port = opts.port ?? (opts.tls ? 8729 : 8728);
    await this.transport.connect(opts.host, port);
    this.connected = true;

    try {
      const reply = await this.send([
        "/login",
        `=name=${opts.username}`,
        `=password=${opts.password}`,
      ]);
      const trap = reply.find((s) => s.reply === "!trap");
      if (trap) {
        throw new RouterOSError(
          trap.attrs.message || "Login rechazado",
          trap.attrs.category,
        );
      }
      const done = reply.find((s) => s.reply === "!done");
      if (!done) {
        throw new RouterOSError("Sin respuesta !done en login");
      }
    } catch (e) {
      await this.close();
      throw e;
    }
  }

  /**
   * Send a sentence (command + attribute words) and read until !done or
   * !fatal/!trap.
   */
  async send(words: string[]): Promise<Sentence[]> {
    if (!this.connected) throw new RouterOSError("No conectado");
    const out = encodeSentence(words);
    await this.transport.send(out);

    const sentences: Sentence[] = [];
    while (true) {
      const sentence = await this.readSentence();
      sentences.push(sentence);
      if (sentence.reply === "!done" || sentence.reply === "!fatal") break;
    }
    return sentences;
  }

  /** Convenience: query that returns only the !re rows as plain objects. */
  async query(words: string[]): Promise<Record<string, string>[]> {
    const reply = await this.send(words);
    const fatal = reply.find((s) => s.reply === "!fatal");
    if (fatal) {
      throw new RouterOSError(fatal.attrs.message || "Error fatal");
    }
    const trap = reply.find((s) => s.reply === "!trap");
    if (trap) {
      throw new RouterOSError(
        trap.attrs.message || "Error en comando",
        trap.attrs.category,
      );
    }
    return reply.filter((s) => s.reply === "!re").map((s) => s.attrs);
  }

  async close(): Promise<void> {
    this.connected = false;
    this.buffer = new Uint8Array(0);
    await this.transport.close();
  }

  // ── internals ──────────────────────────────────────────────────────────

  private async readSentence(): Promise<Sentence> {
    const words: string[] = [];
    while (true) {
      const word = await this.readWord();
      if (word.length === 0) break;
      words.push(decodeWord(word));
    }
    if (words.length === 0) {
      return { reply: "", attrs: {}, raw: [] };
    }
    const reply = words[0];
    const attrs: Record<string, string> = {};
    for (let i = 1; i < words.length; i++) {
      const w = words[i];
      if (w.startsWith("=")) {
        const idx = w.indexOf("=", 1);
        if (idx === -1) {
          attrs[w.slice(1)] = "";
        } else {
          attrs[w.slice(1, idx)] = w.slice(idx + 1);
        }
      }
    }
    return { reply, attrs, raw: words };
  }

  private async readWord(): Promise<Uint8Array> {
    const lenInfo = await this.ensureLengthHeader();
    if (lenInfo.length === 0) {
      this.buffer = this.buffer.slice(lenInfo.bytesUsed);
      return new Uint8Array(0);
    }
    const total = lenInfo.bytesUsed + lenInfo.length;
    while (this.buffer.length < total) {
      await this.fill(total - this.buffer.length);
    }
    const data = this.buffer.slice(lenInfo.bytesUsed, total);
    this.buffer = this.buffer.slice(total);
    return data;
  }

  private async ensureLengthHeader(): Promise<{
    length: number;
    bytesUsed: number;
  }> {
    while (true) {
      const decoded = decodeLength(this.buffer, 0);
      if (decoded) return decoded;
      await this.fill(1);
    }
  }

  private async fill(minBytes: number): Promise<void> {
    const tries = 0;
    let attempts = tries;
    while (attempts < 60) {
      const got = await this.transport.read(Math.max(minBytes, 4096));
      if (got.length > 0) {
        const merged = new Uint8Array(this.buffer.length + got.length);
        merged.set(this.buffer, 0);
        merged.set(got, this.buffer.length);
        this.buffer = merged;
        if (this.buffer.length >= minBytes) return;
      }
      attempts += 1;
    }
    throw new RouterOSError("Timeout esperando datos del router");
  }
}
