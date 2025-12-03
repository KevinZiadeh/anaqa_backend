import Fastify from 'fastify'
import app from './app.js'
import notificationService from './services/notification.service.js'
import { prisma } from '../lib/prisma.js'

// Create Fastify instance
const fastify = Fastify({
  logger: {
    level: process.env["NODE_ENV"] === 'production' ? 'info' : 'debug',
    transport: process.env["NODE_ENV"] !== 'production'
      ? {
          target: 'pino-pretty',
          options: {}
        }
      : {
          target: 'pino',
          options: {}
        }
  },
})

/**
 * Main startup function
 */
async function start() {
  try {
    await prisma.$connect()
    fastify.log.info('✅ Database connected successfully')

    // Register main app (autoload)
    await fastify.register(app)

    // // Start notification cron jobs
    // notificationService.startAll?.()

    const port = Number(process.env["PORT"]) || 3000
    const host = process.env["HOST"] || '0.0.0.0'

    await fastify.listen({ port, host })
    fastify.log.info(`🚀 Server running on http://${host}:${port}`)
  } catch (err) {
    fastify.log.error(err)
    process.exit(1)
  }
}

/**
 * Graceful shutdown
 */
async function closeGracefully(signal: string) {
  fastify.log.info(`🧹 Received signal to terminate: ${signal}`)
  await fastify.close()
  await prisma.$disconnect()
  process.exit(0)
}

process.on('SIGINT', closeGracefully)
process.on('SIGTERM', closeGracefully)

start()
