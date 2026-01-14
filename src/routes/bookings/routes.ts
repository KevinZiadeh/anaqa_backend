import { authenticate } from "@/middleware/auth.middleware.js";
import emailService from "@/services/email.service.js";

import { prisma } from "../../../lib/prisma.js";
import { FastifyInstance } from "fastify";
import { BookingStatus } from "../../../generated/prisma/enums.js";

interface BookingQuery {
  status?: BookingStatus;
  upcoming?: boolean;
}

export default async function bookingRoutes(
  fastify: FastifyInstance,
  _options: any
) {
  // Get User Bookings with type
  fastify.get<{ Querystring: BookingQuery }>(
    "/",
    {
      preHandler: authenticate,
    },
    async (request, reply) => {
      const userId = request.currentUser!.id;
      const { status, upcoming } = request.query;
      const currentDate = new Date();
      const select = {
        id: true,
        date: true,
        status: true,
        totalPrice: true,
        store: {
          select: {
            id: true,
            name: true,
            address: true,
            phone: true,
            longitude: true,
            latitude: true,
          },
        },
        service: {
          select: {
            name: true,
          },
        },
      };

      const upcomingWhere = {
        userId,
        date: { gte: currentDate },
        status: status || BookingStatus.CONFIRMED,
      };

      const upcomingBookings = await prisma.booking.findMany({
        where: upcomingWhere,
        select,
        orderBy: { date: "asc" },
      });

      if (upcoming) {
        return reply.send({
          upcoming: upcomingBookings,
          past: [],
        });
      }

      const pastWhere = status
        ? {
            userId,
            status,
            date: { lt: currentDate },
          }
        : {
            userId,
            OR: [
              { date: { lt: currentDate } },
              {
                status: {
                  in: [
                    BookingStatus.CANCELLED_SHOP,
                    BookingStatus.CANCELLED_USER,
                  ],
                },
              },
            ],
          };

      const pastBookings = await prisma.booking.findMany({
        where: pastWhere,
        select,
        orderBy: { date: "desc" },
      });

      return reply.send({
        upcoming: upcomingBookings,
        past: pastBookings,
      });
    }
  );

  // Cancel Booking
  fastify.delete<{ Params: { id: string } }>(
    "/:id",
    {
      preHandler: authenticate,
    },
    async (request, reply) => {
      const { id } = request.params;
      const userId = request.currentUser!.id;

      const booking = await prisma.booking.findUnique({
        where: { id, userId },
        include: {
          user: {
            select: {
              email: true,
              firstName: true,
            },
          },
          store: {
            select: {
              name: true,
            },
          },
          service: {
            select: {
              name: true,
            },
          },
        },
      });

      if (!booking) {
        return reply
          .status(404)
          .send({ error: "OperationFailed", details: ["NoBooking"] });
      }

      await prisma.booking.update({
        where: { id },
        data: { status: BookingStatus.CANCELLED_USER },
      });

      const date = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Beirut",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(booking.date);

      const time = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Beirut",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }).format(booking.date);

      emailService
        .sendBookingCancellation(
          booking.user.email,
          booking.user.firstName,
          date!,
          time,
          `${process.env["FRONTEND_URL"]}/store/${booking.storeId}`,
          booking.store.name,
          booking.service.name
        )
        .catch((err) => {
          fastify.log.error("Failed to send reset email:", err);
        });

      return reply.send();
    }
  );
}
