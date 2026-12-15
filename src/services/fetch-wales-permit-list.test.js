import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('#/config.js', () => ({
  config: {
    get: vi.fn(() => ({
      baseUrl: 'https://wales-api.example.com',
      permitListPath: '/permits'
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
const logger = createLogger.mock.results[0].value

const address = {
  addressLine1: '1 Example Street',
  addressLine2: 'Example Area',
  addressLine3: 'Example County',
  town: 'Cardiff',
  county: 'South Glamorgan',
  postcode: 'CF10 1AA'
}

const permit = {
  permitNumber: 'PERMIT-001',
  issuedDate: '2024-01-01',
  permitStatus: 'Active',
  operationalStatus: 'Operational',
  operator: {
    name: 'Example Waste Operator',
    type: 'Limited Company',
    email: 'operator@example.com',
    telephone: '029 1234 5678',
    address
  },
  siteName: 'Example Site',
  siteAddress: address,
  permitType: 'Standard Rules',
  permitCategory: 'Waste',
  permitRegime: 'Environmental Permitting Regulations',
  permitLimit: 1000,
  permitLimitUnits: 'tonnes',
  authoritySource: 'Natural Resources Wales',
  wasteActivities: [
    {
      activityCode: 'ACT-01',
      activityDescription: 'Storage of waste',
      EWCCodes: ['01 01 01', '01 01 02']
    }
  ]
}

describe('fetchWalesPermitList', () => {
  beforeEach(() => {
    globalThis.fetchMock.resetMocks()
  })

  it('requests the configured endpoint, validates and logs the permits', async () => {
    globalThis.fetchMock.mockResponseOnce(JSON.stringify([permit]))

    const result = await fetchWalesPermitList()

    expect(globalThis.fetchMock).toHaveBeenCalledWith(
      'https://wales-api.example.com/permits'
    )
    expect(walesWastePermitSchema.validate(permit).error).toBeUndefined()
    expect(result).toStrictEqual([permit])
    expect(logger.info).toHaveBeenCalledWith(
      { permits: [permit] },
      'Fetched Wales permit list'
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
    const invalidPermit = { ...permit }
    delete invalidPermit.permitNumber
    globalThis.fetchMock.mockResponseOnce(JSON.stringify([invalidPermit]))

    await expect(fetchWalesPermitList()).rejects.toThrow(
      '"[0].permitNumber" is required'
    )
    expect(logger.info).not.toHaveBeenCalled()
  })
})
