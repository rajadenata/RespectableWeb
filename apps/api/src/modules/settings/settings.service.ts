import { contrastRatio, websiteSettingsUpdateSchema } from "@respectable/shared";
import { prisma } from "../../common/database/prisma";
import { notFound, unprocessable } from "../../common/errors/errors";
import { assertWebsiteExists } from "../../common/tenancy";
import { collectMediaIds, mediaService } from "../media/media.service";

function parseStoredTheme(value: string) {
  try {
    return JSON.parse(value) as unknown;
  } catch {
    return {};
  }
}

function presentSettings<T extends { theme: string }>(settings: T) {
  return { ...settings, theme: parseStoredTheme(settings.theme) };
}

async function assertContrast(theme: NonNullable<ReturnType<typeof websiteSettingsUpdateSchema.parse>["theme"]>) {
  const issues: string[] = [];
  if (contrastRatio(theme.colors.ink, theme.colors.surface) < 4.5) issues.push("Teks utama terhadap latar minimal 4.5:1");
  if (contrastRatio("#ffffff", theme.colors.primary) < 4.5) issues.push("Teks putih pada warna primer minimal 4.5:1");
  if (contrastRatio(theme.colors.ink, theme.colors.accentSoft) < 4.5) issues.push("Teks pada aksen lembut minimal 4.5:1");
  if (issues.length > 0) throw unprocessable("Kontras tema tidak memenuhi WCAG AA", { issues });
}

export const settingsService = {
  async get(websiteId: string) {
    await assertWebsiteExists(websiteId);
    const settings = await prisma.websiteSettings.findUnique({ where: { websiteId } });
    if (!settings) throw notFound("Pengaturan website tidak ditemukan");
    return presentSettings(settings);
  },

  async update(websiteId: string, userId: string, raw: unknown) {
    await assertWebsiteExists(websiteId);
    const input = websiteSettingsUpdateSchema.parse(raw);
    if (input.theme) await assertContrast(input.theme);
    const mediaIds = input.theme ? collectMediaIds(input.theme).map((ref) => ref.mediaId) : [];
    if (mediaIds.length > 0) await mediaService.assertOwned(websiteId, mediaIds);
    const row = await prisma.websiteSettings.upsert({
      where: { websiteId },
      create: {
        websiteId,
        tagline: input.tagline,
        metaTitle: input.metaTitle,
        metaDescription: input.metaDescription,
        theme: JSON.stringify(input.theme ?? {}),
        updatedBy: userId,
      },
      update: {
        ...(input.tagline !== undefined ? { tagline: input.tagline } : {}),
        ...(input.metaTitle !== undefined ? { metaTitle: input.metaTitle } : {}),
        ...(input.metaDescription !== undefined ? { metaDescription: input.metaDescription } : {}),
        ...(input.theme ? { theme: JSON.stringify(input.theme), themeVersion: { increment: 1 } } : {}),
        updatedBy: userId,
      },
    });
    if (input.theme) {
      await prisma.$transaction(async (tx) => {
        await tx.mediaReferences.deleteMany({ where: { websiteId, entityType: "website_settings", entityId: row.id } });
        if (mediaIds.length > 0) {
          await tx.mediaReferences.createMany({
            data: collectMediaIds(input.theme).map((ref) => ({
              websiteId,
              mediaId: ref.mediaId,
              entityType: "website_settings",
              entityId: row.id,
              fieldPath: ref.fieldPath,
            })),
            skipDuplicates: true,
          });
        }
      });
    }
    return presentSettings(row);
  },
};
