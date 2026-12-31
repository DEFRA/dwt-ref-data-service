export const statusCodes = {
  OK: 200,
  NO_CONTENT: 204,
  NOT_FOUND: 404
}

export const wastePermitsCollectionName = 'waste-permits'
export const wastePermitTtlSeconds = 24 * 60 * 60

export const permitCacheMissesCollectionName = 'waste-permit-cache-misses'
export const permitCacheMissTtlSeconds = wastePermitTtlSeconds
