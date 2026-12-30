import { Db, MongoClient } from 'mongodb'
import { LockManager } from 'mongo-locks'

import {
  wastePermitsCollectionName,
  wastePermitTtlSeconds
} from '#/services/save-waste-permits.js'
import {
  permitCacheMissesCollectionName,
  permitCacheMissTtlSeconds
} from '#/services/save-permit-cache-miss.js'

describe('#mongoDb', () => {
  let server

  describe('Set up', () => {
    beforeAll(async () => {
      // Dynamic import needed due to config being updated by vitest-mongodb
      const { createServer } = await import('#/server.js')

      server = await createServer()
      await server.initialize()
    })

    test('Server should have expected MongoDb decorators', () => {
      expect(server.db).toBeInstanceOf(Db)
      expect(server.mongoClient).toBeInstanceOf(MongoClient)
      expect(server.locker).toBeInstanceOf(LockManager)
    })

    test('MongoDb should have expected database name', () => {
      expect(server.db.databaseName).toBe('dwt-ref-data-service')
    })

    test('MongoDb should have expected namespace', () => {
      expect(server.db.namespace).toBe('dwt-ref-data-service')
    })

    test('MongoDb should have waste permit indexes', async () => {
      const indexes = await server.db
        .collection(wastePermitsCollectionName)
        .indexes()

      expect(indexes).toContainEqual(
        expect.objectContaining({
          key: { permitNumber: 1 },
          unique: true
        })
      )
      expect(indexes).toContainEqual(
        expect.objectContaining({
          key: { createdAt: 1 },
          expireAfterSeconds: wastePermitTtlSeconds
        })
      )
    })

    test('MongoDb should have permit cache miss indexes', async () => {
      const indexes = await server.db
        .collection(permitCacheMissesCollectionName)
        .indexes()

      expect(indexes).toContainEqual(
        expect.objectContaining({
          key: { permitNumber: 1 },
          unique: true
        })
      )
      expect(indexes).toContainEqual(
        expect.objectContaining({
          key: { createdAt: 1 },
          expireAfterSeconds: permitCacheMissTtlSeconds
        })
      )
      expect(permitCacheMissTtlSeconds).toBe(wastePermitTtlSeconds)
    })
  })

  describe('Shut down', () => {
    beforeAll(async () => {
      // Dynamic import needed due to config being updated by vitest-mongodb
      const { createServer } = await import('#/server.js')

      server = await createServer()
      await server.initialize()
    })

    test('Should close Mongo client on server stop', async () => {
      const closeSpy = vi.spyOn(server.mongoClient, 'close')
      await server.stop({ timeout: 1000 })

      expect(closeSpy).toHaveBeenCalledWith(true)
    })
  })
})
