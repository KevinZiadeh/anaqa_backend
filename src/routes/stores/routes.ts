import { optionalAuthenticate } from "@/middleware/auth.middleware.js";
import { validate, searchStoresSchema } from "@/schemas/validation.schemas.js";

import { prisma } from "../../../lib/prisma.js";
import { FastifyInstance } from "fastify";
import { Prisma, Store } from "../../../generated/prisma/client.js";
import z from "zod";

export const SortOptions = {
  TRENDING: "TRENDING",
  RATING: "RATING",
  CLOSEST: "CLOSEST",
  PRICE_ASC: "PRICE_ASC",
  PRICE_DESC: "PRICE_DESC",
} as const;

type SortOptions = (typeof SortOptions)[keyof typeof SortOptions];

type StoresLandingQuery = Pick<Store, "longitude" | "latitude">;

export default async function storeRoutes(
  fastify: FastifyInstance,
  _options: any
) {
  // Search Stores
  fastify.get<{ Querystring: z.infer<typeof searchStoresSchema> }>(
    "/",
    { preHandler: validate(searchStoresSchema) as any },
    async (request, reply) => {
      const {
        longitude,
        latitude,
        serviceCategory,
        storeOrService,
        minimumRating,
        maxPrice,
        sort,
        radius,
        page,
      } = request.query;

      const limit = 10;
      const safePage = Math.max(page ?? 1, 1);
      const offset = (safePage - 1) * limit;

      // Use provided coordinates or default to Beirut
      const userLat = latitude ?? 33.8938;
      const userLon = longitude ?? 35.5018;

      const conditions: Prisma.Sql[] = [
        Prisma.sql`"isLive" = true`,
        Prisma.sql`latitude IS NOT NULL`,
        Prisma.sql`longitude IS NOT NULL`,
      ];

      // storeOrService filter
      if (storeOrService) {
        const searchTerm = `%${storeOrService.toLowerCase()}%`;
        conditions.push(
          Prisma.sql`(
          LOWER(name) LIKE ${searchTerm}
          OR EXISTS (
            SELECT 1 FROM "Service" srv_search 
            WHERE srv_search."storeId" = "Store"."id" 
            AND srv_search."isActive" = true 
            AND LOWER(srv_search.name) LIKE ${searchTerm}
          )
        )`
        );
      }

      // Minimum rating
      if (minimumRating !== undefined) {
        conditions.push(Prisma.sql`rating >= ${minimumRating}`);
      }

      // Service Category
      if (serviceCategory) {
        conditions.push(Prisma.sql`EXISTS (
        SELECT 1 FROM "Service" srv_cat 
        WHERE srv_cat."storeId" = "Store"."id" 
        AND srv_cat."isActive" = true 
        AND srv_cat.category = ${serviceCategory}
      )`);
      }

      // Max Price
      if (maxPrice !== undefined) {
        conditions.push(Prisma.sql`(
        SELECT MAX(srv_price.price)
        FROM "Service" srv_price 
        WHERE srv_price."storeId" = "Store"."id" 
        AND srv_price."isActive" = true
      ) <= ${maxPrice}`);
      }

      // Radius
      if (radius !== undefined) {
        conditions.push(Prisma.sql`earth_distance(
          ll_to_earth(${userLat}, ${userLon}),
          ll_to_earth(latitude, longitude)
        ) <= ${radius}`);
      }

      const whereClause =
        conditions.length > 0
          ? Prisma.sql`WHERE ${Prisma.join(conditions, " AND ")}`
          : Prisma.empty;

      // Determine sort column and order based on sort option
      let orderByClause: Prisma.Sql;
      switch (sort) {
        case SortOptions.TRENDING:
          orderByClause = Prisma.sql`sd."trendingScore" DESC`;
          break;
        case SortOptions.RATING:
          orderByClause = Prisma.sql`sd.rating DESC`;
          break;
        case SortOptions.CLOSEST:
          orderByClause = Prisma.sql`sd.distance ASC`;
          break;
        case SortOptions.PRICE_ASC:
          orderByClause = Prisma.sql`min_price ASC NULLS LAST`;
          break;
        case SortOptions.PRICE_DESC:
          orderByClause = Prisma.sql`min_price DESC NULLS LAST`;
          break;
        default:
          orderByClause = Prisma.sql`sd."trendingScore" DESC`;
      }

      // Main query with CTE to calculate distance once and filter early
      const stores = await prisma.$queryRaw<
        {
          id: string;
          name: string;
          coverImage: string | null;
          address: string;
          rating: number;
          _count: {
            reviews: number;
          };
          distance: number;
          services: {
            name: string;
            duration: number;
            price: number;
            priceLocale: number;
          }[];
          min_price: number | null;
          total_count: number;
        }[]
      >`
      WITH store_distances AS (
        SELECT
          id,
          name,
          "coverImage",
          address,
          rating,
          "trendingScore",
          earth_distance(
            ll_to_earth(${userLat}, ${userLon}),
            ll_to_earth(latitude, longitude)
          ) AS distance
        FROM "Store"
        ${whereClause}
      ),
      min_prices AS (
        SELECT 
          "storeId",
          MIN(price) AS min_price
        FROM "Service"
        WHERE "isActive" = true
        GROUP BY "storeId"
      )
      SELECT
        sd.id,
        sd.name,
        sd."coverImage",
        sd.address,
        sd.rating,
        jsonb_build_object(
          'reviews',
          COALESCE(rv.review_count, 0)
        ) AS "_count",
        sd.distance,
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
        ) AS services,
        mp.min_price,
        COUNT(*) OVER() AS total_count
      FROM store_distances sd
      LEFT JOIN (
        SELECT "storeId", COUNT(*) AS review_count
        FROM "Review"
        GROUP BY "storeId"
      ) rv ON rv."storeId" = sd.id
      LEFT JOIN "Service" srv ON srv."storeId" = sd.id 
        AND srv."isActive" = true 
        AND srv."isFeatured" = true
      LEFT JOIN min_prices mp ON mp."storeId" = sd.id
      GROUP BY 
        sd.id, 
        sd.name, 
        sd."coverImage", 
        sd.address, 
        sd.rating, 
        sd."trendingScore",
        sd.distance,
        rv.review_count, 
        mp.min_price
      ORDER BY ${orderByClause}
      LIMIT ${limit} OFFSET ${offset};
    `;

      const totalCount =
        stores && stores.length > 0 ? stores[0]!.total_count : 0;
      const hasMore = offset + limit < totalCount;

      const cleanedStores = stores.map(
        ({ min_price, total_count, ...store }) => store
      );

      return reply.send({
        data: cleanedStores,
        pagination: {
          page: safePage,
          hasMore,
        },
      });
    }
  );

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
          where: {
            isLive: true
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
          where: {
            isLive: true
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
            _count: {
              reviews: number;
            };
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
      AND s."isLive" = true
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

  // Get Store Details
  fastify.get<{
    Params: { id: string };
    Querystring: { latitude?: number; longitude?: number };
  }>(
    "/:id",
    {
      preHandler: optionalAuthenticate,
    },
    async (request, reply) => {
      const { id } = request.params;
      const userId = request.currentUser?.id;

      // Get coordinates from query or default to Beirut
      const userLat = request.query.latitude ?? 33.8938;
      const userLon = request.query.longitude ?? 35.5018;

      const store = await prisma.store.findUnique({
        where: { id, isLive: true },
        include: {
          services: {
            where: { isActive: true },
            orderBy: { order: "asc" },
          },
          serviceGroups: {
            orderBy: { order: "asc" },
          },
          workingHours: {
            orderBy: {
              dayOfWeek: "asc",
            },
            include: {
              breaks: {
                orderBy: {
                  startTime: "asc",
                },
              },
            },
          },
          bookmarks: userId
            ? {
                where: {
                  userId: userId,
                },
                select: {
                  id: true,
                },
              }
            : false,
          _count: {
            select: {
              reviews: true,
            },
          },
        },
      });

      if (!store) {
        return reply
          .status(404)
          .send({ error: "OperationFailed", details: ["NoStore"] });
      }

      // Calculate distance if store has coordinates
      let distance: number | null = null;
      if (store.latitude !== null && store.longitude !== null) {
        const result = await prisma.$queryRaw<{ distance: number }[]>`
          SELECT earth_distance(
            ll_to_earth(${userLat}, ${userLon}),
            ll_to_earth(${store.latitude}, ${store.longitude})
          ) AS distance
        `;
        const meters = result[0]?.distance ?? null;

        distance = meters !== null ? Number((meters / 1000).toFixed(1)) : null;
      }

      const isBookmarked = userId ? store.bookmarks.length > 0 : false;

      return reply.send({
        ...store,
        distance,
        isBookmarked,
        bookmarks: undefined, // Remove the bookmarks array from the response
        isPaid: undefined, // Remove the isPaid from the response
        isLive: undefined, // Remove the isLive from the response
        ownerId: undefined, // Remove the ownerId from the response
        trendingScore: undefined, // Remove the trendingScore from the response
      });
    }
  );
}
