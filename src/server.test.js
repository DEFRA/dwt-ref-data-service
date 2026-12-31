describe('#createServer', () => {
  describe.each([
    ['off', false, ['basic']],
    ['on', true, ['sts', 'basic']]
  ])('With STS auth %s', (_, on, strategies) => {
    let server
    let config

    beforeAll(async () => {
      // Dynamic imports needed due to config being updated by vitest-mongodb
      ;({ config } = await import('#/config.js'))
      const { createServer } = await import('#/server.js')

      process.env.ACCESS_CRED_TEST = btoa('tester=secret')

      if (on) {
        config.set('stsAuth.audience', 'dwt-ref-data-service')
        config.set(
          'stsAuth.issuer',
          'https://example.tokens.sts.global.api.aws'
        )
        config.set(
          'stsAuth.jwksUri',
          'https://example.tokens.sts.global.api.aws/.well-known/jwks.json'
        )
        config.set('stsAuth.awsAccount', '123456789012')
      }

      server = await createServer()
    })

    afterAll(async () => {
      await server?.stop({ timeout: 0 })
      delete process.env.ACCESS_CRED_TEST
      config.set('stsAuth.audience', null)
      config.set('stsAuth.issuer', null)
      config.set('stsAuth.jwksUri', null)
      config.set('stsAuth.awsAccount', null)
    })

    test('Should set the default auth strategy', () => {
      expect(server.auth.settings.default?.strategies).toEqual(strategies)
    })

    test('Should answer health checks without credentials', async () => {
      const { statusCode } = await server.inject({
        method: 'GET',
        url: '/health'
      })

      expect(statusCode).toBe(200)
    })

    test('Should authenticate with basic auth', async () => {
      server.route({
        method: 'GET',
        path: '/basic-auth-test',
        handler: (request) => request.auth.credentials
      })

      const { statusCode, result } = await server.inject({
        method: 'GET',
        url: '/basic-auth-test',
        headers: { authorization: `Basic ${btoa('tester:secret')}` }
      })

      expect(statusCode).toBe(200)
      expect(result).toEqual({ username: 'tester' })
    })

    test('Should require credentials for permits', async () => {
      const { statusCode } = await server.inject({
        method: 'GET',
        url: '/permit/PERMIT-001'
      })

      expect(statusCode).toBe(401)
    })
  })
})
