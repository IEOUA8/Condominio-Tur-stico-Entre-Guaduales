"use client";

import type { ImageLoaderProps } from "next/image";
import manifest from "./prepared-images.json";

const prepared: Record<string, Record<string, string>> = manifest;

export default function staticImageLoader({ src, width }: ImageLoaderProps): string {
  // All configured widths exist in the manifest. SVGs and any external sources
  // can be served directly without invoking the Vercel image optimizer.
  return prepared[src]?.[String(width)] ?? src;
}
