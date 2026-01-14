import {
  authenticate,
  optionalAuthenticate,
  requireRole,
} from "@/middleware/auth.middleware.js";
import {
  validate,
  addReviewSchema,
  editReviewSchema,
} from "@/schemas/validation.schemas.js";
import { prisma } from "@/../lib/prisma.js";
import { FastifyInstance } from "fastify";
import z from "zod";
import { BookingStatus, UserRole } from "@/../generated/prisma/enums.js";

export default async function reviewRoutes(
  fastify: FastifyInstance,
  _options: any
) {
  // Get reviews for a store
  fastify.get<{
    Params: { storeId: string };
    Querystring: { page?: number };
  }>(
    "/store/:storeId",
    { preHandler: optionalAuthenticate },
    async (request, reply) => {
      const { storeId } = request.params;
      const { page = 1 } = request.query;

      const limit = 5;
      const safePage = Math.max(page ?? 1, 1);
      const offset = (safePage - 1) * limit;

      const userId = request.currentUser?.id;

      const myReview = userId
        ? await prisma.review.findFirst({
            where: {
              storeId: storeId,
              userId: userId,
            },
          })
        : null;

      const reviews = await prisma.review.findMany({
        where: { storeId },
        include: {
          user: {
            select: {
              firstName: true,
              lastName: true,
            },
          },
        },
        orderBy: { createdAt: "desc" },
        skip: offset,
      });

      const totalCount = reviews && reviews.length;
      const hasMore = offset + limit < totalCount;

      return reply.send({
        reviews,
        myReview,
        pagination: {
          page: safePage,
          hasMore,
        },
      });
    }
  );

  // Add a review
  fastify.post<{ Body: z.infer<typeof addReviewSchema> }>(
    "/",
    {
      preHandler: [
        authenticate,
        validate(addReviewSchema) as any,
        requireRole(UserRole.CLIENT),
      ],
    },
    async (request, reply) => {
      const { storeId, rating, content } = request.body;
      const userId = request.currentUser!.id;

      // Check if user already reviewed this store
      const existingReview = await prisma.review.findUnique({
        where: {
          userId_storeId: {
            userId,
            storeId,
          },
        },
      });
      if (existingReview) {
        return reply.status(400).send({
          error: "OperationFailed",
          details: ["AlreadyReviewed"],
        });
      }

      // Check if store exists
      const store = await prisma.store.findUnique({
        where: { id: storeId },
      });
      if (!store) {
        return reply
          .status(404)
          .send({ error: "OperationFailed", details: ["NoStore"] });
      }

      // Check if user already took an booking at this store and completed it
      const pastBookings = await prisma.booking.findMany({
        where: {
          storeId,
          userId,
          status: BookingStatus.COMPLETED,
        },
      });
      if (pastBookings.length === 0) {
        return reply.status(400).send({
          error: "OperationFailed",
          details: ["NoCompletedBooking"],
        });
      }

      const review = await prisma.review.create({
        data: {
          userId,
          storeId,
          rating,
          content,
        },
        include: {
          user: {
            select: {
              firstName: true,
              lastName: true,
            },
          },
        },
      });

      // Update store rating
      const { _avg } = await prisma.review.aggregate({
        where: { storeId },
        _avg: { rating: true },
      });

      await prisma.store.update({
        where: { id: storeId },
        data: { rating: _avg.rating ?? 0 },
      });

      return reply.status(201).send(review);
    }
  );

  // Edit a review
  fastify.patch<{
    Params: { reviewId: string };
    Body: z.infer<typeof editReviewSchema>;
  }>(
    "/:reviewId",
    {
      preHandler: [
        authenticate,
        validate(editReviewSchema) as any,
        requireRole(UserRole.CLIENT),
      ],
    },
    async (request, reply) => {
      const { reviewId } = request.params;
      const { rating, content } = request.body;
      const userId = request.currentUser!.id;

      const existingReview = await prisma.review.findUnique({
        where: { id: reviewId },
      });

      if (!existingReview) {
        return reply.status(404).send({
          error: "OperationFailed",
          details: ["ReviewNotFound"],
        });
      }

      if (existingReview.userId !== userId) {
        return reply.status(403).send({
          error: "OperationFailed",
          details: ["NotReviewOwner"],
        });
      }

      const review = await prisma.review.update({
        where: { id: reviewId },
        data: {
          ...(rating !== undefined && { rating }),
          ...(content !== undefined && { content }),
        },
        include: {
          user: {
            select: {
              firstName: true,
              lastName: true,
            },
          },
        },
      });

      // Update store rating
      const { _avg } = await prisma.review.aggregate({
        where: { storeId: existingReview.storeId },
        _avg: { rating: true },
      });

      await prisma.store.update({
        where: { id: existingReview.storeId },
        data: { rating: _avg.rating ?? 0 },
      });

      return reply.send(review);
    }
  );

  // Delete a review
  fastify.delete<{ Params: { reviewId: string } }>(
    "/:reviewId",
    { preHandler: [authenticate, requireRole(UserRole.CLIENT)] },
    async (request, reply) => {
      const { reviewId } = request.params;
      const userId = request.currentUser!.id;

      const existingReview = await prisma.review.findUnique({
        where: { id: reviewId },
      });

      if (!existingReview) {
        return reply.status(404).send({
          error: "OperationFailed",
          details: ["ReviewNotFound"],
        });
      }

      if (existingReview.userId !== userId) {
        return reply.status(403).send({
          error: "OperationFailed",
          details: ["NotReviewOwner"],
        });
      }

      await prisma.review.delete({
        where: { id: reviewId },
      });

      // Update store rating
      const { _avg } = await prisma.review.aggregate({
        where: { storeId: existingReview.storeId },
        _avg: { rating: true },
      });

      await prisma.store.update({
        where: { id: existingReview.storeId },
        data: { rating: _avg.rating ?? 0 },
      });

      return reply.status(204).send();
    }
  );
}
