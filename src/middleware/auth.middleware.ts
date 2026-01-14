import { UserRole, type User } from "../../generated/prisma/client.js";
import type { FastifyRequest, FastifyReply } from 'fastify';
import '@fastify/jwt'; 
import { prisma } from '../../lib/prisma.js'


// --- Type Definitions & Module Augmentation ---

/**
 * Use module augmentation to add custom properties to Fastify's
 * request object. This tells TypeScript these properties exist.
 */
declare module 'fastify' {
  interface FastifyRequest {
    // This is the custom user object we attach in the `authenticate` hook
    currentUser?: User;
  }
}

/**
 * Augment the `@fastify/jwt` module to type the `request.user`
 * object that is added after `request.jwtVerify()`
 */
declare module '@fastify/jwt' {
  interface FastifyJWT {
    // This is the shape of the data *inside* the JWT payload
    payload: { userId: string, role: string, type?: string }; // Assuming payload has { "userId": "..." }

    // This is the shape of `request.user` after verification
    user: { userId: string, role: string };
  }
}

// --- Middleware Functions ---

/**
 * Authenticates a user by verifying their JWT.
 * If valid, it fetches the user from the DB and attaches
 * it to `request.currentUser`.
 */
export async function authenticate(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  try {
    // 1. Verify the JWT
    // TS now knows `jwtVerify` and `user` (from @fastify/jwt)
    await request.jwtVerify();

    // 2. Fetch the full user from the database
    // `request.user.userId` comes from the augmented FastifyJWT type
    const user = await prisma.user.findUnique({
      where: { id: request.user.userId, },
    });

    if (!user) {
      console.error('Authentication failed: User not found for ID', request.user.userId);
      return reply.status(401).send({ error: "OperationFailed", details: ['AuthenticationRequired'] });
    }
    if (user.role !== request.user.role) {
      console.error('Role mismatch: Token role', request.user.role, 'does not match DB role', user.role);
      return reply.status(401).send({
        error: "OperationFailed",
        details: ["AuthenticationRequired"],
      });
    }

    // 3. Attach the user to the request
    // TS now knows `currentUser` is a valid property on FastifyRequest
    request.currentUser = user;
  } catch (err) {
    reply.status(401).send({ error: "OperationFailed", details: ['AuthenticationRequired'] });
  }
}

export async function optionalAuthenticate(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  try {
    await request.jwtVerify();
    const user = await prisma.user.findUnique({
      where: { id: request.user.userId },
    });
    if (user && user.role === request.user.role) {
      request.currentUser = user;
    }
  } catch (err) {
    // No action needed; user remains unauthenticated
  }
}

/**
 * A hook factory that returns a preHandler to check for user roles.
 * Ensures the authenticated user has one of the specified roles.
 *
 * @param roles - A list of roles (e.g., Role.ADMIN, Role.USER)
 */
export function requireRole(...roles: UserRole[]) {
  return async function (request: FastifyRequest, reply: FastifyReply) {
    if (!request.currentUser) {
      return reply.status(401).send({ error: "OperationFailed", details: ['AuthenticationRequired'] });
    }
    if (!roles.includes(request.currentUser.role)) {
      return reply.status(403).send({ error: "OperationFailed", details: ['InsufficientPermissions'] });
    }
  };
}

/**
 * A preHandler hook that checks if the authenticated
 * user has verified their email address.
 */
export async function requireEmailVerified(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  if (!request.currentUser) {
    return reply.status(401).send({ error: "OperationFailed", details: ['AuthenticationRequired'] });
  }
  if (!request.currentUser.isEmailVerified) {
    return reply.status(403).send({ error: "OperationFailed", details: ['VerificationRequired'] });
  }
}