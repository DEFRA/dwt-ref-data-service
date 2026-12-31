import { MongoClient } from 'mongodb'
import { LockManager } from 'mongo-locks'

import {
  permitCacheMissesCollectionName,
  permitCacheMissTtlSeconds,
  wastePermitsCollectionName,
  wastePermitTtlSeconds
} from '#/common/helpers/constants.js'

const mongoIndexOptionsConflictErrorCode = 85

export const mongoDb = {
  plugin: {
    name: 'mongodb',
    version: '1.0.0',
    register: async function (server, options) {
      server.logger.info('Setting up MongoDb')

      const client = await MongoClient.connect(options.mongoUrl, {
        ...options.mongoOptions
      })

      const databaseName = options.databaseName
      const db = client.db(databaseName)
      const locker = new LockManager(db.collection('mongo-locks'))

      await createIndexes(db)

      server.logger.info(`MongoDb connected to ${databaseName}`)

      server.decorate('server', 'mongoClient', client)
      server.decorate('server', 'db', db)
      server.decorate('server', 'locker', locker)
      server.decorate('request', 'db', () => db, { apply: true })
      server.decorate('request', 'locker', () => locker, { apply: true })

      server.events.on('stop', async () => {
        server.logger.info('Closing Mongo client')
        try {
          await client.close(true)
        } catch (e) {
          server.logger.error(e, 'failed to close mongo client')
        }
      })
    }
  }
}

async function createIndexes(db) {
  await db.collection('mongo-locks').createIndex({ id: 1 })

  const wastePermits = db.collection(wastePermitsCollectionName)
  await wastePermits.createIndex(
    { permitNumber: 1 },
    { name: 'permitNumber_unique', unique: true }
  )
  await ensureTtlIndex(
    db,
    wastePermitsCollectionName,
    { createdAt: 1 },
    'createdAt_ttl',
    wastePermitTtlSeconds
  )

  const permitCacheMisses = db.collection(permitCacheMissesCollectionName)
  await permitCacheMisses.createIndex(
    { permitNumber: 1 },
    { name: 'permitNumber_unique', unique: true }
  )
  await ensureTtlIndex(
    db,
    permitCacheMissesCollectionName,
    { createdAt: 1 },
    'createdAt_ttl',
    permitCacheMissTtlSeconds
  )
}

async function ensureTtlIndex(
  db,
  collectionName,
  keyPattern,
  name,
  expireAfterSeconds
) {
  try {
    await db
      .collection(collectionName)
      .createIndex(keyPattern, { name, expireAfterSeconds })
  } catch (error) {
    if (error?.code !== mongoIndexOptionsConflictErrorCode) {
      throw error
    }

    await db.command({
      collMod: collectionName,
      index: { keyPattern, expireAfterSeconds }
    })
  }
}
