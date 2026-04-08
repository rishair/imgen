# imgen

AI image generator and editor CLI. Generate and edit images from the command line using OpenAI, fal.ai, and OpenRouter (access GPT-5 Image, Nano Banana, and more).

## Install

```bash
npm install -g imgen
```

## Setup

Set your API key(s) as environment variables:

```bash
# OpenAI (default provider)
export OPENAI_API_KEY=sk-...

# fal.ai (optional)
export FAL_KEY=...

# OpenRouter (optional — gives access to many image models)
export OPENROUTER_API_KEY=sk-or-...
```

## Usage

### Generate an image

```bash
imgen generate "a cat riding a skateboard through a neon city"
imgen gen "sunset over mountains" -o sunset.png
imgen g "abstract art" --provider fal --size 1536x1024 --quality high

# Use OpenRouter with different models
imgen gen "a watercolor landscape" -p openrouter
imgen gen "pixel art dragon" -p openrouter -m nano-banana-2
imgen gen "photo of a coffee cup" -p openrouter -m gpt-5-image-mini
```

### Edit an existing image

```bash
imgen edit photo.png "make the sky purple"
imgen e photo.png "add a rainbow" --mask mask.png
imgen edit photo.png "remove the background" -o edited.png
```

### Options

| Flag | Short | Description | Default |
|------|-------|-------------|---------|
| `--provider` | `-p` | AI provider (`openai`, `fal`, `openrouter`) | `openai` |
| `--model` | `-m` | Model name or ID (openrouter only) | `gpt-5-image` |
| `--size` | `-s` | Image size (`1024x1024`, `1536x1024`, `1024x1536`, `auto`) | `auto` |
| `--quality` | `-q` | Quality (`low`, `medium`, `high`) | `medium` |
| `--format` | `-f` | Output format (`png`, `jpeg`, `webp`) | `png` |
| `--output` | `-o` | Output file path | Auto-generated |
| `--mask` | | Mask image for targeted edits (edit only) | - |

## Providers

### OpenAI (default)

Uses `gpt-image-1` for both generation and editing. Supports mask-based inpainting for targeted edits.

### fal.ai

Uses `Flux Schnell` for generation and `Flux Dev Image-to-Image` for editing. Fast and cost-effective.

### OpenRouter

Access multiple image generation models through a single API key. Use `--model` to switch between models:

| Shortcut | Model ID | Description |
|----------|----------|-------------|
| `gpt-5-image` | `openai/gpt-5-image` | OpenAI GPT-5 Image (default) |
| `gpt-5-image-mini` | `openai/gpt-5-image-mini` | OpenAI GPT-5 Image Mini (cheaper) |
| `nano-banana-2` | `google/gemini-3.1-flash-image-preview` | Nano Banana 2 — latest Google image gen |
| `nano-banana` | `google/gemini-2.5-flash-image` | Nano Banana — Google Gemini 2.5 Flash |

You can also pass any OpenRouter model ID directly: `--model vendor/model-name`

Run `imgen models` to see all shortcuts.

## Programmatic usage

```typescript
import { createProvider } from "imgen";

const provider = createProvider("openai");

const result = await provider.generate({
  prompt: "a beautiful sunset",
  size: "1024x1024",
  quality: "high",
  format: "png",
});

// result.buffer is a Buffer containing the image data
```

## License

MIT
