import { MongoClient } from 'mongodb'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import { fakeWalesPermit } from '#/mock-wales-permit-api/fake-permits.js'

import { transformWalesPermit } from './internal-permit-format.js'
import {
  saveWastePermits,
  wastePermitsCollectionName,
  wastePermitTtlSeconds
} from './save-waste-permits.js'

describe('saveWastePermits', () => {
  let client
  let db
  let collection

  beforeAll(async () => {
    client = await MongoClient.connect(process.env.MONGO_URI)
    db = client.db('save-waste-permits-test')
    collection = db.collection(wastePermitsCollectionName)
  })

  beforeEach(async () => {
    await collection.drop().catch(() => {})
  })

  afterAll(async () => {
    await db.dropDatabase()
    await client.close()
  })

  it('saves waste permits keyed by permitNumber with a 24 hour TTL', async () => {
    const permit = transformWalesPermit(fakeWalesPermit)

    await saveWastePermits([permit], db)

    const savedPermit = await collection.findOne({
      permitNumber: permit.permitNumber
    })
    expect(savedPermit).toMatchObject(permit)
    expect(savedPermit.createdAt).toBeInstanceOf(Date)

    const indexes = await collection.indexes()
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
    expect(wastePermitTtlSeconds).toBe(24 * 60 * 60)
  })

  it('overwrites an existing permit with the same permitNumber', async () => {
    const permit = transformWalesPermit(fakeWalesPermit)
    await saveWastePermits([permit], db)

    const updatedPermit = { ...permit, siteName: 'Updated Site' }
    await saveWastePermits([updatedPermit], db)

    expect(await collection.countDocuments()).toBe(1)
    const savedPermit = await collection.findOne({
      permitNumber: permit.permitNumber
    })
    expect(savedPermit).toMatchObject(updatedPermit)
  })

  it('does nothing when there are no permits to save', async () => {
    await expect(saveWastePermits([], db)).resolves.toBeUndefined()
    expect(await collection.countDocuments()).toBe(0)
  })
})
