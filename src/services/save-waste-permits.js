import { createLogger } from '#/common/helpers/logging/logger.js'

const logger = createLogger()

export const wastePermitsCollectionName = 'waste-permits'
export const wastePermitTtlSeconds = 24 * 60 * 60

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

  await collection.createIndex(
    { permitNumber: 1 },
    { name: 'permitNumber_unique', unique: true }
  )
  await collection.createIndex(
    { createdAt: 1 },
    { name: 'createdAt_ttl', expireAfterSeconds: wastePermitTtlSeconds }
  )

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
