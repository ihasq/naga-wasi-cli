#!/usr/bin/env node
/**
 * Copy built WASM file to the wasi directory for npm distribution
 */

import { copyFile, mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const projectRoot = join(__dirname, "..");

const source = join(
  projectRoot,
  "crates/naga-wasi/target/wasm32-wasip1/release/naga.wasm"
);
const dest = join(projectRoot, "wasi/naga.wasm");

async function main() {
  try {
    await mkdir(join(projectRoot, "wasi"), { recursive: true });
    await copyFile(source, dest);
    console.log("Copied naga.wasm to wasi/");
  } catch (err) {
    if (err.code === "ENOENT") {
      console.error("Error: Build artifact not found at:", source);
      console.error("Make sure cargo build completed successfully.");
      process.exit(1);
    }
    throw err;
  }
}

main();
