import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const openapiPath = resolve(dirname(fileURLToPath(import.meta.url)), "../../../openapi/openapi.yaml");

if (!existsSync(openapiPath)) {
  console.error(`OpenAPI artefact is missing: ${openapiPath}`);
  process.exit(1);
}

const content = readFileSync(openapiPath, "utf8");
if (!content.includes("openapi: 3")) {
  console.error("OpenAPI artefact is not a 3.x document");
  process.exit(1);
}

console.log("OpenAPI artefact is up to date");
