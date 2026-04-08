import type { ImageProvider } from "../types";
import { OpenAIProvider } from "./openai";
import { FalProvider } from "./fal";
import {
  OpenRouterProvider,
  OPENROUTER_MODELS,
  DEFAULT_OPENROUTER_MODEL,
} from "./openrouter";

export type ProviderName = "openai" | "fal" | "openrouter";

export interface CreateProviderOptions {
  model?: string;
}

export function createProvider(
  name: ProviderName,
  options?: CreateProviderOptions
): ImageProvider {
  switch (name) {
    case "openai":
      return new OpenAIProvider();
    case "fal":
      return new FalProvider();
    case "openrouter":
      return new OpenRouterProvider(undefined, options?.model);
    default:
      throw new Error(`Unknown provider: ${name}`);
  }
}

export {
  OpenAIProvider,
  FalProvider,
  OpenRouterProvider,
  OPENROUTER_MODELS,
  DEFAULT_OPENROUTER_MODEL,
};
