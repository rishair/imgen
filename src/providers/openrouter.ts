import * as fs from "fs";
import * as path from "path";
import type {
  ImageProvider,
  GenerateOptions,
  EditOptions,
  ProviderResult,
  ImageFormat,
} from "../types";

// Well-known image generation models on OpenRouter
export const OPENROUTER_MODELS: Record<string, string> = {
  // Shortcuts
  "gpt-5-image": "openai/gpt-5-image",
  "gpt-5-image-mini": "openai/gpt-5-image-mini",
  "nano-banana-2": "google/gemini-3.1-flash-image-preview",
  "nano-banana": "google/gemini-2.5-flash-image",

  // Full IDs (pass-through)
  "openai/gpt-5-image": "openai/gpt-5-image",
  "openai/gpt-5-image-mini": "openai/gpt-5-image-mini",
  "google/gemini-3.1-flash-image-preview":
    "google/gemini-3.1-flash-image-preview",
  "google/gemini-2.5-flash-image": "google/gemini-2.5-flash-image",
};

export const DEFAULT_OPENROUTER_MODEL = "openai/gpt-5-image";

function resolveModel(model: string | undefined): string {
  if (!model) return DEFAULT_OPENROUTER_MODEL;
  return OPENROUTER_MODELS[model] || model; // allow arbitrary model IDs
}

function mapAspectRatio(
  size: string | undefined
): string | undefined {
  switch (size) {
    case "1536x1024":
      return "3:2";
    case "1024x1536":
      return "2:3";
    case "1024x1024":
      return "1:1";
    default:
      return undefined; // let the model decide
  }
}

function imageToDataUrl(filePath: string): string {
  const data = fs.readFileSync(filePath);
  const ext = path.extname(filePath).slice(1).toLowerCase();
  const mime =
    ext === "jpg" || ext === "jpeg"
      ? "image/jpeg"
      : ext === "webp"
        ? "image/webp"
        : "image/png";
  return `data:${mime};base64,${data.toString("base64")}`;
}

function extractBase64(dataUrl: string): { buffer: Buffer; detectedFormat: string } {
  // data:image/png;base64,iVBOR...
  const match = dataUrl.match(/^data:image\/(\w+);base64,(.+)$/);
  if (match) {
    return {
      buffer: Buffer.from(match[2], "base64"),
      detectedFormat: match[1] === "jpeg" ? "jpeg" : match[1] as string,
    };
  }
  // Fallback: treat as raw base64
  return { buffer: Buffer.from(dataUrl, "base64"), detectedFormat: "png" };
}

interface ChatCompletionResponse {
  choices?: Array<{
    message?: {
      content?: string;
      images?: Array<{
        type: string;
        image_url: { url: string };
      }>;
    };
  }>;
  error?: { message: string; code?: number };
}

export class OpenRouterProvider implements ImageProvider {
  name = "openrouter";
  private apiKey: string;
  private model: string;

  constructor(apiKey?: string, model?: string) {
    this.apiKey = apiKey || process.env.OPENROUTER_API_KEY || "";
    if (!this.apiKey) {
      throw new Error(
        "OpenRouter API key required. Set OPENROUTER_API_KEY or pass --api-key."
      );
    }
    this.model = resolveModel(model);
  }

  async generate(options: GenerateOptions): Promise<ProviderResult> {
    const format: ImageFormat = options.format || "png";
    const aspectRatio = mapAspectRatio(options.size);

    const body: Record<string, unknown> = {
      model: this.model,
      messages: [
        {
          role: "user",
          content: options.prompt,
        },
      ],
      modalities: ["image", "text"],
      stream: false,
    };

    if (aspectRatio) {
      body.image_config = { aspect_ratio: aspectRatio };
    }

    const response = await this.request(body);
    return this.extractImage(response, format);
  }

  async edit(options: EditOptions): Promise<ProviderResult> {
    const format: ImageFormat = options.format || "png";
    const imagePath = path.resolve(options.imagePath);

    if (!fs.existsSync(imagePath)) {
      throw new Error(`Image file not found: ${imagePath}`);
    }

    const dataUrl = imageToDataUrl(imagePath);
    const aspectRatio = mapAspectRatio(options.size);

    const content: Array<Record<string, unknown>> = [
      {
        type: "image_url",
        image_url: { url: dataUrl },
      },
      {
        type: "text",
        text: `Edit this image: ${options.prompt}`,
      },
    ];

    const body: Record<string, unknown> = {
      model: this.model,
      messages: [
        {
          role: "user",
          content,
        },
      ],
      modalities: ["image", "text"],
      stream: false,
    };

    if (aspectRatio) {
      body.image_config = { aspect_ratio: aspectRatio };
    }

    const response = await this.request(body);
    return this.extractImage(response, format);
  }

  private async request(body: Record<string, unknown>): Promise<ChatCompletionResponse> {
    const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "Content-Type": "application/json",
        "X-OpenRouter-Title": "imgen-cli",
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(120_000),
    });

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(`OpenRouter API error (${res.status}): ${text}`);
    }

    return res.json() as Promise<ChatCompletionResponse>;
  }

  private extractImage(
    response: ChatCompletionResponse,
    format: ImageFormat
  ): ProviderResult {
    if (response.error) {
      throw new Error(`OpenRouter error: ${response.error.message}`);
    }

    const message = response.choices?.[0]?.message;
    if (!message) {
      throw new Error("No response from OpenRouter");
    }

    // Check images array first (dedicated image field)
    if (message.images && message.images.length > 0) {
      const imageUrl = message.images[0].image_url?.url;
      if (imageUrl) {
        const { buffer } = extractBase64(imageUrl);
        return { buffer, format };
      }
    }

    // Fallback: check if content contains a base64 data URL
    if (message.content) {
      const dataUrlMatch = message.content.match(
        /data:image\/[^;]+;base64,[A-Za-z0-9+/=]+/
      );
      if (dataUrlMatch) {
        const { buffer } = extractBase64(dataUrlMatch[0]);
        return { buffer, format };
      }
    }

    throw new Error(
      "No image returned from OpenRouter. The model may not support image generation."
    );
  }
}
