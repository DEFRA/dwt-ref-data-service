import { health } from '#/routes/health.js'
import { permit } from '#/routes/permit.js'

export const router = {
  plugin: {
    name: 'router',
    register: (server, _options) => {
      server.route([health, permit])
    }
  }
}
