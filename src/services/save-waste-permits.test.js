import { MongoClient } from 'mongodb'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import { wastePermitsCollectionName } from '#/common/helpers/constants.js'
import { fakeWalesPermit } from '#/mock-wales-permit-api/fake-permits.js'

import { transformWalesPermit } from './internal-permit-format.js'

describe('saveWastePermits', () => {
  let client
  let db
  let collection
  let saveWastePermits
  let getWastePermit

  beforeAll(async () => {
    // Dynamic import needed because the logger loads config, which needs the
    // MONGO_URI set by vitest-mongodb
    ;({ saveWastePermits, getWastePermit } =
      await import('./save-waste-permits.js'))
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

  it('saves waste permits keyed by permitNumber', async () => {
    const permit = transformWalesPermit(fakeWalesPermit)

    await saveWastePermits([permit], db)

    const savedPermit = await collection.findOne({
      permitNumber: permit.permitNumber
    })
    expect(savedPermit).toMatchObject(permit)
    expect(savedPermit.createdAt).toBeInstanceOf(Date)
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

  it("gets a saved permit including the fetchedAt from MongoDb's createdAt", async () => {
    const permit = transformWalesPermit(fakeWalesPermit)
    await saveWastePermits([permit], db)

    const storedPermit = await collection.findOne({
      permitNumber: permit.permitNumber
    })
    const foundPermit = await getWastePermit(permit.permitNumber, db)

    expect(foundPermit).toStrictEqual({
      ...permit,
      fetchedAt: storedPermit.createdAt
    })
    expect(foundPermit.fetchedAt).toBeInstanceOf(Date)
    await expect(getWastePermit('MISSING-PERMIT', db)).resolves.toBeNull()
  })
})
