// TODO Push notifications

import cron from 'node-cron';
import { BookingStatus, NotificationType } from '../../generated/prisma/client.js';
import emailService from './email.service.js';

import { prisma } from '../../lib/prisma.js'

class NotificationService {
  startBookingReminders() {
    // Run every hour
    cron.schedule('0 * * * *', async () => {
      console.log('Running booking reminder check...');
      await this.sendUpcomingBookingReminders();
    });
  }

  async sendUpcomingBookingReminders() {
    try {
      // Get bookings that are 24 hours away
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(0, 0, 0, 0);

      const dayAfterTomorrow = new Date(tomorrow);
      dayAfterTomorrow.setDate(dayAfterTomorrow.getDate() + 1);

      const upcomingBookings = await prisma.booking.findMany({
        where: {
          date: {
            gte: tomorrow,
            lt: dayAfterTomorrow,
          },
          status: BookingStatus.CONFIRMED,
        },
        include: {
          user: true,
          store: true,
          service: true,
        },
      });

      console.log(`Found ${upcomingBookings.length} bookings for tomorrow`);

      for (const booking of upcomingBookings) {
        // Check if reminder was already sent
        const existingNotification = await prisma.notification.findFirst({
          where: {
            userId: booking.userId,
            type: NotificationType.BOOKING_REMINDER,
            message: { contains: booking.id },
          },
        });

        if (!existingNotification) {
          // Send email reminder
          try {
            await emailService.sendBookingReminder(
              booking,
              booking.user,
              booking.store,
              booking.service
            );

            // Create notification
            await prisma.notification.create({
              data: {
                userId: booking.userId,
                type: NotificationType.BOOKING_REMINDER,
                title: 'Upcoming Appointment',
                message: `Reminder: Your appointment at ${booking.store.name} is tomorrow at ${booking.startTime}. Booking ID: ${booking.id}`,
              },
            });

            console.log(`Sent reminder for booking ${booking.id}`);
          } catch (error) {
            console.error(`Failed to send reminder for booking ${booking.id}:`, error);
          }
        }
      }
    } catch (error) {
      console.error('Error in booking reminder job:', error);
    }
  }

  // Clean old notifications (run daily)
  startNotificationCleanup() {
    cron.schedule('0 2 * * *', async () => {
      console.log('Cleaning old notifications...');
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const result = await prisma.notification.deleteMany({
        where: {
          createdAt: { lt: thirtyDaysAgo },
          isRead: true,
        },
      });

      console.log(`Deleted ${result.count} old notifications`);
    });
  }

  // Mark expired bookings
  startBookingStatusUpdate() {
    cron.schedule('0 0 * * *', async () => {
      console.log('Updating expired bookings...');
      
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      yesterday.setHours(23, 59, 59, 999);

      const result = await prisma.booking.updateMany({
        where: {
          date: { lt: yesterday },
          status: { in: [BookingStatus.PENDING, BookingStatus.CONFIRMED] },
        },
        data: { status: BookingStatus.NO_SHOW },
      });

      console.log(`Marked ${result.count} bookings as NO_SHOW`);
    });
  }

  startAll() {
    this.startBookingReminders();
    this.startNotificationCleanup();
    this.startBookingStatusUpdate();
    console.log('All cron jobs started');
  }
}

export default new NotificationService();
