import http from 'node:http'

import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { fakeWalesPermits } from './fake-permits.js'
import { createMockWalesPermitApiServer } from './server.js'

function get(port, path) {
  return new Promise((resolve, reject) => {
    http
      .get({ host: '127.0.0.1', port, path }, (response) => {
        let body = ''
        response.on('data', (chunk) => {
          body += chunk
        })
        response.on('end', () => {
          resolve({
            status: response.statusCode,
            contentType: response.headers['content-type'],
            body: JSON.parse(body)
          })
        })
      })
      .on('error', reject)
  })
}

describe('mock Wales permit API', () => {
  let server
  let port

  beforeEach(async () => {
    server = createMockWalesPermitApiServer()
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
    port = server.address().port
  })

  afterEach(async () => {
    await new Promise((resolve) => server.close(resolve))
  })

  it('returns the fake permits from /permit', async () => {
    const response = await get(port, '/permit')

    expect(response.status).toBe(200)
    expect(response.contentType).toBe('application/json')
    expect(response.body).toStrictEqual(fakeWalesPermits)
  })

  it('returns 404 for other paths', async () => {
    const response = await get(port, '/permits')

    expect(response.status).toBe(404)
    expect(response.body).toStrictEqual({ error: 'Not found' })
  })
})
