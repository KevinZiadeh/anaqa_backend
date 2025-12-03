import fp from 'fastify-plugin'
import fastifyRateLimit from '@fastify/rate-limit'

/**
 * A low overhead rate limiter for your routes
 *
 * @see https://github.com/fastify/fastify-rate-limit
 */
export default fp(async (fastify) => {
  fastify.register(fastifyRateLimit, {
    max: 100,
    timeWindow: '1 minute'
  })
})
