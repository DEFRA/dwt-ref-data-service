import { MongoClient } from 'mongodb'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import { permitCacheMissesCollectionName } from '#/common/helpers/constants.js'

describe('recordPermitCacheMiss', () => {
  let client
  let db
  let collection
  let deletePermitCacheMiss
  let isPermitCacheMiss
  let recordPermitCacheMiss

  beforeAll(async () => {
    // Dynamic import needed because the logger loads config, which needs the
    // MONGO_URI set by vitest-mongodb
    ;({ deletePermitCacheMiss, isPermitCacheMiss, recordPermitCacheMiss } =
      await import('./save-permit-cache-miss.js'))
    client = await MongoClient.connect(process.env.MONGO_URI)
    db = client.db('record-permit-cache-miss-test')
    collection = db.collection(permitCacheMissesCollectionName)
  })

  beforeEach(async () => {
    await collection.drop().catch(() => {})
  })

  afterAll(async () => {
    await db.dropDatabase()
    await client.close()
  })

  it('records a cache miss for the permit number', async () => {
    await recordPermitCacheMiss('PERMIT-001', db)

    const cacheMiss = await collection.findOne({
      permitNumber: 'PERMIT-001'
    })
    expect(cacheMiss).toMatchObject({ permitNumber: 'PERMIT-001' })
    expect(cacheMiss.createdAt).toBeInstanceOf(Date)
  })

  it('overwrites an existing cache miss for the same permit number', async () => {
    await recordPermitCacheMiss('PERMIT-001', db)
    await recordPermitCacheMiss('PERMIT-001', db)

    expect(await collection.countDocuments()).toBe(1)
  })

  it('checks whether a permit number is recorded as a cache miss', async () => {
    await expect(isPermitCacheMiss('PERMIT-001', db)).resolves.toBe(false)

    await recordPermitCacheMiss('PERMIT-001', db)

    await expect(isPermitCacheMiss('PERMIT-001', db)).resolves.toBe(true)
    await expect(isPermitCacheMiss('PERMIT-002', db)).resolves.toBe(false)
  })

  it('deletes a recorded cache miss for a permit number', async () => {
    await recordPermitCacheMiss('PERMIT-001', db)
    await recordPermitCacheMiss('PERMIT-002', db)

    const result = await deletePermitCacheMiss('PERMIT-001', db)

    expect(result.deletedCount).toBe(1)
    await expect(isPermitCacheMiss('PERMIT-001', db)).resolves.toBe(false)
    await expect(isPermitCacheMiss('PERMIT-002', db)).resolves.toBe(true)
  })

  it('does nothing when deleting a cache miss that does not exist', async () => {
    const result = await deletePermitCacheMiss('PERMIT-001', db)

    expect(result.deletedCount).toBe(0)
  })
})
