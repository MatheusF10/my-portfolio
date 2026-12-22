import { ArrowRight, Loader2 } from 'lucide-react'
import { useId, useState, type ComponentProps, type FormEvent, type ReactNode } from 'react'
import { Button } from '../../components/ui/button'
import { cn } from '../../lib/utils'
import { validateContact, type ContactErrors } from './schema'
import { submitContact } from './submit'

type Status = 'idle' | 'sending' | 'success' | 'error'
const empty = { name: '', email: '', message: '' }
const MESSAGE_MAX = 2000

const fieldClass =
  'w-full rounded-xl border border-border bg-background/60 px-4 py-3 text-sm text-foreground outline-none transition-[border-color,box-shadow,background-color] placeholder:text-muted-foreground/70 hover:border-border-hover focus-visible:border-ring focus-visible:bg-background focus-visible:ring-4 focus-visible:ring-ring/20 aria-[invalid=true]:border-red-500 aria-[invalid=true]:focus-visible:ring-red-500/20'

type ControlProps = Pick<ComponentProps<'input'>, 'id' | 'aria-invalid' | 'aria-describedby'>

function Field({
  label,
  error,
  id,
  hint,
  children,
}: {
  label: string
  error?: string
  id: string
  hint?: ReactNode
  children: (p: ControlProps) => ReactNode
}) {
  return (
    <div className="flex flex-col gap-2 text-left">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-sm font-medium text-foreground">
          {label}
        </label>
        {hint}
      </div>
      {children({ id, 'aria-invalid': error ? true : undefined, 'aria-describedby': error ? `${id}-error` : undefined })}
      {error && (
        <p id={`${id}-error`} className="text-xs text-red-500">
          {error}
        </p>
      )}
    </div>
  )
}

/** Contact form: Zod validation, off-screen honeypot and idle/sending/success/error states. */
export function ContactForm({ className }: { className?: string }) {
  const uid = useId()
  const [values, setValues] = useState(empty)
  const [honeypot, setHoneypot] = useState('')
  const [errors, setErrors] = useState<ContactErrors>({})
  const [status, setStatus] = useState<Status>('idle')

  const set = (key: keyof typeof empty) => (e: { target: { value: string } }) => {
    setValues((v) => ({ ...v, [key]: e.target.value }))
    if (errors[key]) setErrors((er) => ({ ...er, [key]: undefined }))
    if (status === 'success' || status === 'error') setStatus('idle')
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (status === 'sending') return
    const result = validateContact(values)
    if ('errors' in result) {
      setErrors(result.errors)
      return
    }
    setErrors({})
    setStatus('sending')
    const ok = await submitContact(result.data, honeypot)
    if (ok) {
      setValues(empty)
      setHoneypot('')
    }
    setStatus(ok ? 'success' : 'error')
  }

  const sending = status === 'sending'
  const count = values.message.length

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className={cn('relative flex w-full max-w-xl flex-col gap-5', className)}
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id={`${uid}-name`} label="Name" error={errors.name}>
          {(p) => (
            <input
              {...p}
              className={fieldClass}
              type="text"
              name="name"
              autoComplete="name"
              placeholder="Your name"
              value={values.name}
              onChange={set('name')}
            />
          )}
        </Field>
        <Field id={`${uid}-email`} label="Email" error={errors.email}>
          {(p) => (
            <input
              {...p}
              className={fieldClass}
              type="email"
              name="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={values.email}
              onChange={set('email')}
            />
          )}
        </Field>
      </div>
      <Field
        id={`${uid}-message`}
        label="Message"
        error={errors.message}
        hint={
          <span className={cn('text-xs tabular-nums', count > MESSAGE_MAX ? 'text-red-500' : 'text-muted-foreground')} aria-hidden>
            {count}/{MESSAGE_MAX}
          </span>
        }
      >
        {(p) => (
          <textarea
            {...p}
            className={cn(fieldClass, 'min-h-36 resize-y leading-relaxed')}
            name="message"
            placeholder="Tell me about your project, question or idea…"
            value={values.message}
            onChange={set('message')}
          />
        )}
      </Field>

      {/* Honeypot: off-screen (not display:none, which some bots skip), skipped by keyboard and screen readers. */}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label htmlFor={`${uid}-website`}>Website</label>
        <input
          id={`${uid}-website`}
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
        />
      </div>

      <div className="flex flex-col items-center gap-4">
        <Button
          type="submit"
          size="lg"
          disabled={sending}
          className="group bg-brand-gradient px-8 text-primary-foreground hover:brightness-110 active:scale-[0.98] disabled:opacity-70"
        >
          {sending ? (
            <>
              <Loader2 className="animate-spin" /> Sending…
            </>
          ) : (
            <>
              Send message <ArrowRight className="transition-transform group-hover:translate-x-1" />
            </>
          )}
        </Button>
        <p className="max-w-sm text-center text-xs text-muted-foreground">
          Your name, email and message are sent to Web3Forms, a form service, and used only to reply to you.
        </p>
      </div>

      <div aria-live="polite">
        {status === 'success' && (
          <p role="status" className="text-center text-sm text-emerald-600 dark:text-emerald-400">
            Thanks! Your message was sent. I’ll get back to you soon.
          </p>
        )}
        {status === 'error' && (
          <p role="alert" className="text-center text-sm text-red-600 dark:text-red-400">
            Something went wrong. Your message is kept, so try again or use the links below.
          </p>
        )}
      </div>
    </form>
  )
}
