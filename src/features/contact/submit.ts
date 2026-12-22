import type { ContactInput } from './schema'

const ENDPOINT = 'https://api.web3forms.com/submit'

/** Web3Forms access key, injected at build time. Undefined means the form is not configured. */
export const contactKey: string | undefined = import.meta.env.VITE_WEB3FORMS_KEY || undefined

/**
 * Sends the message. A filled honeypot is dropped without a request and reported as success,
 * so bots get no signal to adapt. Resolves `true` on success, `false` on any failure.
 */
export async function submitContact(input: ContactInput, honeypot: string, key = contactKey): Promise<boolean> {
  if (honeypot.trim() !== '') return true
  if (!key) return false
  try {
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ access_key: key, subject: 'New message from the portfolio', ...input }),
    })
    if (!res.ok) return false
    const body = (await res.json()) as { success?: boolean }
    return body.success === true
  } catch {
    return false
  }
}
