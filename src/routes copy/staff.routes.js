// src/routes/staff.routes.js
import { PrismaClient } from '@prisma/client";
import { authenticate } from '../middleware/auth.middleware.js';
import { validate, createStaffSchema, updateStaffSchema } from '../schemas/validation.schemas.js';

const prisma = new PrismaClient();

export default async function staffRoutes(fastify, options) {
  // Get Store Staff
  fastify.get('/store/:storeId', async (request, reply) => {
    const { storeId } = request.params;
    const { isActive } = request.query;

    const where = {
      storeId,
      ...(isActive !== undefined && { isActive: isActive === 'true' }),
    };

    const staff = await prisma.staff.findMany({
      where,
      orderBy: { firstName: 'asc' },
    });

    return reply.send({ staff });
  });

  // Get Staff Details
  fastify.get('/:id', async (request, reply) => {
    const { id } = request.params;

    const staff = await prisma.staff.findUnique({
      where: { id },
      include: {
        store: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    if (!staff) {
      return reply.status(404).send({ error: 'Staff not found' });
    }

    return reply.send({ staff });
  });

  // Create Staff (Store Owner only)
  fastify.post('/', {
    preHandler: [authenticate, validate(createStaffSchema)],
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

    const staff = await prisma.staff.create({
      data,
    });

    return reply.status(201).send({ staff });
  });

  // Update Staff
  fastify.patch('/:id', {
    preHandler: [authenticate, validate(updateStaffSchema)],
  }, async (request, reply) => {
    const { id } = request.params;
    const userId = request.currentUser.id;
    const data = request.validatedData;

    const staff = await prisma.staff.findUnique({
      where: { id },
      include: { store: true },
    });

    if (!staff) {
      return reply.status(404).send({ error: 'Staff not found' });
    }

    if (staff.store.ownerId !== userId && request.currentUser.role !== 'ADMIN') {
      return reply.status(403).send({ error: 'Not authorized' });
    }

    const updatedStaff = await prisma.staff.update({
      where: { id },
      data,
    });

    return reply.send({ staff: updatedStaff });
  });

  // Delete Staff
  fastify.delete('/:id', {
    preHandler: authenticate,
  }, async (request, reply) => {
    const { id } = request.params;
    const userId = request.currentUser.id;

    const staff = await prisma.staff.findUnique({
      where: { id },
      include: { store: true },
    });

    if (!staff) {
      return reply.status(404).send({ error: 'Staff not found' });
    }

    if (staff.store.ownerId !== userId && request.currentUser.role !== 'ADMIN') {
      return reply.status(403).send({ error: 'Not authorized' });
    }

    await prisma.staff.delete({ where: { id } });

    return reply.send({ message: 'Staff deleted successfully' });
  });
}

// src/routes/workinghours.routes.js
export async function workingHoursRoutes(fastify, options) {
  const { authenticate } = await import('../middleware/auth.middleware.js');
  const { validate, workingHoursSchema } = await import('../schemas/validation.schemas.js');

  // Get Store Working Hours
  fastify.get('/store/:storeId', async (request, reply) => {
    const { storeId } = request.params;

    const workingHours = await prisma.workingHours.findMany({
      where: { storeId },
      orderBy: { dayOfWeek: 'asc' },
    });

    return reply.send({ workingHours });
  });

  // Set/Update Working Hours
  fastify.post('/store/:storeId', {
    preHandler: [authenticate, validate(workingHoursSchema)],
  }, async (request, reply) => {
    const { storeId } = request.params;
    const userId = request.currentUser.id;
    const data = request.validatedData;

    // Check store ownership
    const store = await prisma.store.findUnique({
      where: { id: storeId },
    });

    if (!store) {
      return reply.status(404).send({ error: 'Store not found' });
    }

    if (store.ownerId !== userId && request.currentUser.role !== 'ADMIN') {
      return reply.status(403).send({ error: 'Not authorized' });
    }

    // Upsert working hours
    const workingHours = await prisma.workingHours.upsert({
      where: {
        storeId_dayOfWeek: {
          storeId,
          dayOfWeek: data.dayOfWeek,
        },
      },
      update: data,
      create: {
        ...data,
        storeId,
      },
    });

    return reply.send({ workingHours });
  });

  // Set Multiple Working Hours at once
  fastify.post('/store/:storeId/bulk', {
    preHandler: authenticate,
  }, async (request, reply) => {
    const { storeId } = request.params;
    const userId = request.currentUser.id;
    const { hours } = request.body; // Array of working hours

    if (!Array.isArray(hours)) {
      return reply.status(400).send({ error: 'hours must be an array' });
    }

    // Check store ownership
    const store = await prisma.store.findUnique({
      where: { id: storeId },
    });

    if (!store) {
      return reply.status(404).send({ error: 'Store not found' });
    }

    if (store.ownerId !== userId && request.currentUser.role !== 'ADMIN') {
      return reply.status(403).send({ error: 'Not authorized' });
    }

    // Create/update all working hours
    const promises = hours.map(hour =>
      prisma.workingHours.upsert({
        where: {
          storeId_dayOfWeek: {
            storeId,
            dayOfWeek: hour.dayOfWeek,
          },
        },
        update: {
          openTime: hour.openTime,
          closeTime: hour.closeTime,
          isClosed: hour.isClosed || false,
        },
        create: {
          storeId,
          dayOfWeek: hour.dayOfWeek,
          openTime: hour.openTime,
          closeTime: hour.closeTime,
          isClosed: hour.isClosed || false,
        },
      })
    );

    const workingHours = await Promise.all(promises);

    return reply.send({ workingHours });
  });

  // Delete Working Hours
  fastify.delete('/:id', {
    preHandler: authenticate,
  }, async (request, reply) => {
    const { id } = request.params;
    const userId = request.currentUser.id;

    const workingHours = await prisma.workingHours.findUnique({
      where: { id },
      include: { store: true },
    });

    if (!workingHours) {
      return reply.status(404).send({ error: 'Working hours not found' });
    }

    if (workingHours.store.ownerId !== userId && request.currentUser.role !== 'ADMIN') {
      return reply.status(403).send({ error: 'Not authorized' });
    }

    await prisma.workingHours.delete({ where: { id } });

    return reply.send({ message: 'Working hours deleted successfully' });
  });
}