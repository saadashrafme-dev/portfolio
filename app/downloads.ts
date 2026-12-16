import { existsSync } from "node:fs";
import { join } from "node:path";
import { profile } from "./data";

// Only offer documents supplied with this build.
export function hasDownload(url: string) {
  return existsSync(join(process.cwd(), "public", url));
}

export const availableCVs = profile.cvs.filter(({ url }) => hasDownload(url));
