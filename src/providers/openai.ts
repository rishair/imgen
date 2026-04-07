import OpenAI from "openai";
import * as fs from "fs";
import * as path from "path";
import type {
  ImageProvider,
  GenerateOptions,
  EditOptions,
  ProviderResult,
  ImageFormat,
} from "../types";

function mapFormat(format: ImageFormat): "png" | "jpeg" | "webp" {
  return format;
}

function mapSize(
  size: string | undefined
): "1024x1024" | "1536x1024" | "1024x1536" | "auto" {
  if (
    size === "1024x1024" ||
    size === "1536x1024" ||
    size === "1024x1536" ||
    size === "auto"
  ) {
    return size;
  }
  return "auto";
}

function mapQuality(quality: string | undefined): "low" | "medium" | "high" {
  if (quality === "low" || quality === "medium" || quality === "high") {
    return quality;
  }
  return "medium";
}

async function decodeResponse(
  response: OpenAI.Images.ImagesResponse,
  format: ImageFormat
): Promise<ProviderResult> {
  const image = response.data?.[0];
  if (!image) {
    throw new Error("No image returned from OpenAI");
  }

  if (image.b64_json) {
    return {
      buffer: Buffer.from(image.b64_json, "base64"),
      format,
    };
  }

  if (image.url) {
    const res = await fetch(image.url);
    if (!res.ok) throw new Error(`Failed to download image: ${res.statusText}`);
    const arrayBuffer = await res.arrayBuffer();
    return {
      buffer: Buffer.from(arrayBuffer),
      format,
    };
  }

  throw new Error("No image data in OpenAI response");
}

export class OpenAIProvider implements ImageProvider {
  name = "openai";
  private client: OpenAI;

  constructor(apiKey?: string) {
    this.client = new OpenAI({
      apiKey: apiKey || process.env.OPENAI_API_KEY,
    });
  }

  async generate(options: GenerateOptions): Promise<ProviderResult> {
    const format = options.format || "png";
    const response = await this.client.images.generate({
      model: "gpt-image-1",
      prompt: options.prompt,
      size: mapSize(options.size),
      quality: mapQuality(options.quality),
      output_format: mapFormat(format),
      n: 1,
    });

    return decodeResponse(response, format);
  }

  async edit(options: EditOptions): Promise<ProviderResult> {
    const format = options.format || "png";
    const imagePath = path.resolve(options.imagePath);

    if (!fs.existsSync(imagePath)) {
      throw new Error(`Image file not found: ${imagePath}`);
    }

    const imageFile = fs.createReadStream(imagePath);

    const editParams: OpenAI.Images.ImageEditParams = {
      model: "gpt-image-1",
      image: imageFile,
      prompt: options.prompt,
      size: mapSize(options.size),
      quality: mapQuality(options.quality),
      n: 1,
    };

    if (options.maskPath) {
      const maskPath = path.resolve(options.maskPath);
      if (!fs.existsSync(maskPath)) {
        throw new Error(`Mask file not found: ${maskPath}`);
      }
      editParams.mask = fs.createReadStream(maskPath);
    }

    const response = await this.client.images.edit(editParams);

    return decodeResponse(response, format);
  }
}
