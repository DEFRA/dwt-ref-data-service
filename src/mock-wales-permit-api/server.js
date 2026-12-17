import http from 'node:http'

import { statusCodes } from '../common/helpers/constants.js'
import { fakeWalesPermits } from './fake-permits.js'

export function createMockWalesPermitApiServer({
  permitPath = '/permit'
} = {}) {
  return http.createServer((request, response) => {
    const { pathname } = new URL(request.url, `http://${request.headers.host}`)

    if (request.method === 'GET' && pathname === permitPath) {
      response.writeHead(statusCodes.OK, { 'Content-Type': 'application/json' })
      response.end(JSON.stringify(fakeWalesPermits))
      return
    }

    response.writeHead(statusCodes.NOT_FOUND, {
      'Content-Type': 'application/json'
    })
    response.end(JSON.stringify({ error: 'Not found' }))
  })
}
