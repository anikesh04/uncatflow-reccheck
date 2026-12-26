import { z } from "zod";

export const clientFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Client name must be at least 2 characters.")
    .max(120, "Client name must be under 120 characters."),
  contact_email: z
    .string()
    .trim()
    .email("Enter a valid client email address.")
    .max(255, "Email address is too long."),
  default_deadline_day: z.coerce
    .number()
    .int("Deadline day must be a whole number.")
    .min(1, "Deadline day must be between 1 and 28.")
    .max(28, "Deadline day must be between 1 and 28."),
});

export type ClientFormValues = z.infer<typeof clientFormSchema>;
