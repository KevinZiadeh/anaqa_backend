import type { FastifyInstance } from 'fastify';
import { authenticate } from '../middleware/auth.middleware.js';

import { prisma } from '../../lib/prisma.js'

interface NotificationQuerystring {
  unreadOnly?: string;
}

interface NotificationParams {
  id: string;
}

export async function notificationRoutes(fastify: FastifyInstance, _options: any) {
  // Get User Notifications
  fastify.get<{ Querystring: NotificationQuerystring }>('/', {
    preHandler: authenticate as any,
  }, async (request, reply) => {
    const userId = request.currentUser!.id;
    const { unreadOnly } = request.query;

    const where = {
      userId,
      ...(unreadOnly === 'true' && { isRead: false }),
    };

    const notifications = await prisma.notification.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    const unreadCount = await prisma.notification.count({
      where: { userId, isRead: false },
    });

    return reply.send({
      notifications,
      unreadCount,
    });
  });

  // Mark Notification as Read
  fastify.patch<{ Params: NotificationParams }>('/:id/read', {
    preHandler: authenticate as any,
  }, async (request, reply) => {
    const { id } = request.params;
    const userId = request.currentUser!.id;

    const notification = await prisma.notification.findUnique({
      where: { id },
    });

    if (!notification) {
      return reply.status(404).send({ error: 'Notification not found' });
    }

    if (notification.userId !== userId) {
      return reply.status(403).send({ error: 'Not authorized' });
    }

    const updated = await prisma.notification.update({
      where: { id },
      data: { isRead: true },
    });

    return reply.send({ notification: updated });
  });

  // Mark All as Read
  fastify.post('/mark-all-read', {
    preHandler: authenticate as any,
  }, async (request, reply) => {
    const userId = request.currentUser!.id;

    await prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true },
    });

    return reply.send({ message: 'All notifications marked as read' });
  });

}