import { Point2D } from "../renderer/ral";

/**
 * Intelligent asset metadata envelope storing semantic metadata, licensing status, and focal regions.
 */
export interface AssetMetadata {
  readonly id: string;
  readonly name: string;
  readonly mimeType: string;
  readonly fileSizeBytes: number;
  readonly originalUrl: string;
  readonly licenseType: "COMMERCIAL" | "EDITORIAL" | "FREE_USE";
  readonly dimensions: {
    readonly width: number;
    readonly height: number;
  };
  readonly focalPoint?: Point2D;
  readonly tags: string[];
}

/**
 * Asset delivery manager which transforms source resources depending on target dimensions.
 */
export class AssetRuntime {
  /**
   * Estimates smart focal points based on image aspect ratio and semantic category hints (e.g. PORTRAIT, HERO, PRODUCT).
   */
  public static detectFocalPoint(
    width: number,
    height: number,
    categoryHint?: "PORTRAIT" | "HERO" | "PRODUCT" | "LANDSCAPE"
  ): Point2D {
    if (categoryHint === "PORTRAIT") {
      // Focus on upper third for human faces
      return { x: Math.round(width * 0.5), y: Math.round(height * 0.33) };
    }
    if (categoryHint === "PRODUCT") {
      // Focus center
      return { x: Math.round(width * 0.5), y: Math.round(height * 0.5) };
    }
    if (categoryHint === "HERO" || categoryHint === "LANDSCAPE") {
      // Focus rule of thirds center-left
      return { x: Math.round(width * 0.4), y: Math.round(height * 0.45) };
    }
    return { x: Math.round(width / 2), y: Math.round(height / 2) };
  }

  /**
   * Generates localized crop rules using asset focal points to ensure visual balance on small viewports.
   */
  public static calculateResponsiveCrop(
    asset: AssetMetadata,
    targetAspectWidth: number,
    targetAspectHeight: number
  ): { readonly left: number; readonly top: number; readonly width: number; readonly height: number } {
    const originalWidth = asset.dimensions.width;
    const originalHeight = asset.dimensions.height;
    const focalX = asset.focalPoint ? asset.focalPoint.x : originalWidth / 2;
    const focalY = asset.focalPoint ? asset.focalPoint.y : originalHeight / 2;

    const targetRatio = targetAspectWidth / targetAspectHeight;
    let cropWidth = originalWidth;
    let cropHeight = originalHeight;

    if (originalWidth / originalHeight > targetRatio) {
      cropWidth = originalHeight * targetRatio;
    } else {
      cropHeight = originalWidth / targetRatio;
    }

    // Centered around the focal point coordinate
    let left = focalX - cropWidth / 2;
    let top = focalY - cropHeight / 2;

    // Bounds sanitization
    left = Math.max(0, Math.min(originalWidth - cropWidth, left));
    top = Math.max(0, Math.min(originalHeight - cropHeight, top));

    return {
      left: Math.round(left),
      top: Math.round(top),
      width: Math.round(cropWidth),
      height: Math.round(cropHeight),
    };
  }

  /**
   * Generates an optimized, format-converted CDN delivery URL.
   */
  public static generateCDNTransformedUrl(
    baseUrl: string,
    options: {
      readonly width?: number;
      readonly height?: number;
      readonly quality?: number;
      readonly format?: "webp" | "png" | "jpg" | "avif";
    }
  ): string {
    if (!baseUrl) return "";
    const params = new URLSearchParams();
    if (options.width) params.set("w", String(options.width));
    if (options.height) params.set("h", String(options.height));
    if (options.quality) params.set("q", String(options.quality));
    if (options.format) params.set("fm", options.format);

    const paramStr = params.toString();
    if (!paramStr) return baseUrl;
    return baseUrl.includes("?") ? `${baseUrl}&${paramStr}` : `${baseUrl}?${paramStr}`;
  }
}
