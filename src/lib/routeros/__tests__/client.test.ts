import { describe, expect, it } from "vitest";
import { RouterOSClient } from "../client";
import type { Transport } from "../transport";
import { encodeSentence } from "../encoding";

class MockTransport implements Transport {
  written: Uint8Array[] = [];
  private inbound: Uint8Array[] = [];

  enqueue(bytes: Uint8Array): void {
    this.inbound.push(bytes);
  }

  enqueueSentences(...sentences: string[][]): void {
    for (const s of sentences) {
      this.inbound.push(encodeSentence(s));
    }
  }

  async connect(): Promise<void> {
    /* noop */
  }

  async send(bytes: Uint8Array): Promise<void> {
    this.written.push(bytes);
  }

  async read(): Promise<Uint8Array> {
    const next = this.inbound.shift();
    return next ?? new Uint8Array(0);
  }

  async close(): Promise<void> {
    /* noop */
  }
}

describe("RouterOSClient", () => {
  it("logs in successfully with !done reply", async () => {
    const transport = new MockTransport();
    transport.enqueueSentences(["!done"]);
    const client = new RouterOSClient(transport);

    await client.connect({
      host: "1.2.3.4",
      username: "admin",
      password: "x",
    });

    expect(client.isConnected()).toBe(true);
  });

  it("throws RouterOSError on !trap login response", async () => {
    const transport = new MockTransport();
    transport.enqueueSentences(
      ["!trap", "=message=invalid user name or password (6)"],
      ["!done"],
    );
    const client = new RouterOSClient(transport);

    await expect(
      client.connect({
        host: "1.2.3.4",
        username: "admin",
        password: "wrong",
      }),
    ).rejects.toMatchObject({
      message: "invalid user name or password (6)",
    });
  });

  it("query() returns only !re rows as attribute objects", async () => {
    const transport = new MockTransport();
    transport.enqueueSentences(["!done"]); // login
    transport.enqueueSentences(
      ["!re", "=.id=*1", "=name=ether1", "=running=true"],
      ["!re", "=.id=*2", "=name=ether2", "=running=false"],
      ["!done"],
    );
    const client = new RouterOSClient(transport);
    await client.connect({ host: "1.2.3.4", username: "a", password: "b" });

    const rows = await client.query(["/interface/print"]);
    expect(rows).toEqual([
      { ".id": "*1", name: "ether1", running: "true" },
      { ".id": "*2", name: "ether2", running: "false" },
    ]);
  });

  it("survives partial reads (data split across multiple chunks)", async () => {
    const transport = new MockTransport();
    transport.enqueueSentences(["!done"]); // login

    const full = encodeSentence(["!done"]);
    // Split the response into 1-byte chunks to stress the buffering.
    for (let i = 0; i < full.length; i++) {
      transport.enqueue(full.slice(i, i + 1));
    }

    const client = new RouterOSClient(transport);
    await client.connect({ host: "1.2.3.4", username: "a", password: "b" });
    const rows = await client.send(["/system/identity/print"]);
    expect(rows[rows.length - 1].reply).toBe("!done");
  });
});
