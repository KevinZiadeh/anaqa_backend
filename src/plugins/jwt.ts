import fp from 'fastify-plugin'
import jwt, { type FastifyJWTOptions } from '@fastify/jwt'

/**
 * JWT utils for Fastify
 *
 * @see https://github.com/fastify/fastify-jwt
 */
export default fp(async (fastify) => {
  fastify.register(jwt, {
    secret: process.env['JWT_SECRET'],
    // cookie: {
    //   cookieName: 'refreshToken',
    //   signed: false
    // },
    // sign: {
    //   expiresIn: '10m'
    // }
  } as FastifyJWTOptions)
})