#!/usr/bin/env node
/**
 * naga-wasi: High-performance WASI-compiled shader compiler
 *
 * WASI advantages over pure WASM:
 * - Direct filesystem access via preopened directories (no JS bridging overhead)
 * - Native stdio handling (stdin/stdout/stderr)
 * - Near-native performance for file I/O operations
 * - Lower memory overhead compared to emscripten-style filesystem emulation
 */

import { WASI } from "node:wasi";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join, resolve } from "node:path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

async function main() {
  const wasmPath = join(__dirname, "..", "wasi", "naga.wasm");

  // Resolve the current working directory for preopened access
  const cwd = process.cwd();

  // Create WASI instance with full filesystem access
  // This is where WASI shines - direct fs access without JS bridging
  const wasi = new WASI({
    version: "preview1",
    args: ["naga", ...process.argv.slice(2)],
    env: process.env,
    preopens: {
      "/": "/",
      ".": cwd,
    },
    stdin: process.stdin.fd,
    stdout: process.stdout.fd,
    stderr: process.stderr.fd,
    returnOnExit: false,
  });

  try {
    const wasmBuffer = await readFile(wasmPath);
    const wasmModule = await WebAssembly.compile(wasmBuffer);

    const instance = await WebAssembly.instantiate(wasmModule, {
      wasi_snapshot_preview1: wasi.wasiImport,
    });

    // Run the WASI module
    const exitCode = wasi.start(instance);
    process.exit(exitCode ?? 0);
  } catch (err) {
    if (err.code === "ENOENT" && err.path?.includes("naga.wasm")) {
      console.error("Error: WASI module not found. Run 'npm run build' first.");
      console.error("Expected path:", wasmPath);
      process.exit(1);
    }

    // WASI exit is thrown as an error
    if (err.constructor?.name === "WASIExitError") {
      process.exit(err.code ?? 0);
    }

    // Re-throw other errors
    console.error("Error:", err.message || err);
    process.exit(1);
  }
}

main();
