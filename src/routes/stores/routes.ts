import { authenticate } from "@/middleware/auth.middleware.js";
import {
  validate,
  // createBookingSchema,
  // updateBookingStatusSchema,
  searchStoresSchema,
} from "@/schemas/validation.schemas.js";
import emailService from "@/services/email.service.js";

import { prisma } from "../../../lib/prisma.js";
import { FastifyInstance } from "fastify";
import { ServiceCategory, Store } from "../../../generated/prisma/client.js";

// interface StoresSearchQuery {}

const SortOptions = {
  TRENDING: "TRENDING",
  RATING: "RATING",
  PRICE_ASC: "PRICE_ASC",
  PRICE_DESC: "PRICE_DESC",
} as const;

type SortOptions =
  typeof SortOptions[keyof typeof SortOptions];

type SearchStoresParams = {
  longitude?: number;
  latitude?: number;
  serviceCategory?: ServiceCategory;
  storeName?: string;
  minimumRating?: number;
  maxPrice?: number;
  sort?: SortOptions;
  page?: number;
};

type StoresLandingQuery = Pick<Store, "longitude" | "latitude">;

export default async function storeRoutes(
  fastify: FastifyInstance,
  _options: any
) {
  // Search Stores
// searchStoresSchema
  // fastify.get<{ Querystring: StoresSearchQuery }>('/', async (request, reply) => {
  //   const {
  //     query,
  //     type,
  //     city,
  //     latitude,
  //     longitude,
  //     radius = 10,
  //     page = 1,
  //     limit = 20
  //   } = request.query;

  //   const skip = (page - 1) * limit;

  //   // Build where clause
  //   const where = {
  //     isActive: true,
  //     ...(type && { type }),
  //     ...(city && { city: { contains: city, mode: 'insensitive' } }),
  //     ...(query && {
  //       OR: [
  //         { name: { contains: query, mode: 'insensitive' } },
  //         { description: { contains: query, mode: 'insensitive' } },
  //       ],
  //     }),
  //   };

  //   // If location-based search
  //   if (latitude && longitude) {
  //     // This is a simplified distance calculation
  //     // For production, use PostGIS or similar
  //     const latRange = radius / 111; // 1 degree ≈ 111km
  //     const lonRange = radius / (111 * Math.cos(latitude * Math.PI / 180));

  //     where.latitude = {
  //       gte: latitude - latRange,
  //       lte: latitude + latRange,
  //     };
  //     where.longitude = {
  //       gte: longitude - lonRange,
  //       lte: longitude + lonRange,
  //     };
  //   }

  //   SELECT
  //   s.id,
  //   s.name,
  //   s.type,
  //   s.description,
  //   s.address,
  //   s.phone,
  //   s.city,
  //   s.latitude,
  //   s.longitude,
  //   s."coverImage",
  //   s.images,
  //   s.rating,
  //   COALESCE(json_agg(
  //     json_build_object(
  //       'id', srv.id,
  //       'name', srv.name,
  //       'description', srv.description,
  //       'category', srv.category,
  //       'price', srv.price,
  //       'priceLocale', srv."priceLocale",
  //       'duration', srv.duration
  //     )
  //   ) FILTER (WHERE srv.id IS NOT NULL), '[]') AS services,
  //   COALESCE(rv.review_count, 0) AS "_count.reviews",
  //   earth_distance(
  //     ll_to_earth(${latitude}, ${longitude}),
  //     ll_to_earth(s.latitude, s.longitude)
  //   ) AS distance
  // FROM "Store" s
  // LEFT JOIN "Service" srv ON srv."storeId" = s.id AND srv."isActive" = true
  // LEFT JOIN (
  //   SELECT "storeId", COUNT(*) AS review_count
  //   FROM "Review"
  //   GROUP BY "storeId"
  // ) rv ON rv."storeId" = s.id
  // WHERE
  //   s.latitude IS NOT NULL
  //   AND s.longitude IS NOT NULL
  //   AND s."isActive" = true
  // GROUP BY s.id, rv.review_count
  // ORDER BY distance ASC;
  // `,

  //   const [stores, total] = await Promise.all([
  //     prisma.store.findMany({
  //       where,
  //       skip,
  //       take: limit,
  //       include: {
  //         reviews: {
  //           select: {
  //             rating: true,
  //           },
  //         },
  //         _count: {
  //           select: {
  //             reviews: true,
  //             bookings: true,
  //           },
  //         },
  //       },
  //       orderBy: { createdAt: 'desc' },
  //     }),
  //     prisma.store.count({ where }),
  //   ]);

  //   // Calculate average rating for each store
  //   const storesWithRatings = stores.map(store => {
  //     const avgRating = store.reviews.length > 0
  //       ? store.reviews.reduce((sum, r) => sum + r.rating, 0) / store.reviews.length
  //       : 0;

  //     return {
  //       ...store,
  //       averageRating: Math.round(avgRating * 10) / 10,
  //       totalReviews: store._count.reviews,
  //       reviews: undefined, // Remove detailed reviews
  //     };
  //   });

  //   return reply.send({
  //     stores: storesWithRatings,
  //     pagination: {
  //       page,
  //       limit,
  //       total,
  //       pages: Math.ceil(total / limit),
  //     },
  //   });
  // });

  // Get Landing Page Stores 
  fastify.get<{ Querystring: StoresLandingQuery }>(
    "/landing",
    async (request, reply) => {
      let { latitude, longitude } = request.query;
      latitude = latitude ?? 33.8938; // Beirut
      longitude = longitude ?? 35.5018; // Beirut

      const [trending, rating, nearby] = await prisma.$transaction([
        prisma.store.findMany({
          select: {
            id: true,
            name: true,
            coverImage: true,
            address: true,
            rating: true,
            trendingScore: true,
          },
          take: 6,
          orderBy: { trendingScore: "desc" },
        }),
        prisma.store.findMany({
          select: {
            id: true,
            name: true,
            coverImage: true,
            address: true,
            rating: true,
          },
          take: 6,
          orderBy: { rating: "desc" },
        }),
        prisma.$queryRaw<
          {
            id: string;
            name: string;
            coverImage: string | null;
            address: string;
            rating: number;
            latitude: number;
            longitude: number;
            "_count.reviews": number;
            distance: number;
            services: {
              name: string;
              duration: number;
              price: number;
              priceLocale: number;
            }[];
          }[]
        >`
    SELECT
      s.id,
      s.name,
      s."coverImage",
      s.address,
      s.rating,
      jsonb_build_object(
        'reviews',
        COALESCE(rv.review_count, 0)
      ) AS "_count",
      earth_distance(
        ll_to_earth(${latitude}, ${longitude}),
        ll_to_earth(s.latitude, s.longitude)
      ) AS distance,
      COALESCE(
        json_agg(
          json_build_object(
            'name', srv.name,
            'duration', srv.duration,
            'price', srv.price,
            'priceLocale', srv."priceLocale"
          )
          ORDER BY srv."featureOrder" NULLS LAST
        ) FILTER (WHERE srv.id IS NOT NULL),
        '[]'
      ) AS services
    FROM "Store" s
    LEFT JOIN (
      SELECT "storeId", COUNT(*) AS review_count
      FROM "Review"
      GROUP BY "storeId"
    ) rv ON rv."storeId" = s.id
    LEFT JOIN "Service" srv ON srv."storeId" = s.id AND srv."isActive" = true AND srv."isFeatured" = true
    WHERE
      s.latitude IS NOT NULL
      AND s.longitude IS NOT NULL
      AND s."isActive" = true
    GROUP BY s.id, s.name, s."coverImage", s.address, s.rating, rv.review_count
    ORDER BY distance ASC
    LIMIT 6;
  `,
      ]);

      return reply.send({
        trending,
        rating,
        nearby,
      });
    }
  );

  // // Get Store Details
  // fastify.get("/:id", async (request, reply) => {
  //   const { id } = request.params;

  //   const store = await prisma.store.findUnique({
  //     where: { id },
  //     include: {
  //       services: {
  //         where: { isActive: true },
  //         orderBy: { category: "asc" },
  //       },
  //       workingHours: {
  //         orderBy: {
  //           dayOfWeek: "asc",
  //         },
  //       },
  //       staff: {
  //         where: { isActive: true },
  //       },
  //       reviews: {
  //         include: {
  //           user: {
  //             select: {
  //               firstName: true,
  //               lastName: true,
  //               avatar: true,
  //             },
  //           },
  //         },
  //         orderBy: { createdAt: "desc" },
  //         take: 10,
  //       },
  //       _count: {
  //         select: {
  //           reviews: true,
  //           bookings: true,
  //         },
  //       },
  //     },
  //   });

  //   if (!store) {
  //     return reply.status(404).send({ error: "Store not found" });
  //   }

  //   // Calculate average rating
  //   const ratings = store.reviews.map((r) => r.rating);
  //   const averageRating =
  //     ratings.length > 0
  //       ? ratings.reduce((sum, r) => sum + r, 0) / ratings.length
  //       : 0;

  //   return reply.send({
  //     ...store,
  //     averageRating: Math.round(averageRating * 10) / 10,
  //     totalReviews: store._count.reviews,
  //   });
  // });

  // // Create Store (Owner only)
  // fastify.post('/', {
  //   preHandler: [authenticate, validate(createStoreSchema)],
  // }, async (request, reply) => {
  //   const userId = request.currentUser.id;
  //   const data = request.validatedData;

  //   // Create store and set user as owner
  //   const store = await prisma.store.create({
  //     data: {
  //       ...data,
  //       ownerId: userId,
  //     },
  //   });

  //   // Update user role to OWNER if not already
  //   if (request.currentUser.role === 'CLIENT') {
  //     await prisma.user.update({
  //       where: { id: userId },
  //       data: { role: 'OWNER' },
  //     });
  //   }

  //   return reply.status(201).send({ store });
  // });

  // // Update Store
  // fastify.patch('/:id', {
  //   preHandler: [authenticate, validate(updateStoreSchema)],
  // }, async (request, reply) => {
  //   const { id } = request.params;
  //   const userId = request.currentUser.id;
  //   const data = request.validatedData;

  //   // Check ownership
  //   const store = await prisma.store.findUnique({ where: { id } });
  //   if (!store) {
  //     return reply.status(404).send({ error: 'Store not found' });
  //   }

  //   if (store.ownerId !== userId && request.currentUser.role !== 'ADMIN') {
  //     return reply.status(403).send({ error: 'Not authorized' });
  //   }

  //   const updatedStore = await prisma.store.update({
  //     where: { id },
  //     data,
  //   });

  //   return reply.send({ store: updatedStore });
  // });

  // // Delete Store
  // fastify.delete('/:id', {
  //   preHandler: authenticate,
  // }, async (request, reply) => {
  //   const { id } = request.params;
  //   const userId = request.currentUser.id;

  //   // Check ownership
  //   const store = await prisma.store.findUnique({ where: { id } });
  //   if (!store) {
  //     return reply.status(404).send({ error: 'Store not found' });
  //   }

  //   if (store.ownerId !== userId && request.currentUser.role !== 'ADMIN') {
  //     return reply.status(403).send({ error: 'Not authorized' });
  //   }

  //   await prisma.store.delete({ where: { id } });

  //   return reply.send({ message: 'Store deleted successfully' });
  // });

  // // Get My Stores
  // fastify.get('/owner/my-stores', {
  //   preHandler: authenticate,
  // }, async (request, reply) => {
  //   const userId = request.currentUser.id;

  //   const stores = await prisma.store.findMany({
  //     where: { ownerId: userId },
  //     include: {
  //       _count: {
  //         select: {
  //           services: true,
  //           bookings: true,
  //           reviews: true,
  //         },
  //       },
  //     },
  //     orderBy: { createdAt: 'desc' },
  //   });

  //   return reply.send({ stores });
  // });

  // // Get Store Statistics (Owner only)
  // fastify.get('/:id/stats', {
  //   preHandler: authenticate,
  // }, async (request, reply) => {
  //   const { id } = request.params;
  //   const userId = request.currentUser.id;

  //   // Check ownership
  //   const store = await prisma.store.findUnique({ where: { id } });
  //   if (!store) {
  //     return reply.status(404).send({ error: 'Store not found' });
  //   }

  //   if (store.ownerId !== userId && request.currentUser.role !== 'ADMIN') {
  //     return reply.status(403).send({ error: 'Not authorized' });
  //   }

  //   // Get statistics
  //   const [
  //     totalBookings,
  //     completedBookings,
  //     cancelledBookings,
  //     revenue,
  //     averageRating,
  //     recentBookings,
  //   ] = await Promise.all([
  //     prisma.booking.count({ where: { storeId: id } }),
  //     prisma.booking.count({ where: { storeId: id, status: 'COMPLETED' } }),
  //     prisma.booking.count({ where: { storeId: id, status: 'CANCELLED' } }),
  //     prisma.booking.aggregate({
  //       where: { storeId: id, status: 'COMPLETED' },
  //       _sum: { totalPrice: true },
  //     }),
  //     prisma.review.aggregate({
  //       where: { storeId: id },
  //       _avg: { rating: true },
  //     }),
  //     prisma.booking.findMany({
  //       where: { storeId: id },
  //       take: 10,
  //       orderBy: { createdAt: 'desc' },
  //       include: {
  //         user: {
  //           select: {
  //             firstName: true,
  //             lastName: true,
  //             email: true,
  //           },
  //         },
  //         service: {
  //           select: {
  //             name: true,
  //           },
  //         },
  //       },
  //     }),
  //   ]);

  //   return reply.send({
  //     totalBookings,
  //     completedBookings,
  //     cancelledBookings,
  //     revenue: revenue._sum.totalPrice || 0,
  //     averageRating: averageRating._avg.rating || 0,
  //     recentBookings,
  //   });
  // });
}
