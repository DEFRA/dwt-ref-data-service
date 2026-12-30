import { createLogger } from '#/common/helpers/logging/logger.js'

import { wastePermitTtlSeconds } from './save-waste-permits.js'

const logger = createLogger()

export const permitCacheMissesCollectionName = 'waste-permit-cache-misses'
export const permitCacheMissTtlSeconds = wastePermitTtlSeconds

/**
 * Records a cache miss for a permit number. Existing entries for the same
 * permit number are overwritten and expire after 24 hours.
 *
 * @param {string} permitNumber The permit number that was not found in the cache
 * @param {import('mongodb').Db} db The MongoDb database
 * @returns {Promise<import('mongodb').UpdateResult>} The replace result
 */
export async function recordPermitCacheMiss(permitNumber, db) {
  const collection = db.collection(permitCacheMissesCollectionName)
  const result = await collection.replaceOne(
    { permitNumber },
    { permitNumber, createdAt: new Date() },
    { upsert: true }
  )

  logger.info(`Recorded cache miss for permit ${permitNumber}`)
  return result
}

/**
 * Checks whether a permit number has been recorded as a cache miss.
 *
 * @param {string} permitNumber The permit number to look up
 * @param {import('mongodb').Db} db The MongoDb database
 * @returns {Promise<boolean>} Whether the permit number is a recorded cache miss
 */
export async function isPermitCacheMiss(permitNumber, db) {
  const cacheMiss = await db
    .collection(permitCacheMissesCollectionName)
    .findOne({ permitNumber })

  return cacheMiss !== null
}
