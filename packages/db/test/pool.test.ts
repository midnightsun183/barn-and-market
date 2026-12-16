import { describe, expect, it } from "vitest";
import { createPool } from "../src/index.ts";

describe("database pool", () => {
  it("survives a connection failing while unused, and says so", async () => {
    const seen: object[] = [];
    const pool = createPool("postgres://nobody@127.0.0.1:1/none", 1, { log: (entry) => seen.push(entry) });
    // Without a listener, emitting "error" would throw here (and stop a Node server).
    expect(() => pool.emit("error", new Error("terminating connection due to administrator command"))).not.toThrow();
    expect(seen).toEqual([{ level: "warn", event: "db.connection_lost", message: "terminating connection due to administrator command" }]);
    await pool.end();
  });

  it("stays quiet when Cloudflare closes a finished connection", async () => {
    const seen: object[] = [];
    const pool = createPool("postgres://nobody@127.0.0.1:1/none", 1, { maxUses: 1, log: (entry) => seen.push(entry) });
    pool.emit("error", new TypeError("This socket has been closed."));
    expect(seen).toEqual([]);
    expect(pool.options.maxUses).toBe(1);
    await pool.end();
  });
});
