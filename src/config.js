import convict from 'convict'
import convictFormatWithValidator from 'convict-format-with-validator'

import { convictValidateMongoUri } from '#/common/helpers/convict/validate-mongo-uri.js'

convict.addFormat(convictValidateMongoUri)
convict.addFormats(convictFormatWithValidator)

const isProduction = process.env.NODE_ENV === 'production'
const isTest = process.env.NODE_ENV === 'test'

export const config = convict({
  serviceVersion: {
    doc: 'The service version, this variable is injected into your docker container in CDP environments',
    format: String,
    nullable: true,
    default: null,
    env: 'SERVICE_VERSION'
  },
  host: {
    doc: 'The IP address to bind',
    format: 'ipaddress',
    default: '0.0.0.0',
    env: 'HOST'
  },
  port: {
    doc: 'The port to bind',
    format: 'port',
    default: 3001,
    env: 'PORT'
  },
  serviceName: {
    doc: 'Api Service Name',
    format: String,
    default: 'dwt-ref-data-service'
  },
  cdpEnvironment: {
    doc: 'The CDP environment the app is running in. With the addition of "local" for local development',
    format: [
      'local',
      'infra-dev',
      'management',
      'dev',
      'test',
      'perf-test',
      'ext-test',
      'prod'
    ],
    default: 'local',
    env: 'ENVIRONMENT'
  },
  log: {
    isEnabled: {
      doc: 'Is logging enabled',
      format: Boolean,
      default: !isTest,
      env: 'LOG_ENABLED'
    },
    level: {
      doc: 'Logging level',
      format: ['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'],
      default: 'info',
      env: 'LOG_LEVEL'
    },
    format: {
      doc: 'Format to output logs in',
      format: ['ecs', 'pino-pretty'],
      default: isProduction ? 'ecs' : 'pino-pretty',
      env: 'LOG_FORMAT'
    },
    redact: {
      doc: 'Log paths to redact',
      format: Array,
      default: isProduction
        ? ['req.headers.authorization', 'req.headers.cookie', 'res.headers']
        : ['req', 'res', 'responseTime']
    }
  },
  mongo: {
    mongoUrl: {
      doc: 'URI for mongodb',
      format: String,
      default: 'mongodb://127.0.0.1:27017/',
      env: 'MONGO_URI'
    },
    databaseName: {
      doc: 'database for mongodb',
      format: String,
      default: 'dwt-ref-data-service',
      env: 'MONGO_DATABASE'
    },
    mongoOptions: {
      retryWrites: {
        doc: 'Enable Mongo write retries, overrides mongo URI when set.',
        format: Boolean,
        default: null,
        nullable: true,
        env: 'MONGO_RETRY_WRITES'
      },
      readPreference: {
        doc: 'Mongo read preference, overrides mongo URI when set.',
        format: [
          'primary',
          'primaryPreferred',
          'secondary',
          'secondaryPreferred',
          'nearest'
        ],
        default: null,
        nullable: true,
        env: 'MONGO_READ_PREFERENCE'
      }
    }
  },
  httpProxy: {
    doc: 'HTTP Proxy URL',
    format: String,
    nullable: true,
    default: null,
    env: 'HTTP_PROXY'
  },
  tracing: {
    header: {
      doc: 'CDP tracing header name',
      format: String,
      default: 'x-cdp-request-id',
      env: 'TRACING_HEADER'
    }
  },
  stsAuth: {
    audience: {
      doc: 'Accept AWS STS web identity tokens addressed to this audience. Unset turns them off',
      format: String,
      nullable: true,
      default: null,
      env: 'STS_AUDIENCE'
    },
    issuer: {
      doc: "The STS tokens' issuer, which CDP sets on every service",
      format: String,
      nullable: true,
      default: null,
      env: 'CDP_JWT_ISSUER'
    },
    jwksUri: {
      doc: "Where the STS tokens' public keys are, which CDP sets on every service",
      format: String,
      nullable: true,
      default: null,
      env: 'CDP_JWT_JWKS_URI'
    },
    awsAccount: {
      doc: "The AWS account the calling services' IAM roles are in, which CDP sets on every service",
      format: String,
      nullable: true,
      default: null,
      env: 'AWS_ACCOUNT'
    },
    allowedCallers: {
      doc: 'The services that may call with an STS token, by name',
      format: Array,
      default: ['dwt-insights-service'],
      env: 'STS_ALLOWED_CALLERS'
    }
  },
  walesApi: {
    baseUrl: {
      doc: 'Base URL for the Welsh waste permit API',
      format: String,
      default: 'https://placeholder.example.com',
      env: 'WALES_API_BASE_URL'
    },
    permitListPath: {
      doc: 'Path for the Welsh waste permit list endpoint',
      format: String,
      default: '/permit',
      env: 'WALES_API_PERMIT_LIST_PATH'
    }
  }
})

config.validate({ allowed: 'strict' })
