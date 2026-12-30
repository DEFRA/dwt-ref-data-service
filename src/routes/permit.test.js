import { beforeEach, describe, expect, it, vi } from 'vitest'

import { fakeWalesPermit } from '#/mock-wales-permit-api/fake-permits.js'

vi.mock('#/services/fetch-wales-permit-list.js', () => ({
  fetchWalesPermitList: vi.fn()
}))

vi.mock('#/services/save-waste-permits.js', () => ({
  getWastePermit: vi.fn(),
  saveWastePermits: vi.fn()
}))

vi.mock('#/services/save-permit-cache-miss.js', () => ({
  deletePermitCacheMiss: vi.fn(),
  isPermitCacheMiss: vi.fn(),
  recordPermitCacheMiss: vi.fn()
}))

vi.mock('#/common/helpers/logging/logger.js', () => ({
  createLogger: vi.fn(() => ({
    info: vi.fn()
  }))
}))

const { permit } = await import('./permit.js')
const { fetchWalesPermitList } =
  await import('#/services/fetch-wales-permit-list.js')
const { getWastePermit, saveWastePermits } =
  await import('#/services/save-waste-permits.js')
const { deletePermitCacheMiss, isPermitCacheMiss, recordPermitCacheMiss } =
  await import('#/services/save-permit-cache-miss.js')
const { createLogger } = await import('#/common/helpers/logging/logger.js')
const logger = createLogger.mock.results[0].value

function createResponse() {
  const response = { code: vi.fn() }
  response.code.mockReturnValue(response)
  const h = { response: vi.fn(() => response) }
  return { h, response }
}

describe('GET /permit/{permitId}', () => {
  beforeEach(() => {
    isPermitCacheMiss.mockResolvedValue(false)
    getWastePermit.mockResolvedValue(null)
    fetchWalesPermitList.mockResolvedValue([])
    saveWastePermits.mockResolvedValue(undefined)
    recordPermitCacheMiss.mockResolvedValue(undefined)
    deletePermitCacheMiss.mockResolvedValue({ deletedCount: 0 })
  })

  it('returns 404 when the permit is in the cache miss collection', async () => {
    const db = {}
    isPermitCacheMiss.mockResolvedValue(true)
    const { h, response } = createResponse()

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
    expect(getWastePermit).toHaveBeenCalledWith('PERMIT-001', db)
    expect(isPermitCacheMiss).toHaveBeenCalledWith('PERMIT-001', db)
    expect(fetchWalesPermitList).not.toHaveBeenCalled()
    expect(saveWastePermits).not.toHaveBeenCalled()
    expect(recordPermitCacheMiss).not.toHaveBeenCalled()
    expect(deletePermitCacheMiss).not.toHaveBeenCalled()
    expect(h.response).toHaveBeenCalledWith()
    expect(response.code).toHaveBeenCalledWith(404)
    expect(result).toBe(response)
  })

  it('returns the cached permit and deletes any cache miss when it is in the internal permit cache', async () => {
    const db = {}
    const createdAt = new Date('2026-01-01T00:00:00.000Z')
    const cachedPermit = {
      ...fakeWalesPermit,
      source: 'natural_resources_wales_api',
      createdAt
    }
    getWastePermit.mockResolvedValue(cachedPermit)
    isPermitCacheMiss.mockResolvedValue(true)
    const { h, response } = createResponse()

    const result = await permit.handler(
      {
        params: { permitId: cachedPermit.permitNumber },
        db
      },
      h
    )

    expect(getWastePermit).toHaveBeenCalledWith(cachedPermit.permitNumber, db)
    expect(deletePermitCacheMiss).toHaveBeenCalledWith(
      cachedPermit.permitNumber,
      db
    )
    expect(isPermitCacheMiss).not.toHaveBeenCalled()
    expect(fetchWalesPermitList).not.toHaveBeenCalled()
    expect(saveWastePermits).not.toHaveBeenCalled()
    expect(recordPermitCacheMiss).not.toHaveBeenCalled()
    expect(h.response).toHaveBeenCalledWith(cachedPermit)
    expect(response.code).toHaveBeenCalledWith(200)
    expect(result).toBe(response)
  })

  it('fetches, saves and returns the permit when it is not cached', async () => {
    const db = {}
    const createdAt = new Date('2026-01-01T00:00:00.000Z')
    const transformedPermit = {
      ...fakeWalesPermit,
      source: 'natural_resources_wales_api'
    }
    const returnedPermit = { ...transformedPermit, createdAt }
    fetchWalesPermitList.mockResolvedValue([fakeWalesPermit])
    getWastePermit
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(returnedPermit)
    const { h, response } = createResponse()

    const result = await permit.handler(
      {
        params: { permitId: fakeWalesPermit.permitNumber },
        db
      },
      h
    )

    expect(fetchWalesPermitList).toHaveBeenCalledOnce()
    expect(saveWastePermits).toHaveBeenCalledWith([transformedPermit], db)
    expect(getWastePermit).toHaveBeenCalledTimes(2)
    expect(getWastePermit).toHaveBeenNthCalledWith(
      1,
      fakeWalesPermit.permitNumber,
      db
    )
    expect(getWastePermit).toHaveBeenNthCalledWith(
      2,
      fakeWalesPermit.permitNumber,
      db
    )
    expect(recordPermitCacheMiss).not.toHaveBeenCalled()
    expect(deletePermitCacheMiss).toHaveBeenCalledWith(
      fakeWalesPermit.permitNumber,
      db
    )
    expect(h.response).toHaveBeenCalledWith(returnedPermit)
    expect(response.code).toHaveBeenCalledWith(200)
    expect(result).toBe(response)
  })

  it('records a cache miss and returns 404 when the fetched permit is not found', async () => {
    const db = {}
    const permitId = 'MISSING-PERMIT'
    fetchWalesPermitList.mockResolvedValue([fakeWalesPermit])
    const { h, response } = createResponse()

    const result = await permit.handler(
      {
        params: { permitId },
        db
      },
      h
    )

    expect(saveWastePermits).toHaveBeenCalledWith(
      [
        {
          ...fakeWalesPermit,
          source: 'natural_resources_wales_api'
        }
      ],
      db
    )
    expect(recordPermitCacheMiss).toHaveBeenCalledWith(permitId, db)
    expect(deletePermitCacheMiss).not.toHaveBeenCalled()
    expect(h.response).toHaveBeenCalledWith()
    expect(response.code).toHaveBeenCalledWith(404)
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
