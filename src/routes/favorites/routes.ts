import { authenticate, requireRole } from "@/middleware/auth.middleware.js";
import { FastifyInstance } from "fastify";
import { prisma } from "@/../lib/prisma.js";
import {
  createBookmarkSchema,
  validate,
} from "@/schemas/validation.schemas.js";
import { UserRole } from "@/../generated/prisma/enums.js";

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
              id: true,
              name: true,
              coverImage: true,
              rating: true,
              address: true,
              longitude: true,
              latitude: true,
              _count: {
                select: {
                  reviews: true,
                },
              },
              services: {
                where: {
                  isActive: true,
                  isFeatured: true,
                },
                orderBy: {
                  featureOrder: "asc",
                },
                select: {
                  name: true,
                  duration: true,
                  price: true,
                  priceLocale: true,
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
      preHandler: [
        authenticate,
        validate(createBookmarkSchema),
        requireRole(UserRole.CLIENT),
      ] as any,
    },
    async (request, reply) => {
      try {
        const userId = request.currentUser!.id;
        const { storeId } = request.validatedData;

        // Check if store exists
        const store = await prisma.store.findUnique({
          where: { id: storeId, isLive: true },
        });

        if (!store) {
          return reply
            .code(404)
            .send({ error: "OperationFailed", details: ["NoStore"] });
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
          .send({ error: "OperationFailed", details: ["NoStore"] });
      }
    }
  );

  // Remove bookmark
  fastify.delete<{ Params: { storeId: string } }>(
    "/:storeId",
    {
      preHandler: [authenticate, requireRole(UserRole.CLIENT)],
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
