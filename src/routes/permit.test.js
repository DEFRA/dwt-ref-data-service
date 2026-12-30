import { afterAll, describe, expect, it, vi } from 'vitest'

import { fakeWalesPermit } from '#/mock-wales-permit-api/fake-permits.js'

vi.mock('#/services/fetch-wales-permit-list.js', () => ({
  fetchWalesPermitList: vi.fn()
}))

vi.mock('#/services/save-waste-permits.js', () => ({
  saveWastePermits: vi.fn()
}))

vi.mock('#/common/helpers/logging/logger.js', () => ({
  createLogger: vi.fn(() => ({
    info: vi.fn()
  }))
}))

const { permit } = await import('./permit.js')
const { fetchWalesPermitList } =
  await import('#/services/fetch-wales-permit-list.js')
const { saveWastePermits } = await import('#/services/save-waste-permits.js')
const { createLogger } = await import('#/common/helpers/logging/logger.js')
const logger = createLogger.mock.results[0].value

describe('GET /permit/{permitId}', () => {
  afterAll(() => {
    vi.clearAllMocks()
  })

  it('logs the permit id, fetches the permit list and returns 204 No Content', async () => {
    const permits = [{ permitNumber: 'PERMIT-001' }]
    fetchWalesPermitList.mockResolvedValue(permits)
    const db = {}
    const response = { code: vi.fn() }
    response.code.mockReturnValue(response)
    const h = { response: vi.fn(() => response) }

    const result = await permit.handler(
      {
        params: { permitId: 'PERMIT-001' },
        db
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
    expect(saveWastePermits).toHaveBeenCalledWith(
      [
        {
          permitNumber: 'PERMIT-001',
          source: 'natural_resources_wales_api'
        }
      ],
      db
    )
    expect(h.response).toHaveBeenCalledWith()
    expect(response.code).toHaveBeenCalledWith(204)
    expect(result).toBe(response)
  })

  it('logs a redacted version of the first permit without sensitive data', async () => {
    fetchWalesPermitList.mockResolvedValue([fakeWalesPermit])
    const response = { code: vi.fn() }
    response.code.mockReturnValue(response)
    const h = { response: vi.fn(() => response) }

    await permit.handler(
      {
        params: { permitId: fakeWalesPermit.permitNumber },
        db: {}
      },
      h
    )

    const expectedRedactedPermit = {
      source: 'natural_resources_wales_api',
      permitNumber: fakeWalesPermit.permitNumber,
      issuedDate: fakeWalesPermit.issuedDate,
      permitType: fakeWalesPermit.permitType,
      wasteActivities: fakeWalesPermit.wasteActivities
    }
    expect(logger.info).toHaveBeenCalledWith(
      `internal format of first permit included ${JSON.stringify(expectedRedactedPermit)}`
    )

    const loggedMessage = logger.info.mock.calls.at(-1)[0]
    expect(loggedMessage).not.toContain(fakeWalesPermit.operator.name)
    expect(loggedMessage).not.toContain(fakeWalesPermit.operator.email)
    expect(loggedMessage).not.toContain(fakeWalesPermit.operator.telephone)
    expect(loggedMessage).not.toContain(fakeWalesPermit.siteAddress.postcode)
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
