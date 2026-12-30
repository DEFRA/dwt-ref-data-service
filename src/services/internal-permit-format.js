import Joi from 'joi'

/** @typedef {import('./fetch-wales-permit-list.js').WalesWastePermit} WalesWastePermit */

/**
 * @typedef {object} Address
 * @property {string} addressLine1
 * @property {string} addressLine2
 * @property {string} addressLine3
 * @property {string} town
 * @property {string} county
 * @property {string} postcode
 */

/**
 * @typedef {object} WasteActivity
 * @property {string} activityCode
 * @property {string} activityDescription
 * @property {string[]} EWCCodes
 */

/**
 * @typedef {object} WasteOperator
 * @property {string} name
 * @property {string} type
 * @property {string} email
 * @property {string} telephone
 * @property {Address} [address]
 */

/**
 * @typedef {'natural_resources_wales_api' | 'other'} Source
 */

/**
 * @typedef {object} WastePermit
 * @property {Source} source
 * @property {string} permitNumber
 * @property {string} issuedDate
 * @property {string} permitStatus
 * @property {string} operationalStatus
 * @property {WasteOperator} operator
 * @property {string} siteName
 * @property {Address} siteAddress
 * @property {string} permitType
 * @property {string} permitCategory
 * @property {string} permitRegime
 * @property {number} [permitLimit]
 * @property {string} [permitLimitUnits]
 * @property {string} authoritySource
 * @property {WasteActivity[]} wasteActivities
 */

/** @type {import('joi').ObjectSchema<Address>} */
export const addressSchema = Joi.object({
  addressLine1: Joi.string().required(),
  addressLine2: Joi.string().required(),
  addressLine3: Joi.string().required(),
  town: Joi.string().required(),
  county: Joi.string().required(),
  postcode: Joi.string().required()
})

/** @type {import('joi').ObjectSchema<WasteActivity>} */
export const wasteActivitySchema = Joi.object({
  activityCode: Joi.string().required(),
  activityDescription: Joi.string().required(),
  EWCCodes: Joi.array().items(Joi.string()).required()
})

/** @type {import('joi').ObjectSchema<WasteOperator>} */
export const wasteOperatorSchema = Joi.object({
  name: Joi.string().required(),
  type: Joi.string().required(),
  email: Joi.string().required(),
  telephone: Joi.string().required(),
  address: addressSchema.optional()
})

/** @type {import('joi').ObjectSchema<WastePermit>} */
export const wastePermitSchema = Joi.object({
  source: Joi.string().valid('natural_resources_wales_api', 'other').required(),
  permitNumber: Joi.string().required(),
  issuedDate: Joi.string().required(),
  permitStatus: Joi.string().required(),
  operationalStatus: Joi.string().required(),
  operator: wasteOperatorSchema.required(),
  siteName: Joi.string().required(),
  siteAddress: addressSchema.required(),
  permitType: Joi.string().required(),
  permitCategory: Joi.string().required(),
  permitRegime: Joi.string().required(),
  permitLimit: Joi.number().optional(),
  permitLimitUnits: Joi.string().optional(),
  authoritySource: Joi.string().required(),
  wasteActivities: Joi.array().items(wasteActivitySchema).required()
})

/**
 * Transforms a Welsh waste permit into the internal waste permit format.
 *
 * @param {WalesWastePermit} permit The Welsh waste permit to transform
 * @returns {WastePermit} The internal waste permit
 */
export function transformWalesPermit(permit) {
  return { ...permit, source: 'natural_resources_wales_api' }
}
