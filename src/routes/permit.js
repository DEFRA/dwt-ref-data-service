import Joi from 'joi'

import { createLogger } from '#/common/helpers/logging/logger.js'
import { fetchWalesPermitList } from '#/services/fetch-wales-permit-list.js'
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

    await fetchWalesPermitList()

    // Currently returns no data as permit internal format, permit storage, and endpoint auth are not implemented
    // TODO: return the given permit from mongo collection
    return h.response().code(statusCodes.NO_CONTENT)
  }
}
