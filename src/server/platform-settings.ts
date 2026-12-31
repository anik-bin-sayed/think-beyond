import { prisma } from "@/lib/prisma";

export const platformDefaults = {
  appName: "Think Beyond",
  description: "A thoughtful community for the things that matter.",
  contactEmail: "",
  defaultLanguage: "en",
  defaultTimeZone: "UTC",
  maintenanceMode: false,
  maintenanceMessage: "We’ll be back shortly.",
  registrationEnabled: true,
  loginEnabled: true,
  postsEnabled: true,
  commentsEnabled: true,
  anonymousPostsEnabled: true,
  imageUploadsEnabled: true,
  maxPostLength: 30000,
  maxCommentLength: 5000,
  defaultPrivateProfiles: false,
} as const;

export type PlatformSettings = typeof platformDefaults;
let cached: { expiresAt: number; value: PlatformSettings } | undefined;

export async function getPlatformSettings(force = false): Promise<PlatformSettings> {
  if (!force && cached && cached.expiresAt > Date.now()) return cached.value;
  try {
    const rows = await prisma.platformSetting.findMany();
    const value: Record<string, unknown> = { ...platformDefaults };
    for (const row of rows) if (row.key in platformDefaults) value[row.key] = row.value;
    cached = { expiresAt: Date.now() + 5000, value: value as PlatformSettings };
  } catch (error) {
    // Platform settings are optional during deploys where the generated client
    // or migration may temporarily lag. Keep auth available with safe defaults.
    console.error("Platform settings unavailable; using defaults", error);
    cached = { expiresAt: Date.now() + 1000, value: platformDefaults };
  }
  return cached.value;
}

export function clearPlatformSettingsCache() {
  cached = undefined;
}
