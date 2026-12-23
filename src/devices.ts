export type DeviceCategory =
  | 'iphone'
  | 'android'
  | 'flip'
  | 'tablet'
  | 'watch'
  | 'custom';

export type DeviceFrameStyle =
  | 'dynamic-island'
  | 'classic-home'
  | 'punch-hole'
  | 'punch-hole-sm'
  | 'fold-inner'
  | 'flip-outer'
  | 'tablet'
  | 'watch-rect'
  | 'watch-round'
  | 'custom';

export type Orientation = 'portrait' | 'landscape';

export interface DeviceCategoryMeta {
  id: DeviceCategory;
  label: string;
}

export interface DevicePreset {
  id: string;
  name: string;
  width: number;
  height: number;
  frameStyle: DeviceFrameStyle;
  category: DeviceCategory;
}

export interface PreviewState {
  url: string;
  deviceId: string;
  orientation: Orientation;
  zoom: string; // 'fit' | '0.5' | '0.75' | '1' | '1.25'
  customWidth: number;
  customHeight: number;
}

export const MIN_VIEWPORT_SIZE = 150;
export const MAX_VIEWPORT_SIZE = 2560;

export const DEVICE_CATEGORIES: DeviceCategoryMeta[] = [
  { id: 'iphone', label: 'iPhone' },
  { id: 'android', label: 'Android' },
  { id: 'flip', label: 'Flip & Fold' },
  { id: 'tablet', label: 'Tablets' },
  { id: 'watch', label: 'Watches' },
  { id: 'custom', label: 'Custom' },
];

export const DEVICE_PRESETS: DevicePreset[] = [
  // iPhone
  {
    id: 'iphone-17-pro',
    name: 'iPhone 17 Pro',
    width: 402,
    height: 874,
    frameStyle: 'dynamic-island',
    category: 'iphone',
  },
  {
    id: 'iphone-17-pro-max',
    name: 'iPhone 17 Pro Max',
    width: 440,
    height: 956,
    frameStyle: 'dynamic-island',
    category: 'iphone',
  },
  {
    id: 'iphone-air',
    name: 'iPhone Air',
    width: 420,
    height: 912,
    frameStyle: 'dynamic-island',
    category: 'iphone',
  },
  {
    id: 'iphone-16-pro',
    name: 'iPhone 16 Pro',
    width: 393,
    height: 852,
    frameStyle: 'dynamic-island',
    category: 'iphone',
  },
  {
    id: 'iphone-16-pro-max',
    name: 'iPhone 16 Pro Max',
    width: 440,
    height: 956,
    frameStyle: 'dynamic-island',
    category: 'iphone',
  },
  {
    id: 'iphone-16',
    name: 'iPhone 16',
    width: 393,
    height: 852,
    frameStyle: 'dynamic-island',
    category: 'iphone',
  },
  {
    id: 'iphone-16e',
    name: 'iPhone 16e',
    width: 390,
    height: 844,
    frameStyle: 'dynamic-island',
    category: 'iphone',
  },
  {
    id: 'iphone-se',
    name: 'iPhone SE (3rd Gen)',
    width: 375,
    height: 667,
    frameStyle: 'classic-home',
    category: 'iphone',
  },

  // Android
  {
    id: 'galaxy-s25-ultra',
    name: 'Samsung Galaxy S25 Ultra',
    width: 412,
    height: 915,
    frameStyle: 'punch-hole-sm',
    category: 'android',
  },
  {
    id: 'galaxy-s25',
    name: 'Samsung Galaxy S25',
    width: 360,
    height: 780,
    frameStyle: 'punch-hole-sm',
    category: 'android',
  },
  {
    id: 'galaxy-s24',
    name: 'Samsung Galaxy S24',
    width: 360,
    height: 780,
    frameStyle: 'punch-hole-sm',
    category: 'android',
  },
  {
    id: 'pixel-10-pro',
    name: 'Google Pixel 10 Pro',
    width: 412,
    height: 915,
    frameStyle: 'punch-hole',
    category: 'android',
  },
  {
    id: 'pixel-9-pro-xl',
    name: 'Google Pixel 9 Pro XL',
    width: 448,
    height: 998,
    frameStyle: 'punch-hole',
    category: 'android',
  },
  {
    id: 'pixel-9',
    name: 'Google Pixel 9',
    width: 412,
    height: 915,
    frameStyle: 'punch-hole',
    category: 'android',
  },
  {
    id: 'oneplus-13',
    name: 'OnePlus 13',
    width: 412,
    height: 915,
    frameStyle: 'punch-hole',
    category: 'android',
  },
  {
    id: 'xiaomi-15-pro',
    name: 'Xiaomi 15 Pro',
    width: 412,
    height: 915,
    frameStyle: 'punch-hole-sm',
    category: 'android',
  },

  // Flip & Fold
  {
    id: 'galaxy-z-flip-6',
    name: 'Galaxy Z Flip 6 (Unfolded)',
    width: 412,
    height: 1004,
    frameStyle: 'punch-hole-sm',
    category: 'flip',
  },
  {
    id: 'galaxy-z-flip-6-cover',
    name: 'Galaxy Z Flip 6 (Cover)',
    width: 360,
    height: 374,
    frameStyle: 'flip-outer',
    category: 'flip',
  },
  {
    id: 'galaxy-z-fold-6-inner',
    name: 'Galaxy Z Fold 6 (Inner)',
    width: 736,
    height: 836,
    frameStyle: 'fold-inner',
    category: 'flip',
  },
  {
    id: 'galaxy-z-fold-6-cover',
    name: 'Galaxy Z Fold 6 (Cover)',
    width: 344,
    height: 882,
    frameStyle: 'punch-hole-sm',
    category: 'flip',
  },
  {
    id: 'pixel-9-pro-fold-inner',
    name: 'Pixel 9 Pro Fold (Inner)',
    width: 828,
    height: 854,
    frameStyle: 'fold-inner',
    category: 'flip',
  },
  {
    id: 'razr-50-ultra',
    name: 'Motorola Razr 50 Ultra',
    width: 412,
    height: 1018,
    frameStyle: 'punch-hole-sm',
    category: 'flip',
  },
  {
    id: 'razr-50-ultra-cover',
    name: 'Razr 50 Ultra (Cover)',
    width: 388,
    height: 404,
    frameStyle: 'flip-outer',
    category: 'flip',
  },

  // Tablets
  {
    id: 'ipad-mini',
    name: 'iPad Mini (7th Gen)',
    width: 744,
    height: 1133,
    frameStyle: 'tablet',
    category: 'tablet',
  },
  {
    id: 'ipad-air-11',
    name: 'iPad Air 11"',
    width: 820,
    height: 1180,
    frameStyle: 'tablet',
    category: 'tablet',
  },
  {
    id: 'ipad-pro-11',
    name: 'iPad Pro 11"',
    width: 834,
    height: 1194,
    frameStyle: 'tablet',
    category: 'tablet',
  },
  {
    id: 'ipad-pro-13',
    name: 'iPad Pro 13"',
    width: 1024,
    height: 1366,
    frameStyle: 'tablet',
    category: 'tablet',
  },
  {
    id: 'galaxy-tab-s10-ultra',
    name: 'Galaxy Tab S10 Ultra',
    width: 928,
    height: 1480,
    frameStyle: 'tablet',
    category: 'tablet',
  },
  {
    id: 'pixel-tablet',
    name: 'Google Pixel Tablet',
    width: 800,
    height: 1280,
    frameStyle: 'tablet',
    category: 'tablet',
  },

  // Watches
  {
    id: 'apple-watch-ultra-2',
    name: 'Apple Watch Ultra 2',
    width: 205,
    height: 251,
    frameStyle: 'watch-rect',
    category: 'watch',
  },
  {
    id: 'apple-watch-10-46',
    name: 'Apple Watch S10 (46mm)',
    width: 208,
    height: 248,
    frameStyle: 'watch-rect',
    category: 'watch',
  },
  {
    id: 'apple-watch-10-42',
    name: 'Apple Watch S10 (42mm)',
    width: 187,
    height: 223,
    frameStyle: 'watch-rect',
    category: 'watch',
  },
  {
    id: 'pixel-watch-3-45',
    name: 'Pixel Watch 3 (45mm)',
    width: 228,
    height: 228,
    frameStyle: 'watch-round',
    category: 'watch',
  },
  {
    id: 'galaxy-watch-7-44',
    name: 'Galaxy Watch 7 (44mm)',
    width: 240,
    height: 240,
    frameStyle: 'watch-round',
    category: 'watch',
  },

  // Custom
  {
    id: 'custom',
    name: 'Custom',
    width: 390,
    height: 844,
    frameStyle: 'custom',
    category: 'custom',
  },
];

export function clampViewportSize(value: number, fallback: number): number {
  if (!Number.isFinite(value)) {
    return fallback;
  }
  return Math.max(MIN_VIEWPORT_SIZE, Math.min(MAX_VIEWPORT_SIZE, Math.round(value)));
}

export function getDeviceById(id: string): DevicePreset {
  return DEVICE_PRESETS.find((d) => d.id === id) ?? DEVICE_PRESETS.find((d) => d.id === 'iphone-16-pro') ?? DEVICE_PRESETS[0];
}

export function getDevicesByCategory(
  category: DeviceCategory,
  presets: DevicePreset[] = DEVICE_PRESETS
): DevicePreset[] {
  return presets.filter((d) => d.category === category);
}

export function resolveViewport(
  preset: DevicePreset,
  orientation: Orientation,
  customWidth = 390,
  customHeight = 844
): { width: number; height: number } {
  const baseWidth =
    preset.id === 'custom'
      ? clampViewportSize(customWidth, preset.width)
      : preset.width;
  const baseHeight =
    preset.id === 'custom'
      ? clampViewportSize(customHeight, preset.height)
      : preset.height;

  if (orientation === 'landscape') {
    return { width: baseHeight, height: baseWidth };
  }
  return { width: baseWidth, height: baseHeight };
}

export function normalizeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) {
    return 'http://localhost:3000';
  }
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  if (/^localhost\b|^127\.0\.0\.1\b|^:\d+/i.test(trimmed)) {
    return trimmed.startsWith(':') ? `http://localhost${trimmed}` : `http://${trimmed}`;
  }
  return `http://${trimmed}`;
}
