import { z } from 'zod'

export const contactSchema = z.object({
  name: z.string().trim().min(1, 'Please enter your name').max(80, 'Name is too long (max 80 characters)'),
  email: z.email('Please enter a valid email address'),
  message: z
    .string()
    .trim()
    .min(10, 'Message is too short (min 10 characters)')
    .max(2000, 'Message is too long (max 2000 characters)'),
})
export type ContactInput = z.infer<typeof contactSchema>

export type ContactErrors = Partial<Record<keyof ContactInput, string>>

/** First error message per field, or `null` when the input is valid. */
export function validateContact(input: unknown): { data: ContactInput } | { errors: ContactErrors } {
  const result = contactSchema.safeParse(input)
  if (result.success) return { data: result.data }
  const errors: ContactErrors = {}
  for (const issue of result.error.issues) {
    const key = issue.path[0] as keyof ContactInput
    errors[key] ??= issue.message
  }
  return { errors }
}
