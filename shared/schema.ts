import { z } from "zod";

export const brandGuideSchema = z.object({
  primaryColors: z.array(z.string()),
  secondaryColors: z.array(z.string()),
  accentColors: z.array(z.string()),
  fonts: z.array(z.string()),
  logoPosition: z.string(),
  logoUrl: z.string(),
  logoFileName: z.string(),
  logoFileType: z.string(),
  secondLogoUrl: z.string(),
  secondLogoFileName: z.string(),
  secondLogoFileType: z.string(),
});

export type BrandGuide = z.infer<typeof brandGuideSchema>;

export const clientSchema = z.object({
  id: z.string(),
  name: z.string(),
  brandGuide: brandGuideSchema,
});

export type Client = z.infer<typeof clientSchema>;
