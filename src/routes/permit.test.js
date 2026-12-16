import { afterAll, describe, expect, it, vi } from 'vitest'

vi.mock('#/services/fetch-wales-permit-list.js', () => ({
  fetchWalesPermitList: vi.fn()
}))

vi.mock('#/common/helpers/logging/logger.js', () => ({
  createLogger: vi.fn(() => ({
    info: vi.fn()
  }))
}))

const { permit } = await import('./permit.js')
const { fetchWalesPermitList } =
  await import('#/services/fetch-wales-permit-list.js')
const { createLogger } = await import('#/common/helpers/logging/logger.js')
const logger = createLogger.mock.results[0].value

describe('GET /permit/{permitId}', () => {
  afterAll(() => {
    vi.clearAllMocks()
  })

  it('logs the permit id, fetches the permit list and returns 204 No Content', async () => {
    const permits = [{ permitNumber: 'PERMIT-001' }]
    fetchWalesPermitList.mockResolvedValue(permits)
    const response = { code: vi.fn() }
    response.code.mockReturnValue(response)
    const h = { response: vi.fn(() => response) }

    const result = await permit.handler(
      {
        params: { permitId: 'PERMIT-001' }
      },
      h
    )

    expect(permit.method).toBe('GET')
    expect(permit.path).toBe('/permit/{permitId}')
    expect(logger.info).toHaveBeenCalledWith(
      { permitId: 'PERMIT-001' },
      'Fetching permit PERMIT-001'
    )
    expect(fetchWalesPermitList).toHaveBeenCalledOnce()
    expect(h.response).toHaveBeenCalledWith()
    expect(response.code).toHaveBeenCalledWith(204)
    expect(result).toBe(response)
  })

  it('validates the permitId parameter is provided', () => {
    expect(
      permit.options.validate.params.validate({ permitId: 'PERMIT-001' }).error
    ).toBeUndefined()
    expect(
      permit.options.validate.params.validate({}).error?.message
    ).toContain('"permitId" is required')
  })
})
