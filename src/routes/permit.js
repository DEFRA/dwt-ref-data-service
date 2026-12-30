import Joi from 'joi'

import { createLogger } from '#/common/helpers/logging/logger.js'
import { fetchWalesPermitList } from '#/services/fetch-wales-permit-list.js'
import {
  getWastePermit,
  saveWastePermits
} from '#/services/save-waste-permits.js'
import {
  deletePermitCacheMiss,
  isPermitCacheMiss,
  recordPermitCacheMiss
} from '#/services/save-permit-cache-miss.js'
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
    const { db } = request

    logger.info({ permitId }, `Fetching permit ${permitId}`)

    const cachedPermit = await getWastePermit(permitId, db)
    if (cachedPermit) {
      await deletePermitCacheMiss(permitId, db)
      logger.info({ permitId }, `Returning cached permit ${permitId}`)
      return h.response(cachedPermit).code(statusCodes.OK)
    }

    if (await isPermitCacheMiss(permitId, db)) {
      logger.info({ permitId }, `Permit ${permitId} was previously not found`)
      return h.response().code(statusCodes.NOT_FOUND)
    }

    const walesPermitList = await fetchWalesPermitList()
    const transformedWalesPermitList = walesPermitList.map((p) =>
      transformWalesPermit(p)
    )
    await saveWastePermits(transformedWalesPermitList, db)

    const fetchedPermit = await getWastePermit(permitId, db)
    if (fetchedPermit) {
      await deletePermitCacheMiss(permitId, db)
      logger.info({ permitId }, `Returning fetched permit ${permitId}`)
      return h.response(fetchedPermit).code(statusCodes.OK)
    }

    await recordPermitCacheMiss(permitId, db)
    logger.info({ permitId }, `Permit ${permitId} not found`)
    return h.response().code(statusCodes.NOT_FOUND)
  }
}
