import { z } from 'zod';

const createBookmarkSchema = z.object({
  storeId: z.string().uuid(),
});

export default async function bookmarkRoutes(fastify) {
  // Get user's bookmarks
  fastify.get('/', { onRequest: [fastify.authenticate] }, async (request, reply) => {
    const bookmarks = await fastify.prisma.bookmark.findMany({
      where: { userId: request.user.userId },
      include: {
        store: {
          include: {
            _count: {
              select: { reviews: true },
            },
            reviews: {
              select: { rating: true },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const bookmarksWithRating = bookmarks.map((bookmark) => {
      const avgRating = bookmark.store.reviews.length > 0
        ? bookmark.store.reviews.reduce((sum, r) => sum + r.rating, 0) / bookmark.store.reviews.length
        : 0;
      
      return {
        ...bookmark,
        store: {
          ...bookmark.store,
          averageRating: Math.round(avgRating * 10) / 10,
          reviewCount: bookmark.store._count.reviews,
        },
      };
    });

    return reply.send({ bookmarks: bookmarksWithRating });
  });

  // Check if store is bookmarked
  fastify.get('/check/:storeId', { onRequest: [fastify.authenticate] }, async (request, reply) => {
    const { storeId } = request.params;

    const bookmark = await fastify.prisma.bookmark.findUnique({
      where: {
        userId_storeId: {
          userId: request.user.userId,
          storeId,
        },
      },
    });

    return reply.send({ isBookmarked: !!bookmark });
  });

  // Add bookmark
  fastify.post('/', { onRequest: [fastify.authenticate] }, async (request, reply) => {
    try {
      const data = createBookmarkSchema.parse(request.body);

      // Check if store exists
      const store = await fastify.prisma.store.findUnique({
        where: { id: data.storeId },
      });

      if (!store) {
        return reply.code(404).send({ error: 'Store not found' });
      }

      // Create bookmark (will fail if already exists due to unique constraint)
      const bookmark = await fastify.prisma.bookmark.create({
        data: {
          userId: request.user.userId,
          storeId: data.storeId,
        },
        include: {
          store: true,
        },
      });

      return reply.code(201).send({ bookmark });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return reply.code(400).send({ error: 'Invalid input', details: error.errors });
      }
      if (error.code === 'P2002') {
        return reply.code(409).send({ error: 'Store already bookmarked' });
      }
      throw error;
    }
  });

  // Remove bookmark
  fastify.delete('/:storeId', { onRequest: [fastify.authenticate] }, async (request, reply) => {
    const { storeId } = request.params;

    try {
      await fastify.prisma.bookmark.delete({
        where: {
          userId_storeId: {
            userId: request.user.userId,
            storeId,
          },
        },
      });

      return reply.send({ message: 'Bookmark removed successfully' });
    } catch (error) {
      if (error.code === 'P2025') {
        return reply.code(404).send({ error: 'Bookmark not found' });
      }
      throw error;
    }
  });
}
