#!/usr/bin/env node

import { Command } from "commander";
import { createProvider, type ProviderName } from "./providers";
import { saveImage } from "./output";
import type { ImageSize, ImageQuality, ImageFormat } from "./types";

const program = new Command();

program
  .name("imgen")
  .description("AI image generator and editor CLI")
  .version("0.1.0");

program
  .command("generate")
  .alias("gen")
  .alias("g")
  .description("Generate an image from a text prompt")
  .argument("<prompt>", "Text description of the image to generate")
  .option(
    "-p, --provider <provider>",
    "AI provider (openai, fal)",
    "openai"
  )
  .option(
    "-s, --size <size>",
    "Image size (1024x1024, 1536x1024, 1024x1536, auto)",
    "auto"
  )
  .option(
    "-q, --quality <quality>",
    "Image quality (low, medium, high)",
    "medium"
  )
  .option("-f, --format <format>", "Output format (png, jpeg, webp)", "png")
  .option("-o, --output <path>", "Output file path")
  .action(async (prompt: string, opts) => {
    await runWithSpinner("Generating image", async () => {
      const provider = createProvider(opts.provider as ProviderName);
      const result = await provider.generate({
        prompt,
        size: opts.size as ImageSize,
        quality: opts.quality as ImageQuality,
        format: opts.format as ImageFormat,
        output: opts.output,
      });
      const filePath = saveImage(result, opts.output);
      return filePath;
    });
  });

program
  .command("edit")
  .alias("e")
  .description("Edit an existing image with a text prompt")
  .argument("<image>", "Path to the image to edit")
  .argument("<prompt>", "Text description of the edit to make")
  .option(
    "-p, --provider <provider>",
    "AI provider (openai, fal)",
    "openai"
  )
  .option("-m, --mask <path>", "Path to mask image (white = edit area)")
  .option(
    "-s, --size <size>",
    "Image size (1024x1024, 1536x1024, 1024x1536, auto)",
    "auto"
  )
  .option(
    "-q, --quality <quality>",
    "Image quality (low, medium, high)",
    "medium"
  )
  .option("-f, --format <format>", "Output format (png, jpeg, webp)", "png")
  .option("-o, --output <path>", "Output file path")
  .action(async (image: string, prompt: string, opts) => {
    await runWithSpinner("Editing image", async () => {
      const provider = createProvider(opts.provider as ProviderName);
      const result = await provider.edit({
        imagePath: image,
        prompt,
        maskPath: opts.mask,
        size: opts.size as ImageSize,
        quality: opts.quality as ImageQuality,
        format: opts.format as ImageFormat,
        output: opts.output,
      });
      const filePath = saveImage(result, opts.output);
      return filePath;
    });
  });

async function runWithSpinner(
  label: string,
  fn: () => Promise<string>
): Promise<void> {
  // Dynamic imports for ESM-only packages
  const [{ default: ora }, { default: chalk }] = await Promise.all([
    import("ora"),
    import("chalk"),
  ]);

  const spinner = ora(label).start();
  try {
    const filePath = await fn();
    spinner.succeed(chalk.green(`Saved to ${filePath}`));
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    spinner.fail(chalk.red(`Failed: ${message}`));
    process.exit(1);
  }
}

program.parse();
