import { beforeEach, describe, expect, it, vi } from 'vitest'

import {
  fakeWalesPermit,
  fakeWalesPermits
} from '#/mock-wales-permit-api/fake-permits.js'

vi.mock('#/config.js', () => ({
  config: {
    get: vi.fn(() => ({
      baseUrl: 'https://wales-api.example.com',
      permitListPath: '/permit'
    }))
  }
}))

vi.mock('#/common/helpers/logging/logger.js', () => ({
  createLogger: vi.fn(() => ({
    info: vi.fn()
  }))
}))

const { fetchWalesPermitList, walesWastePermitSchema } =
  await import('./fetch-wales-permit-list.js')
const { createLogger } = await import('#/common/helpers/logging/logger.js')
const { config } = await import('#/config.js')
const logger = createLogger.mock.results[0].value

describe('fetchWalesPermitList', () => {
  beforeEach(() => {
    globalThis.fetchMock.resetMocks()
  })

  it('requests the configured endpoint, validates and logs the permits', async () => {
    globalThis.fetchMock.mockResponseOnce(JSON.stringify(fakeWalesPermits))

    const result = await fetchWalesPermitList()

    expect(globalThis.fetchMock).toHaveBeenCalledWith(
      'https://wales-api.example.com/permit',
      expect.objectContaining({ signal: expect.any(AbortSignal) })
    )
    expect(
      walesWastePermitSchema.validate(fakeWalesPermit).error
    ).toBeUndefined()
    expect(result).toStrictEqual(fakeWalesPermits)
    expect(logger.info).toHaveBeenCalledWith(
      `Fetched ${fakeWalesPermits.length} Wales permit(s)`
    )
  })

  it('throws when the request fails', async () => {
    globalThis.fetchMock.mockResponseOnce('Server error', { status: 500 })

    await expect(fetchWalesPermitList()).rejects.toThrow(
      'Failed to fetch Wales permit list. Status code: 500'
    )
    expect(logger.info).not.toHaveBeenCalled()
  })

  it('throws when the response does not match the schema', async () => {
    const invalidPermit = { ...fakeWalesPermit }
    delete invalidPermit.permitNumber
    globalThis.fetchMock.mockResponseOnce(JSON.stringify([invalidPermit]))

    await expect(fetchWalesPermitList()).rejects.toThrow(
      '"[0].permitNumber" is required'
    )
    expect(logger.info).not.toHaveBeenCalled()
  })

  it('returns fake data in the dev environment', async () => {
    vi.mocked(config.get).mockReturnValueOnce('dev')

    const result = await fetchWalesPermitList()

    expect(globalThis.fetchMock).not.toHaveBeenCalled()
    expect(result).toStrictEqual(fakeWalesPermits)
    expect(logger.info).toHaveBeenCalledWith(
      `Fetched ${fakeWalesPermits.length} Wales permit(s)`
    )
  })

  it('times out if the fetch request takes more than 10s', async () => {
    vi.useFakeTimers()
    const abortController = new AbortController()
    const timeoutSpy = vi
      .spyOn(AbortSignal, 'timeout')
      .mockImplementation((ms) => {
        setTimeout(() => abortController.abort(), ms)
        return abortController.signal
      })
    globalThis.fetchMock.mockImplementationOnce((url, options) => {
      return new Promise((resolve, reject) =>
        options?.signal?.addEventListener('abort', () =>
          reject(new DOMException('The operation was aborted', 'AbortError'))
        )
      )
    })

    const promise = fetchWalesPermitList()
    const expectation = expect(promise).rejects.toThrow(
      'The operation was aborted'
    )

    await vi.advanceTimersByTimeAsync(10_000)
    await vi.advanceTimersByTimeAsync(1)

    await expectation
    expect(timeoutSpy).toHaveBeenCalledWith(10_000)
    expect(logger.info).not.toHaveBeenCalled()

    timeoutSpy.mockRestore()
    vi.useRealTimers()
  })
})
