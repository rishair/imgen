import type { ImageProvider } from "../types";
import { OpenAIProvider } from "./openai";
import { FalProvider } from "./fal";

export type ProviderName = "openai" | "fal";

export function createProvider(name: ProviderName): ImageProvider {
  switch (name) {
    case "openai":
      return new OpenAIProvider();
    case "fal":
      return new FalProvider();
    default:
      throw new Error(`Unknown provider: ${name}`);
  }
}

export { OpenAIProvider, FalProvider };
