import { authenticate } from "@/middleware/auth.middleware.js";
import { FastifyInstance } from "fastify";
import { prisma } from "../../../lib/prisma.js";
import {
  createBookmarkSchema,
  validate,
} from "@/schemas/validation.schemas.js";

export default async function favoriteRoutes(
  fastify: FastifyInstance,
  _options: any
) {
  // Get user's bookmarks
  fastify.get(
    "/",
    {
      preHandler: authenticate,
    },
    async (request, reply) => {
      const userId = request.currentUser!.id;

      const bookmarks = await prisma.bookmark.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        include: {
          store: {
            select: {
              name: true,
              rating: true,
              address: true,
              longitude: true,
              latitude: true,
              coverImage: true,
              _count: {
                select: {
                  reviews: true,
                },
              },
              services: {
                take: 3,
                orderBy: {
                  createdAt: "asc",
                },
                select: {
                  name: true,
                  price: true,
                  priceLocale: true,
                  duration: true,
                },
              },
            },
          },
        },
      });

      return reply.send({ bookmarks });
    }
  );

  // Add bookmark
  fastify.post(
    "/",
    {
      preHandler: [authenticate, validate(createBookmarkSchema)] as any,
    },
    async (request, reply) => {
      try {
        const userId = request.currentUser!.id;
        const { storeId } = request.validatedData;

        // Check if store exists
        const store = await prisma.store.findUnique({
          where: { id: storeId, isActive: true },
        });

        if (!store) {
          return reply
            .code(404)
            .send({ error: "OperationFailed", message: ["NoStore"] });
        }

        // Create bookmark (will fail if already exists due to unique constraint)
        await prisma.bookmark.create({
          data: {
            userId,
            storeId,
          },
        });

        return reply.status(201).send();
      } catch (error) {
        if (
          error instanceof Error &&
          "code" in error &&
          error.code === "P2002"
        ) {
          return reply.status(201).send();
        }
        console.error(error);
        return reply
          .status(499)
          .send({ error: "OperationFailed", message: ["NoStore"] });
      }
    }
  );

  // Remove bookmark
  fastify.delete<{ Params: { storeId: string } }>(
    "/:storeId",
    {
      preHandler: authenticate,
    },
    async (request, reply) => {
      const { storeId } = request.params;
      const userId = request.currentUser!.id;

      try {
        await prisma.bookmark.delete({
          where: {
            userId_storeId: {
              userId,
              storeId,
            },
          },
        });
      } catch (error) {
        console.error(error);
      } finally {
        return reply.send();
      }
    }
  );
}
