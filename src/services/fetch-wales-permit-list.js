import Joi from 'joi'

import { config } from '#/config.js'
import { createLogger } from '#/common/helpers/logging/logger.js'
import { fakeWalesPermits } from '../mock-wales-permit-api/fake-permits.js'

const logger = createLogger()
const { baseUrl, permitListPath } = config.get('walesApi')

// Exact return type pending Welsh API documentation
/**
 * @typedef {object} WalesAddress
 * @property {string} addressLine1
 * @property {string} addressLine2
 * @property {string} addressLine3
 * @property {string} town
 * @property {string} county
 * @property {string} postcode
 */

/**
 * @typedef {object} WalesWasteActivity
 * @property {string} activityCode
 * @property {string} activityDescription
 * @property {string[]} EWCCodes
 */

/**
 * @typedef {object} WalesWasteOperator
 * @property {string} name
 * @property {string} type
 * @property {string} email
 * @property {string} telephone
 * @property {WalesAddress} [address]
 */

/**
 * @typedef {object} WalesWastePermit
 * @property {string} permitNumber
 * @property {string} issuedDate
 * @property {string} permitStatus
 * @property {string} operationalStatus
 * @property {WalesWasteOperator} operator
 * @property {string} siteName
 * @property {WalesAddress} siteAddress
 * @property {string} permitType
 * @property {string} permitCategory
 * @property {string} permitRegime
 * @property {number} [permitLimit]
 * @property {string} [permitLimitUnits]
 * @property {string} authoritySource
 * @property {WalesWasteActivity[]} wasteActivities
 */

/** @type {import('joi').ObjectSchema<WalesAddress>} */
export const walesAddressSchema = Joi.object({
  addressLine1: Joi.string().required(),
  addressLine2: Joi.string().required(),
  addressLine3: Joi.string().required(),
  town: Joi.string().required(),
  county: Joi.string().required(),
  postcode: Joi.string().required()
})

/** @type {import('joi').ObjectSchema<WalesWasteActivity>} */
export const walesWasteActivitySchema = Joi.object({
  activityCode: Joi.string().required(),
  activityDescription: Joi.string().required(),
  EWCCodes: Joi.array().items(Joi.string()).required()
})

/** @type {import('joi').ObjectSchema<WalesWasteOperator>} */
export const walesWasteOperatorSchema = Joi.object({
  name: Joi.string().required(),
  type: Joi.string().required(),
  email: Joi.string().required(),
  telephone: Joi.string().required(),
  address: walesAddressSchema.optional()
})

/** @type {import('joi').ObjectSchema<WalesWastePermit>} */
export const walesWastePermitSchema = Joi.object({
  permitNumber: Joi.string().required(),
  issuedDate: Joi.string().required(),
  permitStatus: Joi.string().required(),
  operationalStatus: Joi.string().required(),
  operator: walesWasteOperatorSchema.required(),
  siteName: Joi.string().required(),
  siteAddress: walesAddressSchema.required(),
  permitType: Joi.string().required(),
  permitCategory: Joi.string().required(),
  permitRegime: Joi.string().required(),
  permitLimit: Joi.number().optional(),
  permitLimitUnits: Joi.string().optional(),
  authoritySource: Joi.string().required(),
  wasteActivities: Joi.array().items(walesWasteActivitySchema).required()
})

/** @type {import('joi').ArraySchema<WalesWastePermit[]>} */
export const walesPermitListSchema = Joi.array()
  .items(walesWastePermitSchema)
  .required()

/**
 * Fetches the Welsh waste permit list, validates it against the internal
 * schema, and logs the validated data.
 *
 * @returns {Promise<WalesWastePermit[]>} The validated Welsh waste permits
 */
export async function fetchWalesPermitList() {
  // In dev environment, return fake data without making an external request
  if (config.get('cdpEnvironment') === 'dev') {
    logger.info(`Fetched ${fakeWalesPermits.length} Wales permit(s)`)
    return fakeWalesPermits
  }

  const response = await fetch(`${baseUrl}${permitListPath}`, {
    signal: AbortSignal.timeout(10_000)
  })

  if (!response.ok) {
    throw new Error(
      `Failed to fetch Wales permit list. Status code: ${response.status}`
    )
  }

  const data = await response.json()
  const { value, error } = walesPermitListSchema.validate(data, {
    abortEarly: false
  })

  if (error) {
    throw new Error(error.message)
  }

  logger.info(`Fetched ${fakeWalesPermits.length} Wales permit(s)`)
  return value
}
