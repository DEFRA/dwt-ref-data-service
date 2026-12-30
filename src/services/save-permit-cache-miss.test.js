import { MongoClient } from 'mongodb'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import {
  permitCacheMissesCollectionName,
  recordPermitCacheMiss
} from './save-permit-cache-miss.js'

describe('recordPermitCacheMiss', () => {
  let client
  let db
  let collection

  beforeAll(async () => {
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
})
