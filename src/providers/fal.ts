import { fal } from "@fal-ai/client";
import * as fs from "fs";
import * as path from "path";
import type {
  ImageProvider,
  GenerateOptions,
  EditOptions,
  ProviderResult,
  ImageFormat,
} from "../types";

function mapSize(size: string | undefined): { width: number; height: number } {
  switch (size) {
    case "1536x1024":
      return { width: 1536, height: 1024 };
    case "1024x1536":
      return { width: 1024, height: 1536 };
    case "1024x1024":
    default:
      return { width: 1024, height: 1024 };
  }
}

async function downloadImage(
  url: string,
  format: ImageFormat
): Promise<ProviderResult> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to download image: ${res.statusText}`);
  const arrayBuffer = await res.arrayBuffer();
  return {
    buffer: Buffer.from(arrayBuffer),
    format,
  };
}

function imageToDataUrl(filePath: string): string {
  const data = fs.readFileSync(filePath);
  const ext = path.extname(filePath).slice(1).toLowerCase();
  const mime =
    ext === "jpg" ? "image/jpeg" : ext === "webp" ? "image/webp" : "image/png";
  return `data:${mime};base64,${data.toString("base64")}`;
}

export class FalProvider implements ImageProvider {
  name = "fal";

  constructor(apiKey?: string) {
    if (apiKey || process.env.FAL_KEY) {
      fal.config({ credentials: apiKey || process.env.FAL_KEY });
    }
  }

  async generate(options: GenerateOptions): Promise<ProviderResult> {
    const format = options.format || "png";
    const { width, height } = mapSize(options.size);

    const result = await fal.subscribe("fal-ai/flux/schnell", {
      input: {
        prompt: options.prompt,
        image_size: { width, height },
        num_images: 1,
      },
    });

    const data = result.data as { images?: Array<{ url: string }> };
    const imageUrl = data?.images?.[0]?.url;
    if (!imageUrl) {
      throw new Error("No image returned from fal.ai");
    }

    return downloadImage(imageUrl, format);
  }

  async edit(options: EditOptions): Promise<ProviderResult> {
    const format = options.format || "png";
    const imagePath = path.resolve(options.imagePath);

    if (!fs.existsSync(imagePath)) {
      throw new Error(`Image file not found: ${imagePath}`);
    }

    const imageDataUrl = imageToDataUrl(imagePath);

    const input: {
      prompt: string;
      image_url: string;
      num_images: number;
      mask_url?: string;
    } = {
      prompt: options.prompt,
      image_url: imageDataUrl,
      num_images: 1,
    };

    if (options.maskPath) {
      const maskPath = path.resolve(options.maskPath);
      if (!fs.existsSync(maskPath)) {
        throw new Error(`Mask file not found: ${maskPath}`);
      }
      input.mask_url = imageToDataUrl(maskPath);
    }

    const result = await fal.subscribe("fal-ai/flux/dev/image-to-image", {
      input: input as any,
    });

    const data = result.data as { images?: Array<{ url: string }> };
    const imageUrl = data?.images?.[0]?.url;
    if (!imageUrl) {
      throw new Error("No image returned from fal.ai");
    }

    return downloadImage(imageUrl, format);
  }
}
