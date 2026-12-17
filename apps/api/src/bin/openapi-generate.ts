import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const openapiPath = resolve(dirname(fileURLToPath(import.meta.url)), "../../../openapi/openapi.yaml");

if (!existsSync(openapiPath)) {
  throw new Error(`OpenAPI artefact is missing: ${openapiPath}`);
}

console.log(`OpenAPI artefact ready: ${openapiPath}`);
