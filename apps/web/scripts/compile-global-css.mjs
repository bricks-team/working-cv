import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/postcss";
import postcss from "postcss";

const sourcePath = fileURLToPath(new URL("../src/styles/globals.css", import.meta.url));
const source = await readFile(sourcePath, "utf8");

const result = await postcss([tailwindcss()]).process(source, { from: sourcePath });

process.stdout.write(result.css);
