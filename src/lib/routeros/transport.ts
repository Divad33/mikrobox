import { Capacitor } from "@capacitor/core";
import { TcpSocket, DataEncoding } from "capacitor-tcp-socket";
import { bytesToHex, hexToBytes } from "./encoding";

/**
 * Abstract TCP transport so the RouterOS client can run both inside the
 * Capacitor Android app (using the native TCP socket plugin) and in dev mode
 * via a small WebSocket bridge if ever needed.
 */
export interface Transport {
  connect(host: string, port: number, timeoutMs?: number): Promise<void>;
  send(bytes: Uint8Array): Promise<void>;
  /**
   * Read up to `maxBytes`. Returns empty array if no data available within
   * a small implementation-defined timeout. Should never throw on idle reads.
   */
  read(maxBytes: number): Promise<Uint8Array>;
  close(): Promise<void>;
}

/**
 * Capacitor-backed TCP transport. Works on Android (and iOS) inside the
 * native shell; throws if used on the web.
 */
export class CapacitorTcpTransport implements Transport {
  private clientId: number | null = null;

  async connect(host: string, port: number, _timeoutMs = 8000): Promise<void> {
    if (!Capacitor.isNativePlatform()) {
      throw new Error(
        "TCP no disponible en navegador. Instala la APK en tu teléfono.",
      );
    }
    const res = await TcpSocket.connect({ ipAddress: host, port });
    this.clientId = res.client;
  }

  async send(bytes: Uint8Array): Promise<void> {
    if (this.clientId == null) throw new Error("Socket no conectado");
    await TcpSocket.send({
      client: this.clientId,
      data: bytesToHex(bytes),
      encoding: DataEncoding.HEX,
    });
  }

  async read(maxBytes: number): Promise<Uint8Array> {
    if (this.clientId == null) throw new Error("Socket no conectado");
    try {
      const res = await TcpSocket.read({
        client: this.clientId,
        expectLen: maxBytes,
        encoding: DataEncoding.HEX,
        timeout: 5,
      });
      if (!res.result) return new Uint8Array(0);
      return hexToBytes(res.result);
    } catch {
      return new Uint8Array(0);
    }
  }

  async close(): Promise<void> {
    if (this.clientId == null) return;
    try {
      await TcpSocket.disconnect({ client: this.clientId });
    } catch {
      /* ignore */
    }
    this.clientId = null;
  }
}
