# imgen

AI image generator and editor CLI. Generate and edit images from the command line using OpenAI (gpt-image-1) and fal.ai (Flux).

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
```

## Usage

### Generate an image

```bash
imgen generate "a cat riding a skateboard through a neon city"
imgen gen "sunset over mountains" -o sunset.png
imgen g "abstract art" --provider fal --size 1536x1024 --quality high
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
| `--provider` | `-p` | AI provider (`openai`, `fal`) | `openai` |
| `--size` | `-s` | Image size (`1024x1024`, `1536x1024`, `1024x1536`, `auto`) | `auto` |
| `--quality` | `-q` | Quality (`low`, `medium`, `high`) | `medium` |
| `--format` | `-f` | Output format (`png`, `jpeg`, `webp`) | `png` |
| `--output` | `-o` | Output file path | Auto-generated |
| `--mask` | `-m` | Mask image for targeted edits (edit only) | - |

## Providers

### OpenAI (default)

Uses `gpt-image-1` for both generation and editing. Supports mask-based inpainting for targeted edits.

### fal.ai

Uses `Flux Schnell` for generation and `Flux Dev Image-to-Image` for editing. Fast and cost-effective.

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
