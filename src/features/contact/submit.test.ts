import { afterEach, describe, expect, it, vi } from 'vitest'
import { submitContact } from './submit'

const input = { name: 'Ada', email: 'ada@example.com', message: 'Hello, I would like to talk.' }
const fetchMock = vi.fn()

afterEach(() => {
  fetchMock.mockReset()
  vi.unstubAllGlobals()
})

function stub(response: () => Promise<unknown>) {
  fetchMock.mockImplementation(response)
  vi.stubGlobal('fetch', fetchMock)
}

describe('submitContact', () => {
  it('posts JSON with the key and resolves true on success', async () => {
    stub(async () => ({ ok: true, json: async () => ({ success: true }) }))
    await expect(submitContact(input, '', 'test-key')).resolves.toBe(true)
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('https://api.web3forms.com/submit')
    expect(JSON.parse(init.body)).toMatchObject({ access_key: 'test-key', ...input })
  })

  it('resolves false when the service rejects the message', async () => {
    stub(async () => ({ ok: true, json: async () => ({ success: false }) }))
    await expect(submitContact(input, '', 'test-key')).resolves.toBe(false)
  })

  it('resolves false on an HTTP error', async () => {
    stub(async () => ({ ok: false, json: async () => ({}) }))
    await expect(submitContact(input, '', 'test-key')).resolves.toBe(false)
  })

  it('resolves false on a network error', async () => {
    stub(async () => {
      throw new TypeError('network')
    })
    await expect(submitContact(input, '', 'test-key')).resolves.toBe(false)
  })

  it('drops a filled honeypot without calling fetch and reports success', async () => {
    stub(async () => ({ ok: true, json: async () => ({ success: true }) }))
    await expect(submitContact(input, 'http://spam.example', 'test-key')).resolves.toBe(true)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('does not call fetch without a key', async () => {
    stub(async () => ({ ok: true, json: async () => ({ success: true }) }))
    await expect(submitContact(input, '', '')).resolves.toBe(false)
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
