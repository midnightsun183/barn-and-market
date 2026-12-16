// Writes packages/db/src/types.ts from the migrations. Never edit that file by hand.
import { spawn } from "node:child_process";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import { createPglite } from "../../packages/db/src/testing.ts";

const server = new PGLiteSocketServer({ db: await createPglite(), port: 5498, host: "127.0.0.1", maxConnections: 20 });
await server.start();
const child = spawn(
  process.execPath,
  [
    "node_modules/kysely-codegen/dist/cli/bin.js",
    "--dialect", "postgres",
    "--url", "postgres://postgres@127.0.0.1:5498/postgres?sslmode=disable",
    "--include-pattern", "public.*",
    "--out-file", "packages/db/src/types.ts",
  ],
  { stdio: "inherit" },
);
child.on("exit", (code) => process.exit(code ?? 1));
