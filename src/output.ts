import * as fs from "fs";
import * as path from "path";
import type { ProviderResult, ImageFormat } from "./types";

function generateFilename(format: ImageFormat): string {
  const timestamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
  return `imgen-${timestamp}.${format}`;
}

export function saveImage(
  result: ProviderResult,
  outputPath?: string
): string {
  let filePath: string;

  if (outputPath) {
    filePath = path.resolve(outputPath);
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  } else {
    filePath = path.resolve(generateFilename(result.format));
  }

  fs.writeFileSync(filePath, result.buffer);
  return filePath;
}
