import { createLogger } from '#/common/helpers/logging/logger.js'
import { fetchWalesPermitList } from '#/services/fetch-wales-permit-list.js'

const logger = createLogger()

export const permit = {
  method: 'GET',
  path: '/permit/{permitId}',
  handler: async (request, h) => {
    const { permitId } = request.params

    logger.info({ permitId }, `Fetching permit ${permitId}`)

    const permits = await fetchWalesPermitList()

    return h.response(permits)
  }
}
