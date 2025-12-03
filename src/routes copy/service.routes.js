// src/routes/service.routes.js
import { PrismaClient } from '@prisma/client";
import { authenticate } from '../middleware/auth.middleware.js';
import { validate, createServiceSchema, updateServiceSchema } from '../schemas/validation.schemas.js';

const prisma = new PrismaClient();

export default async function serviceRoutes(fastify, options) {
  // Get Services by Store
  fastify.get('/store/:storeId', async (request, reply) => {
    const { storeId } = request.params;
    const { category, isActive } = request.query;

    const where = {
      storeId,
      ...(category && { category }),
      ...(isActive !== undefined && { isActive: isActive === 'true' }),
    };

    const services = await prisma.service.findMany({
      where,
      orderBy: [
        { category: 'asc' },
        { price: 'asc' },
      ],
    });

    return reply.send({ services });
  });

  // Get Service Details
  fastify.get('/:id', async (request, reply) => {
    const { id } = request.params;

    const service = await prisma.service.findUnique({
      where: { id },
      include: {
        store: {
          select: {
            id: true,
            name: true,
            type: true,
          },
        },
      },
    });

    if (!service) {
      return reply.status(404).send({ error: 'Service not found' });
    }

    return reply.send({ service });
  });

  // Create Service (Store Owner only)
  fastify.post('/', {
    preHandler: [authenticate, validate(createServiceSchema)],
  }, async (request, reply) => {
    const userId = request.currentUser.id;
    const data = request.validatedData;

    // Check store ownership
    const store = await prisma.store.findUnique({
      where: { id: data.storeId },
    });

    if (!store) {
      return reply.status(404).send({ error: 'Store not found' });
    }

    if (store.ownerId !== userId && request.currentUser.role !== 'ADMIN') {
      return reply.status(403).send({ error: 'Not authorized' });
    }

    const service = await prisma.service.create({
      data,
    });

    return reply.status(201).send({ service });
  });

  // Update Service
  fastify.patch('/:id', {
    preHandler: [authenticate, validate(updateServiceSchema)],
  }, async (request, reply) => {
    const { id } = request.params;
    const userId = request.currentUser.id;
    const data = request.validatedData;

    // Get service and check ownership
    const service = await prisma.service.findUnique({
      where: { id },
      include: { store: true },
    });

    if (!service) {
      return reply.status(404).send({ error: 'Service not found' });
    }

    if (service.store.ownerId !== userId && request.currentUser.role !== 'ADMIN') {
      return reply.status(403).send({ error: 'Not authorized' });
    }

    const updatedService = await prisma.service.update({
      where: { id },
      data,
    });

    return reply.send({ service: updatedService });
  });

  // Delete Service
  fastify.delete('/:id', {
    preHandler: authenticate,
  }, async (request, reply) => {
    const { id } = request.params;
    const userId = request.currentUser.id;

    // Get service and check ownership
    const service = await prisma.service.findUnique({
      where: { id },
      include: { store: true },
    });

    if (!service) {
      return reply.status(404).send({ error: 'Service not found' });
    }

    if (service.store.ownerId !== userId && request.currentUser.role !== 'ADMIN') {
      return reply.status(403).send({ error: 'Not authorized' });
    }

    // Check if service has active bookings
    const activeBookings = await prisma.booking.count({
      where: {
        serviceId: id,
        status: { in: ['PENDING', 'CONFIRMED'] },
        date: { gte: new Date() },
      },
    });

    if (activeBookings > 0) {
      return reply.status(400).send({ 
        error: 'Cannot delete service with active bookings',
        activeBookings,
      });
    }

    await prisma.service.delete({ where: { id } });

    return reply.send({ message: 'Service deleted successfully' });
  });

  // Toggle Service Availability
  fastify.patch('/:id/toggle', {
    preHandler: authenticate,
  }, async (request, reply) => {
    const { id } = request.params;
    const userId = request.currentUser.id;

    const service = await prisma.service.findUnique({
      where: { id },
      include: { store: true },
    });

    if (!service) {
      return reply.status(404).send({ error: 'Service not found' });
    }

    if (service.store.ownerId !== userId && request.currentUser.role !== 'ADMIN') {
      return reply.status(403).send({ error: 'Not authorized' });
    }

    const updatedService = await prisma.service.update({
      where: { id },
      data: { isActive: !service.isActive },
    });

    return reply.send({ service: updatedService });
  });
}