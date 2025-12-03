// src/routes/store.routes.js
import { PrismaClient } from '@prisma/client";
import { authenticate, requireRole } from '../middleware/auth.middleware.js';
import { validate, createStoreSchema, updateStoreSchema, searchStoresSchema } from '../schemas/validation.schemas.js';

const prisma = new PrismaClient();

export default async function storeRoutes(fastify, options) {
  // Search/List Stores
  fastify.get('/', async (request, reply) => {
    const { 
      query, 
      type, 
      city, 
      latitude, 
      longitude, 
      radius = 10, 
      page = 1, 
      limit = 20 
    } = request.query;

    const skip = (page - 1) * limit;

    // Build where clause
    const where = {
      isActive: true,
      ...(type && { type }),
      ...(city && { city: { contains: city, mode: 'insensitive' } }),
      ...(query && {
        OR: [
          { name: { contains: query, mode: 'insensitive' } },
          { description: { contains: query, mode: 'insensitive' } },
        ],
      }),
    };

    // If location-based search
    if (latitude && longitude) {
      // This is a simplified distance calculation
      // For production, use PostGIS or similar
      const latRange = radius / 111; // 1 degree ≈ 111km
      const lonRange = radius / (111 * Math.cos(latitude * Math.PI / 180));

      where.latitude = {
        gte: latitude - latRange,
        lte: latitude + latRange,
      };
      where.longitude = {
        gte: longitude - lonRange,
        lte: longitude + lonRange,
      };
    }

    const [stores, total] = await Promise.all([
      prisma.store.findMany({
        where,
        skip,
        take: limit,
        include: {
          reviews: {
            select: {
              rating: true,
            },
          },
          _count: {
            select: {
              reviews: true,
              bookings: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.store.count({ where }),
    ]);

    // Calculate average rating for each store
    const storesWithRatings = stores.map(store => {
      const avgRating = store.reviews.length > 0
        ? store.reviews.reduce((sum, r) => sum + r.rating, 0) / store.reviews.length
        : 0;

      return {
        ...store,
        averageRating: Math.round(avgRating * 10) / 10,
        totalReviews: store._count.reviews,
        reviews: undefined, // Remove detailed reviews
      };
    });

    return reply.send({
      stores: storesWithRatings,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  });

  // Get Store Details
  fastify.get('/:id', async (request, reply) => {
    const { id } = request.params;

    const store = await prisma.store.findUnique({
      where: { id },
      include: {
        services: {
          where: { isActive: true },
          orderBy: { category: 'asc' },
        },
        workingHours: {
          orderBy: {
            dayOfWeek: 'asc',
          },
        },
        staff: {
          where: { isActive: true },
        },
        reviews: {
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
          take: 10,
        },
        _count: {
          select: {
            reviews: true,
            bookings: true,
          },
        },
      },
    });

    if (!store) {
      return reply.status(404).send({ error: 'Store not found' });
    }

    // Calculate average rating
    const ratings = store.reviews.map(r => r.rating);
    const averageRating = ratings.length > 0
      ? ratings.reduce((sum, r) => sum + r, 0) / ratings.length
      : 0;

    return reply.send({
      ...store,
      averageRating: Math.round(averageRating * 10) / 10,
      totalReviews: store._count.reviews,
    });
  });

  // Create Store (Owner only)
  fastify.post('/', {
    preHandler: [authenticate, validate(createStoreSchema)],
  }, async (request, reply) => {
    const userId = request.currentUser.id;
    const data = request.validatedData;

    // Create store and set user as owner
    const store = await prisma.store.create({
      data: {
        ...data,
        ownerId: userId,
      },
    });

    // Update user role to OWNER if not already
    if (request.currentUser.role === 'CLIENT') {
      await prisma.user.update({
        where: { id: userId },
        data: { role: 'OWNER' },
      });
    }

    return reply.status(201).send({ store });
  });

  // Update Store
  fastify.patch('/:id', {
    preHandler: [authenticate, validate(updateStoreSchema)],
  }, async (request, reply) => {
    const { id } = request.params;
    const userId = request.currentUser.id;
    const data = request.validatedData;

    // Check ownership
    const store = await prisma.store.findUnique({ where: { id } });
    if (!store) {
      return reply.status(404).send({ error: 'Store not found' });
    }

    if (store.ownerId !== userId && request.currentUser.role !== 'ADMIN') {
      return reply.status(403).send({ error: 'Not authorized' });
    }

    const updatedStore = await prisma.store.update({
      where: { id },
      data,
    });

    return reply.send({ store: updatedStore });
  });

  // Delete Store
  fastify.delete('/:id', {
    preHandler: authenticate,
  }, async (request, reply) => {
    const { id } = request.params;
    const userId = request.currentUser.id;

    // Check ownership
    const store = await prisma.store.findUnique({ where: { id } });
    if (!store) {
      return reply.status(404).send({ error: 'Store not found' });
    }

    if (store.ownerId !== userId && request.currentUser.role !== 'ADMIN') {
      return reply.status(403).send({ error: 'Not authorized' });
    }

    await prisma.store.delete({ where: { id } });

    return reply.send({ message: 'Store deleted successfully' });
  });

  // Get My Stores
  fastify.get('/owner/my-stores', {
    preHandler: authenticate,
  }, async (request, reply) => {
    const userId = request.currentUser.id;

    const stores = await prisma.store.findMany({
      where: { ownerId: userId },
      include: {
        _count: {
          select: {
            services: true,
            bookings: true,
            reviews: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return reply.send({ stores });
  });

  // Get Store Statistics (Owner only)
  fastify.get('/:id/stats', {
    preHandler: authenticate,
  }, async (request, reply) => {
    const { id } = request.params;
    const userId = request.currentUser.id;

    // Check ownership
    const store = await prisma.store.findUnique({ where: { id } });
    if (!store) {
      return reply.status(404).send({ error: 'Store not found' });
    }

    if (store.ownerId !== userId && request.currentUser.role !== 'ADMIN') {
      return reply.status(403).send({ error: 'Not authorized' });
    }

    // Get statistics
    const [
      totalBookings,
      completedBookings,
      cancelledBookings,
      revenue,
      averageRating,
      recentBookings,
    ] = await Promise.all([
      prisma.booking.count({ where: { storeId: id } }),
      prisma.booking.count({ where: { storeId: id, status: 'COMPLETED' } }),
      prisma.booking.count({ where: { storeId: id, status: 'CANCELLED' } }),
      prisma.booking.aggregate({
        where: { storeId: id, status: 'COMPLETED' },
        _sum: { totalPrice: true },
      }),
      prisma.review.aggregate({
        where: { storeId: id },
        _avg: { rating: true },
      }),
      prisma.booking.findMany({
        where: { storeId: id },
        take: 10,
        orderBy: { createdAt: 'desc' },
        include: {
          user: {
            select: {
              firstName: true,
              lastName: true,
              email: true,
            },
          },
          service: {
            select: {
              name: true,
            },
          },
        },
      }),
    ]);

    return reply.send({
      totalBookings,
      completedBookings,
      cancelledBookings,
      revenue: revenue._sum.totalPrice || 0,
      averageRating: averageRating._avg.rating || 0,
      recentBookings,
    });
  });
}