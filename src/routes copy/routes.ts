// TODO Dont allow bookings at the same time or when overlap

import {
  authenticate,
  requireEmailVerified,
} from "@/middleware/auth.middleware.js";
import {
  validate,
  // createBookingSchema,
  // updateBookingStatusSchema,
} from "@/schemas/validation.schemas.js";
import emailService from "@/services/email.service.js";

import { prisma } from "../../../lib/prisma.js";
import { FastifyInstance } from "fastify";
import { BookingStatus } from "../../../generated/prisma/enums.js";

interface BookingQuery {
  status?: BookingStatus;
  upcoming?: boolean;
}

// // Helper function to check availability
// async function checkAvailability(storeId, date, startTime, duration, excludeBookingId = null) {
//   const [hours, minutes] = startTime.split(':').map(Number);
//   const startMinutes = hours * 60 + minutes;
//   const endMinutes = startMinutes + duration;
//   const endTime = `${Math.floor(endMinutes / 60).toString().padStart(2, '0')}:${(endMinutes % 60).toString().padStart(2, '0')}`;

//   // Get existing bookings for that date
//   const existingBookings = await prisma.booking.findMany({
//     where: {
//       storeId,
//       date: new Date(date),
//       status: { in: ['PENDING', 'CONFIRMED'] },
//       ...(excludeBookingId && { id: { not: excludeBookingId } }),
//     },
//   });

//   // Check for overlaps
//   for (const booking of existingBookings) {
//     const [bStartH, bStartM] = booking.startTime.split(':').map(Number);
//     const [bEndH, bEndM] = booking.endTime.split(':').map(Number);

//     const bStart = bStartH * 60 + bStartM;
//     const bEnd = bEndH * 60 + bEndM;

//     // Check if times overlap
//     if (
//       (startMinutes >= bStart && startMinutes < bEnd) ||
//       (endMinutes > bStart && endMinutes <= bEnd) ||
//       (startMinutes <= bStart && endMinutes >= bEnd)
//     ) {
//       return false;
//     }
//   }

//   return true;
// }

export default async function bookingRoutes(
  fastify: FastifyInstance,
  _options: any
) {
  // // Get Available Time Slots
  // fastify.get('/availability/:storeId', async (request, reply) => {
  //   const { storeId } = request.params;
  //   const { date, serviceId } = request.query;

  //   if (!date || !serviceId) {
  //     return reply.status(400).send({ error: 'Date and serviceId required' });
  //   }

  //   // Get service duration
  //   const service = await prisma.service.findUnique({
  //     where: { id: serviceId },
  //   });

  //   if (!service) {
  //     return reply.status(404).send({ error: 'Service not found' });
  //   }

  //   // Get working hours for this day
  //   const dayOfWeek = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'][new Date(date).getDay()];

  //   const workingHours = await prisma.workingHours.findUnique({
  //     where: {
  //       storeId_dayOfWeek: {
  //         storeId,
  //         dayOfWeek,
  //       },
  //     },
  //   });

  //   if (!workingHours || workingHours.isClosed) {
  //     return reply.send({ availableSlots: [] });
  //   }

  //   // Generate time slots
  //   const [openH, openM] = workingHours.openTime.split(':').map(Number);
  //   const [closeH, closeM] = workingHours.closeTime.split(':').map(Number);

  //   const openMinutes = openH * 60 + openM;
  //   const closeMinutes = closeH * 60 + closeM;

  //   const slots = [];
  //   const slotDuration = 30; // 30-minute slots

  //   for (let time = openMinutes; time + service.duration <= closeMinutes; time += slotDuration) {
  //     const hours = Math.floor(time / 60);
  //     const minutes = time % 60;
  //     const timeSlot = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;

  //     // Check if slot is available
  //     const isAvailable = await checkAvailability(storeId, date, timeSlot, service.duration);

  //     if (isAvailable) {
  //       slots.push(timeSlot);
  //     }
  //   }

  //   return reply.send({ availableSlots: slots });
  // });

  // Create Booking
  // fastify.post('/', {
  //   preHandler: [authenticate, requireEmailVerified, validate(createBookingSchema)],
  // }, async (request, reply) => {
  //   const userId = request.currentUser!.id;
  //   const { date, startTime, storeId, serviceId, staffId, notes } = request.validatedData;

  //   // Get service details
  //   const service = await prisma.service.findUnique({
  //     where: { id: serviceId },
  //     include: { store: true },
  //   });

  //   if (!service || service.storeId !== storeId) {
  //     return reply.status(404).send({ error: 'Service not found' });
  //   }

  //   if (!service.isActive) {
  //     return reply.status(400).send({ error: 'Service is not available' });
  //   }

  //   // Calculate end time
  //   const [hours, minutes] = startTime.split(':').map(Number);
  //   const endMinutes = hours * 60 + minutes + service.duration;
  //   const endTime = `${Math.floor(endMinutes / 60).toString().padStart(2, '0')}:${(endMinutes % 60).toString().padStart(2, '0')}`;

  //   // Check availability
  //   const isAvailable = await checkAvailability(storeId, date, startTime, service.duration);
  //   if (!isAvailable) {
  //     return reply.status(400).send({ error: 'Time slot not available' });
  //   }

  //   // Create booking
  //   const booking = await prisma.booking.create({
  //     data: {
  //       date: new Date(date),
  //       startTime,
  //       endTime,
  //       userId,
  //       storeId,
  //       serviceId,
  //       staffId,
  //       notes,
  //       totalPrice: service.price,
  //       status: 'CONFIRMED',
  //     },
  //     include: {
  //       service: true,
  //       store: true,
  //       user: true,
  //     },
  //   });

  //   // Send confirmation email
  //   try {
  //     await emailService.sendBookingConfirmation(
  //       booking,
  //       booking.user,
  //       booking.store,
  //       booking.service
  //     );
  //   } catch (error) {
  //     console.error('Failed to send booking confirmation:', error);
  //   }

  //   // Create notification
  //   await prisma.notification.create({
  //     data: {
  //       userId,
  //       type: 'BOOKING_CONFIRMED',
  //       title: 'Booking Confirmed',
  //       message: `Your appointment at ${booking.store.name} has been confirmed for ${new Date(date).toLocaleDateString()} at ${startTime}`,
  //     },
  //   });

  //   return reply.status(201).send({ booking });
  // });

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
  // // Get Store Bookings (Owner only)
  // fastify.get('/store/:storeId', {
  //   preHandler: authenticate,
  // }, async (request, reply) => {
  //   const { storeId } = request.params;
  //   const { date, status } = request.query;
  //   const userId = request.currentUser.id;

  //   // Check ownership
  //   const store = await prisma.store.findUnique({ where: { id: storeId } });
  //   if (!store) {
  //     return reply.status(404).send({ error: 'Store not found' });
  //   }

  //   if (store.ownerId !== userId && request.currentUser.role !== 'ADMIN') {
  //     return reply.status(403).send({ error: 'Not authorized' });
  //   }

  //   const where = {
  //     storeId,
  //     ...(date && { date: new Date(date) }),
  //     ...(status && { status }),
  //   };

  //   const bookings = await prisma.booking.findMany({
  //     where,
  //     include: {
  //       user: {
  //         select: {
  //           firstName: true,
  //           lastName: true,
  //           email: true,
  //           phone: true,
  //         },
  //       },
  //       service: {
  //         select: {
  //           name: true,
  //           duration: true,
  //           price: true,
  //         },
  //       },
  //       staff: {
  //         select: {
  //           firstName: true,
  //           lastName: true,
  //         },
  //       },
  //     },
  //     orderBy: [
  //       { date: 'asc' },
  //       { startTime: 'asc' },
  //     ],
  //   });

  //   return reply.send({ bookings });
  // });

  // // Get Booking Details
  // fastify.get('/:id', {
  //   preHandler: authenticate,
  // }, async (request, reply) => {
  //   const { id } = request.params;
  //   const userId = request.currentUser.id;

  //   const booking = await prisma.booking.findUnique({
  //     where: { id },
  //     include: {
  //       user: true,
  //       store: true,
  //       service: true,
  //       staff: true,
  //     },
  //   });

  //   if (!booking) {
  //     return reply.status(404).send({ error: 'Booking not found' });
  //   }

  //   // Check authorization
  //   const store = await prisma.store.findUnique({ where: { id: booking.storeId } });
  //   if (booking.userId !== userId && store.ownerId !== userId && request.currentUser.role !== 'ADMIN') {
  //     return reply.status(403).send({ error: 'Not authorized' });
  //   }

  //   return reply.send({ booking });
  // });

  // // Update Booking Status
  // fastify.patch('/:id/status', {
  //   preHandler: [authenticate, validate(updateBookingStatusSchema)],
  // }, async (request, reply) => {
  //   const { id } = request.params;
  //   const { status } = request.validatedData;
  //   const userId = request.currentUser.id;

  //   const booking = await prisma.booking.findUnique({
  //     where: { id },
  //     include: { store: true },
  //   });

  //   if (!booking) {
  //     return reply.status(404).send({ error: 'Booking not found' });
  //   }

  //   // Check authorization
  //   const canUpdate =
  //     booking.userId === userId ||
  //     booking.store.ownerId === userId ||
  //     request.currentUser.role === 'ADMIN';

  //   if (!canUpdate) {
  //     return reply.status(403).send({ error: 'Not authorized' });
  //   }

  //   // Clients can only cancel their own bookings
  //   if (booking.userId === userId && status !== 'CANCELLED') {
  //     return reply.status(403).send({ error: 'You can only cancel your bookings' });
  //   }

  //   const updatedBooking = await prisma.booking.update({
  //     where: { id },
  //     data: { status },
  //     include: {
  //       store: true,
  //       service: true,
  //       user: true,
  //     },
  //   });

  //   // Create notification
  //   await prisma.notification.create({
  //     data: {
  //       userId: booking.userId,
  //       type: `BOOKING_${status}`,
  //       title: `Booking ${status}`,
  //       message: `Your booking at ${booking.store.name} has been ${status.toLowerCase()}`,
  //     },
  //   });

  //   return reply.send({ booking: updatedBooking });
  // });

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
