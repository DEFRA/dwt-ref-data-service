import Joi from 'joi'

import { createLogger } from '#/common/helpers/logging/logger.js'
import { fetchWalesPermitList } from '#/services/fetch-wales-permit-list.js'
import { transformWalesPermit } from '../services/internal-permit-format.js'
import { statusCodes } from '../common/helpers/constants.js'

const logger = createLogger()

export const permit = {
  method: 'GET',
  path: '/permit/{permitId}',
  options: {
    validate: {
      params: Joi.object({
        permitId: Joi.string().required()
      })
    }
  },
  handler: async (request, h) => {
    const { permitId } = request.params

    logger.info({ permitId }, `Fetching permit ${permitId}`)

    const walesPermitList = await fetchWalesPermitList()
    const firstWelshPermit = walesPermitList[0]
    if (firstWelshPermit !== undefined) {
      const transformedPermit = transformWalesPermit(firstWelshPermit)
      const redactedPermit = {
        issuingAuthority: transformedPermit.issuingAuthority,
        permitNumber: transformedPermit.permitNumber,
        issuedDate: transformedPermit.issuedDate,
        permitType: transformedPermit.permitType,
        wasteActivities: transformedPermit.wasteActivities
      }
      logger.info(
        `internal format of first permit included ${JSON.stringify(redactedPermit)}`
      )
    }

    // Currently returns no data as permit internal format, permit storage, and endpoint auth are not implemented
    // TODO: return the given permit from mongo collection
    return h.response().code(statusCodes.NO_CONTENT)
  }
}
