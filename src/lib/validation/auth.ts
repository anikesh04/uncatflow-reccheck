import { z } from "zod";

export const passwordAuthSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(128, "Password is too long."),
});

export const magicLinkSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
});

export type PasswordAuthInput = z.infer<typeof passwordAuthSchema>;
export type MagicLinkInput = z.infer<typeof magicLinkSchema>;
