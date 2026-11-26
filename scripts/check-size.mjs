import { readFileSync, statSync } from "node:fs";

const LIMIT = 153600;
const NETWORK = /(import\(|url\(|fetch\(|src=)\s*['"]?https?:/;
const file = process.argv[2] ?? "dist/vanpanel.js";

const size = statSync(file).size;
if (size > LIMIT) {
  console.error(`check-size: ${file} is ${size} bytes, over the ${LIMIT} byte budget`);
  process.exit(1);
}
const match = readFileSync(file, "utf-8").match(NETWORK);
if (match) {
  console.error(`check-size: ${file} appears to load a network resource at runtime: ${match[0]}`);
  process.exit(1);
}
console.log(`check-size: ${file} is ${size} bytes (budget ${LIMIT}); no runtime network loads`);
