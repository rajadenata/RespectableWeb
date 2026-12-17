export type ThemeColors = {
  primary: string;
  primaryDark: string;
  primarySoft: string;
  accent: string;
  accentSoft: string;
  surface: string;
  ink: string;
  muted: string;
};

export type ThemeTypography = {
  headingFont: string;
  bodyFont: string;
  quoteFont: string;
  baseSize: number;
  scaleRatio: number;
};

export type ThemeAssets = {
  logoMediaId: string | null;
  faviconMediaId: string | null;
};

export type ThemeLayout = {
  radius: string;
  heroVariant: string;
  container: string;
};

export type WebsiteTheme = {
  version: number;
  colors: ThemeColors;
  typography: ThemeTypography;
  assets: ThemeAssets;
  layout: ThemeLayout;
};
