/**
 * Design Token System (DTS)
 * Standardized Design Tokens for Tig Design Spatial Layout Engine
 */

export interface TypographyToken {
  fontSize: number;
  lineHeight: number;
  fontWeight: number;
  fontFamily: string;
}

export interface ColorPalette {
  bgSurface: string;
  bgCard: string;
  bgSubtle: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accentPrimary: string;
  accentSecondary: string;
  borderSubtle: string;
  borderFocus: string;
}

export const TYPOGRAPHY_TOKENS: Record<string, TypographyToken> = {
  display: {
    fontSize: 48,
    lineHeight: 1.1,
    fontWeight: 800,
    fontFamily: "Inter, sans-serif",
  },
  headingXl: {
    fontSize: 36,
    lineHeight: 1.2,
    fontWeight: 800,
    fontFamily: "Inter, sans-serif",
  },
  headingLg: {
    fontSize: 24,
    lineHeight: 1.3,
    fontWeight: 700,
    fontFamily: "Inter, sans-serif",
  },
  headingMd: {
    fontSize: 18,
    lineHeight: 1.4,
    fontWeight: 600,
    fontFamily: "Inter, sans-serif",
  },
  body: {
    fontSize: 15,
    lineHeight: 1.5,
    fontWeight: 400,
    fontFamily: "Inter, sans-serif",
  },
  caption: {
    fontSize: 12,
    lineHeight: 1.4,
    fontWeight: 500,
    fontFamily: "Inter, sans-serif",
  },
};

export const SPACING_TOKENS = {
  sp4: 4,
  sp8: 8,
  sp12: 12,
  sp16: 16,
  sp24: 24,
  sp32: 32,
  sp48: 48,
  sp64: 64,
  sp96: 96,
};

export const RADIUS_TOKENS = {
  none: 0,
  sm: 6,
  md: 12,
  lg: 20,
  xl: 24,
  full: 9999,
};

export const THEME_PALETTES: Record<string, ColorPalette> = {
  "dark-slate": {
    bgSurface: "#090d16",
    bgCard: "#0f172a",
    bgSubtle: "#1e293b",
    textPrimary: "#f8fafc",
    textSecondary: "#cbd5e1",
    textMuted: "#64748b",
    accentPrimary: "#2563eb",
    accentSecondary: "#38bdf8",
    borderSubtle: "#1e293b",
    borderFocus: "#3b82f6",
  },
  "midnight-cyan": {
    bgSurface: "#040914",
    bgCard: "#0a1224",
    bgSubtle: "#111f38",
    textPrimary: "#ffffff",
    textSecondary: "#94a3b8",
    textMuted: "#475569",
    accentPrimary: "#0284c7",
    accentSecondary: "#06b6d4",
    borderSubtle: "#1e293b",
    borderFocus: "#0284c7",
  },
  "glass-dark": {
    bgSurface: "#0f172a",
    bgCard: "#1e293b",
    bgSubtle: "#334155",
    textPrimary: "#f8fafc",
    textSecondary: "#94a3b8",
    textMuted: "#64748b",
    accentPrimary: "#8b5cf6",
    accentSecondary: "#c084fc",
    borderSubtle: "#334155",
    borderFocus: "#a855f7",
  },
};
