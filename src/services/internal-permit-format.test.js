import { describe, expect, it } from 'vitest'

import { fakeWalesPermit } from '#/mock-wales-permit-api/fake-permits.js'

import {
  transformWalesPermit,
  wastePermitSchema
} from './internal-permit-format.js'

describe('transformWalesPermit', () => {
  it('transforms a Wales waste permit into a WastePermit with a wales issuing authority', () => {
    const result = transformWalesPermit(fakeWalesPermit)

    expect(result).toStrictEqual({
      ...fakeWalesPermit,
      source: 'natural_resources_wales_api'
    })
    expect(wastePermitSchema.validate(result).error).toBeUndefined()
  })
})
