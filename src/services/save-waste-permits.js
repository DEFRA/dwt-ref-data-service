import { createLogger } from '#/common/helpers/logging/logger.js'
import {
  wastePermitsCollectionName,
  wastePermitTtlSeconds
} from '#/common/helpers/constants.js'

const logger = createLogger()

export { wastePermitsCollectionName, wastePermitTtlSeconds }

/**
 * Saves waste permits to MongoDb, keyed by permitNumber. Existing permits with
 * the same permitNumber are overwritten and each permit expires after 24 hours.
 *
 * @param {import('./internal-permit-format.js').WastePermit[]} permits The waste permits to save
 * @param {import('mongodb').Db} db The MongoDb database
 * @returns {Promise<import('mongodb').BulkWriteResult | undefined>} The bulk write result
 */
export async function saveWastePermits(permits, db) {
  if (permits.length === 0) {
    logger.info('Saved 0 waste permit(s) to MongoDb')
    return undefined
  }

  const collection = db.collection(wastePermitsCollectionName)

  const createdAt = new Date()
  const result = await collection.bulkWrite(
    permits.map((permit) => ({
      replaceOne: {
        filter: { permitNumber: permit.permitNumber },
        replacement: { ...permit, createdAt },
        upsert: true
      }
    }))
  )

  logger.info(`Saved ${permits.length} waste permit(s) to MongoDb`)
  return result
}

/**
 * Gets a waste permit from MongoDb by its permit number, including the
 * createdAt timestamp stored in MongoDb.
 *
 * @param {string} permitNumber The permit number to look up
 * @param {import('mongodb').Db} db The MongoDb database
 * @returns {Promise<(import('./internal-permit-format.js').WastePermit & { fetchedAt: Date }) | null>} The permit, or null if not found
 */
export async function getWastePermit(permitNumber, db) {
  const permit = await db
    .collection(wastePermitsCollectionName)
    .findOne({ permitNumber }, { projection: { _id: 0 } })
  if (permit === null) {
    return null
  }
  const { createdAt: _, ...permitWithFetchedAt } = {
    ...permit,
    fetchedAt: permit.createdAt
  }
  return permitWithFetchedAt
}
