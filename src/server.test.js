describe('#createServer', () => {
  describe.each([
    ['off', false, undefined],
    ['on', true, ['sts']]
  ])('With STS auth %s', (_, on, strategies) => {
    let server
    let config

    beforeAll(async () => {
      // Dynamic imports needed due to config being updated by vitest-mongodb
      ;({ config } = await import('#/config.js'))
      const { createServer } = await import('#/server.js')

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

    if (on) {
      test('Should require an STS token for permits', async () => {
        const { statusCode } = await server.inject({
          method: 'GET',
          url: '/permit/PERMIT-001'
        })

        expect(statusCode).toBe(401)
      })
    }
  })
})
