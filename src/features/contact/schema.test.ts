import { describe, expect, it } from 'vitest'
import { validateContact } from './schema'

const valid = { name: 'Ada', email: 'ada@example.com', message: 'Hello, I would like to talk.' }

describe('validateContact', () => {
  it('accepts valid input and trims it', () => {
    const r = validateContact({ ...valid, name: '  Ada  ' })
    expect(r).toEqual({ data: { ...valid, name: 'Ada' } })
  })

  it('reports every field when empty', () => {
    const r = validateContact({ name: '', email: '', message: '' })
    expect('errors' in r && Object.keys(r.errors).sort()).toEqual(['email', 'message', 'name'])
  })

  it('rejects a malformed email', () => {
    const r = validateContact({ ...valid, email: 'not-an-email' })
    expect('errors' in r && r.errors.email).toBeTruthy()
  })

  it('rejects a message that is too short or too long', () => {
    const short = validateContact({ ...valid, message: 'hi' })
    const long = validateContact({ ...valid, message: 'x'.repeat(2001) })
    expect('errors' in short && short.errors.message).toMatch(/short/)
    expect('errors' in long && long.errors.message).toMatch(/long/)
  })
})
