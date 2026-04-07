export type ImageSize = "1024x1024" | "1536x1024" | "1024x1536" | "auto";
export type ImageQuality = "low" | "medium" | "high";
export type ImageFormat = "png" | "jpeg" | "webp";

export interface GenerateOptions {
  prompt: string;
  size?: ImageSize;
  quality?: ImageQuality;
  format?: ImageFormat;
  output?: string;
}

export interface EditOptions {
  imagePath: string;
  prompt: string;
  maskPath?: string;
  size?: ImageSize;
  quality?: ImageQuality;
  format?: ImageFormat;
  output?: string;
}

export interface ProviderResult {
  buffer: Buffer;
  format: ImageFormat;
}

export interface ImageProvider {
  name: string;
  generate(options: GenerateOptions): Promise<ProviderResult>;
  edit(options: EditOptions): Promise<ProviderResult>;
}
