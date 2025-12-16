import fp from 'fastify-plugin'
import cors, { type FastifyCorsOptions } from '@fastify/cors'

/**
 * JWT utils for Fastify
 *
 * @see https://github.com/fastify/fastify-jwt
 */
export default fp<FastifyCorsOptions>(async (fastify) => {
  fastify.register(cors, {
    origin: 'http://localhost:8081',   // your frontend dev URL
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'OPTIONS', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
})
