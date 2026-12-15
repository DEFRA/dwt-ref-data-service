import { createMockWalesPermitApiServer } from './server.js'

const port = Number.parseInt(process.env.PORT ?? '3002', 10)
const permitPath = process.env.PERMIT_PATH ?? '/permit'

const server = createMockWalesPermitApiServer({ permitPath })

server.listen(port, '0.0.0.0', () => {
  console.log(
    `Mock Wales permit API listening on http://localhost:${port}${permitPath}`
  )
})
