import { mkdir, unlink, access, writeFile } from "node:fs/promises";
import path from "node:path";
import { apiConfig } from "../config/config";

interface UploadParams {
  file: Buffer;
  path: string;
  contentType: string;
}

export interface StorageUploadResult {
  key: string;
  url: string;
  sizeBytes: number;
}

function localRoot() {
  return path.resolve(process.cwd(), apiConfig.STORAGE_LOCAL_DIR);
}

export const storage = {
  url(key: string): string {
    return `${apiConfig.PUBLIC_API_URL.replace(/\/$/, "")}/media/${key}`;
  },

  async upload(params: UploadParams): Promise<StorageUploadResult> {
    const target = path.join(localRoot(), params.path);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, params.file);
    return { key: params.path, url: storage.url(params.path), sizeBytes: params.file.length };
  },

  async remove(key: string): Promise<void> {
    await unlink(path.join(localRoot(), key)).catch(() => undefined);
  },

  async exists(key: string): Promise<boolean> {
    try {
      await access(path.join(localRoot(), key));
      return true;
    } catch {
      return false;
    }
  },
};

export default storage;
