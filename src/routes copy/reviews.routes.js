// src/routes/review.routes.js

// TODO Only allow review if booking has been completed


import { PrismaClient } from '@prisma/client";
import { authenticate, requireEmailVerified } from '../middleware/auth.middleware.js';
import { validate, createReviewSchema, updateReviewSchema } from '../schemas/validation.schemas.ts';

const prisma = new PrismaClient();

export async function reviewRoutes(fastify, options) {
  // Get Store Reviews
  fastify.get('/store/:storeId', async (request, reply) => {
    const { storeId } = request.params;
    const { page = 1, limit = 10, rating } = request.query;

    const skip = (page - 1) * limit;
    
    const where = {
      storeId,
      ...(rating && { rating: parseInt(rating) }),
    };

    const [reviews, total] = await Promise.all([
      prisma.review.findMany({
        where,
        skip,
        take: limit,
        include: {
          user: {
            select: {
              firstName: true,
              lastName: true,
              avatar: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.review.count({ where }),
    ]);

    return reply.send({
      reviews,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  });

  // Create Review
  fastify.post('/', {
    preHandler: [authenticate, requireEmailVerified, validate(createReviewSchema)],
  }, async (request, reply) => {
    const userId = request.currentUser.id;
    const { rating, content, storeId } = request.validatedData;

    // Check if user has completed booking at this store
    const completedBooking = await prisma.booking.findFirst({
      where: {
        userId,
        storeId,
        status: 'COMPLETED',
      },
    });

    if (!completedBooking) {
      return reply.status(400).send({ 
        error: 'You must complete a booking before reviewing this store',
      });
    }

    // Check if review already exists
    const existingReview = await prisma.review.findUnique({
      where: {
        userId_storeId: { userId, storeId },
      },
    });

    if (existingReview) {
      return reply.status(400).send({ error: 'You have already reviewed this store' });
    }

    const review = await prisma.review.create({
      data: {
        rating,
        content,
        userId,
        storeId,
      },
      include: {
        user: {
          select: {
            firstName: true,
            lastName: true,
            avatar: true,
          },
        },
      },
    });

    return reply.status(201).send({ review });
  });

  // Update Review
  fastify.patch('/:id', {
    preHandler: [authenticate, validate(updateReviewSchema)],
  }, async (request, reply) => {
    const { id } = request.params;
    const userId = request.currentUser.id;
    const data = request.validatedData;

    const review = await prisma.review.findUnique({ where: { id } });

    if (!review) {
      return reply.status(404).send({ error: 'Review not found' });
    }

    if (review.userId !== userId) {
      return reply.status(403).send({ error: 'Not authorized' });
    }

    const updatedReview = await prisma.review.update({
      where: { id },
      data,
      include: {
        user: {
          select: {
            firstName: true,
            lastName: true,
            avatar: true,
          },
        },
      },
    });

    return reply.send({ review: updatedReview });
  });

  // Delete Review
  fastify.delete('/:id', {
    preHandler: authenticate,
  }, async (request, reply) => {
    const { id } = request.params;
    const userId = request.currentUser.id;

    const review = await prisma.review.findUnique({ where: { id } });

    if (!review) {
      return reply.status(404).send({ error: 'Review not found' });
    }

    if (review.userId !== userId && request.currentUser.role !== 'ADMIN') {
      return reply.status(403).send({ error: 'Not authorized' });
    }

    await prisma.review.delete({ where: { id } });

    return reply.send({ message: 'Review deleted successfully' });
  });
}

// src/routes/bookmark.routes.js
export async function bookmarkRoutes(fastify, options) {
  // Get User Bookmarks
  fastify.get('/', {
    preHandler: authenticate,
  }, async (request, reply) => {
    const userId = request.currentUser.id;

    const bookmarks = await prisma.bookmark.findMany({
      where: { userId },
      include: {
        store: {
          include: {
            reviews: {
              select: { rating: true },
            },
            _count: {
              select: { reviews: true },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    // Add average ratings
    const bookmarksWithRatings = bookmarks.map(bookmark => {
      const avgRating = bookmark.store.reviews.length > 0
        ? bookmark.store.reviews.reduce((sum, r) => sum + r.rating, 0) / bookmark.store.reviews.length
        : 0;

      return {
        ...bookmark,
        store: {
          ...bookmark.store,
          averageRating: Math.round(avgRating * 10) / 10,
          reviews: undefined,
        },
      };
    });

    return reply.send({ bookmarks: bookmarksWithRatings });
  });

  // Add Bookmark
  fastify.post('/:storeId', {
    preHandler: authenticate,
  }, async (request, reply) => {
    const { storeId } = request.params;
    const userId = request.currentUser.id;

    // Check if store exists
    const store = await prisma.store.findUnique({ where: { id: storeId } });
    if (!store) {
      return reply.status(404).send({ error: 'Store not found' });
    }

    // Check if bookmark already exists
    const existing = await prisma.bookmark.findUnique({
      where: {
        userId_storeId: { userId, storeId },
      },
    });

    if (existing) {
      return reply.status(400).send({ error: 'Store already bookmarked' });
    }

    const bookmark = await prisma.bookmark.create({
      data: { userId, storeId },
      include: { store: true },
    });

    return reply.status(201).send({ bookmark });
  });

  // Remove Bookmark
  fastify.delete('/:storeId', {
    preHandler: authenticate,
  }, async (request, reply) => {
    const { storeId } = request.params;
    const userId = request.currentUser.id;

    const bookmark = await prisma.bookmark.findUnique({
      where: {
        userId_storeId: { userId, storeId },
      },
    });

    if (!bookmark) {
      return reply.status(404).send({ error: 'Bookmark not found' });
    }

    await prisma.bookmark.delete({
      where: { id: bookmark.id },
    });

    return reply.send({ message: 'Bookmark removed successfully' });
  });

  // Check if Store is Bookmarked
  fastify.get('/check/:storeId', {
    preHandler: authenticate,
  }, async (request, reply) => {
    const { storeId } = request.params;
    const userId = request.currentUser.id;

    const bookmark = await prisma.bookmark.findUnique({
      where: {
        userId_storeId: { userId, storeId },
      },
    });

    return reply.send({ isBookmarked: !!bookmark });
  });
}