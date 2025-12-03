import {
  UserRole,
  StoreType,
  DayOfWeek,
  ServiceCategory,
  BookingStatus,
} from '../generated/prisma/client.js'
import bcrypt from 'bcrypt';

import { prisma } from '../lib/prisma.js'

async function main() {
  console.log('Starting database seed...');

  // --- 1. Create Users ---
  const password = await bcrypt.hash('password123', 10);

  const client = await prisma.user.upsert({
    where: { email: 'client@example.com' },
    update: {},
    create: {
      email: 'client@example.com',
      password,
      firstName: 'John',
      lastName: 'Doe',
      phone: '+33123456789',
      role: UserRole.CLIENT, // Use UserRole enum
      isEmailVerified: true,
    },
  });

  const owner = await prisma.user.upsert({
    where: { email: 'owner@example.com' },
    update: {},
    create: {
      email: 'owner@example.com',
      password,
      firstName: 'Marie',
      lastName: 'Martin',
      phone: '+33987654321',
      role: UserRole.OWNER, // Use UserRole enum
      isEmailVerified: true,
    },
  });

  console.log('Users created/updated');

  // --- 2. Create Stores ---
  const barbershop = await prisma.store.upsert({
    where: { id: 'store-1' },
    update: {},
    create: {
      id: 'store-1',
      name: 'Le Barbier Parisien',
      type: StoreType.BARBERSHOP, // Use StoreType enum
      description:
        'Expert barber shop in the heart of Paris. Traditional cuts and modern styles.',
      phone: '+33142345678',
      email: 'contact@barbierparisien.fr',
      address: '15 Rue de Rivoli',
      city: 'Paris',
      postalCode: '75001',
      country: 'France',
      latitude: 48.8566,
      longitude: 2.3522,
      ownerId: owner.id,
    },
  });

  const salon = await prisma.store.upsert({
    where: { id: 'store-2' },
    update: {},
    create: {
      id: 'store-2',
      name: 'Élégance Coiffure',
      type: StoreType.SALON, // Use StoreType enum
      description:
        'Modern hair salon offering cuts, coloring, and styling for all hair types.',
      phone: '+33145678901',
      email: 'hello@elegance-coiffure.fr',
      address: '42 Avenue des Champs-Élysées',
      city: 'Paris',
      postalCode: '75008',
      country: 'France',
      latitude: 48.8698,
      longitude: 2.3082,
      ownerId: owner.id,
    },
  });

  console.log('Stores created/updated');

  // --- 3. Create Working Hours ---
  const days = [
    DayOfWeek.MONDAY,
    DayOfWeek.TUESDAY,
    DayOfWeek.WEDNESDAY,
    DayOfWeek.THURSDAY,
    DayOfWeek.FRIDAY,
    DayOfWeek.SATURDAY,
    DayOfWeek.SUNDAY,
  ];

  // Working hours for barbershop
  for (const day of days) {
    await prisma.workingHours.upsert({
      where: {
        storeId_dayOfWeek: {
          storeId: barbershop.id,
          dayOfWeek: day, // Use DayOfWeek enum
        },
      },
      update: {},
      create: {
        storeId: barbershop.id,
        dayOfWeek: day, // Use DayOfWeek enum
        openTime: day === DayOfWeek.SUNDAY ? '10:00' : '09:00',
        closeTime: day === DayOfWeek.SUNDAY ? '17:00' : '19:00',
        isClosed: false,
      },
    });
  }

  // Working hours for salon (closed on Sunday)
  for (const day of days) {
    await prisma.workingHours.upsert({
      where: {
        storeId_dayOfWeek: {
          storeId: salon.id,
          dayOfWeek: day, // Use DayOfWeek enum
        },
      },
      update: {},
      create: {
        storeId: salon.id,
        dayOfWeek: day, // Use DayOfWeek enum
        openTime: '09:00',
        closeTime: '19:00',
        isClosed: day === DayOfWeek.SUNDAY, // Use DayOfWeek enum
      },
    });
  }

  console.log('Working hours created/updated');

  // --- 4. Create Services ---
  // Using upsert with hardcoded IDs makes the seed stable
  const barbershopServices = [
    {
      id: 'service-b1',
      name: 'Classic Haircut',
      description: 'Traditional haircut with scissors and clippers',
      category: ServiceCategory.HAIRCUT, // Use ServiceCategory enum
      price: 25,
      duration: 30,
    },
    {
      id: 'service-b2',
      name: 'Beard Trim',
      description: 'Professional beard shaping and trimming',
      category: ServiceCategory.BEARD, // Use ServiceCategory enum
      price: 15,
      duration: 20,
    },
    {
      id: 'service-b3',
      name: 'Hot Towel Shave',
      description: 'Traditional hot towel shave with straight razor',
      category: ServiceCategory.SHAVING, // Use ServiceCategory enum
      price: 30,
      duration: 40,
    },
    {
      id: 'service-b4',
      name: 'Haircut + Beard',
      description: 'Complete grooming service',
      category: ServiceCategory.HAIRCUT, // Use ServiceCategory enum
      price: 35,
      duration: 45,
    },
  ];

  for (const service of barbershopServices) {
    await prisma.service.upsert({
      where: { id: service.id },
      update: {},
      create: {
        ...service,
        storeId: barbershop.id,
      },
    });
  }

  const salonServices = [
    {
      id: 'service-s1',
      name: 'Women Haircut',
      description: 'Cut and blow-dry',
      category: ServiceCategory.HAIRCUT, // Use ServiceCategory enum
      price: 45,
      duration: 60,
    },
    {
      id: 'service-s2',
      name: 'Balayage',
      description: 'Natural-looking highlights',
      category: ServiceCategory.COLORING, // Use ServiceCategory enum
      price: 120,
      duration: 180,
    },
    {
      id: 'service-s3',
      name: 'Hair Coloring',
      description: 'Full color application',
      category: ServiceCategory.COLORING, // Use ServiceCategory enum
      price: 80,
      duration: 120,
    },
  ];

  for (const service of salonServices) {
    await prisma.service.upsert({
      where: { id: service.id },
      update: {},
      create: {
        ...service,
        storeId: salon.id,
      },
    });
  }

  console.log('Services created/updated');

  // --- 5. Create Staff Members ---
  // Using upsert with hardcoded IDs
  const staffPierre = await prisma.staff.upsert({
    where: { id: 'staff-p1' },
    update: {},
    create: {
      id: 'staff-p1',
      firstName: 'Pierre',
      lastName: 'Dubois',
      email: 'pierre@barbierparisien.fr',
      phone: '+33678901234',
      specialty: 'Classic cuts and beard styling',
      storeId: barbershop.id,
    },
  });

  await prisma.staff.upsert({
    where: { id: 'staff-s1' },
    update: {},
    create: {
      id: 'staff-s1',
      firstName: 'Sophie',
      lastName: 'Laurent',
      email: 'sophie@elegance-coiffure.fr',
      phone: '+33689012345',
      specialty: 'Color specialist and balayage expert',
      storeId: salon.id,
    },
  });

  console.log('Staff created/updated');

  // --- 6. Create Sample Bookings ---
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(0, 0, 0, 0); // Normalize to start of day

  // Use upsert for booking (e.g., based on a custom ID) to prevent duplicates
  await prisma.booking.upsert({
    where: { id: 'booking-1' },
    update: {},
    create: {
      id: 'booking-1',
      date: tomorrow,
      startTime: '10:00',
      endTime: '10:30',
      status: BookingStatus.CONFIRMED, // Use BookingStatus enum
      totalPrice: 25,
      userId: client.id,
      storeId: barbershop.id,
      serviceId: 'service-b1', // Use stable service ID
      staffId: staffPierre.id, // Use stable staff ID
    },
  });

  console.log('Sample booking created/updated');

  // --- 7. Create Sample Reviews ---
  // Use upsert based on the @@unique([userId, storeId]) constraint
  await prisma.review.upsert({
    where: {
      userId_storeId: {
        userId: client.id,
        storeId: barbershop.id,
      },
    },
    update: {
      rating: 5,
      content: 'Excellent service! Very professional and friendly staff.',
    },
    create: {
      rating: 5,
      content: 'Excellent service! Very professional and friendly staff.',
      userId: client.id,
      storeId: barbershop.id,
    },
  });

  await prisma.review.upsert({
    where: {
      userId_storeId: {
        userId: client.id,
        storeId: salon.id,
      },
    },
    update: {
      rating: 4,
      content: 'Great haircut, will definitely come back.',
    },
    create: {
      rating: 4,
      content: 'Great haircut, will definitely come back.',
      userId: client.id,
      storeId: salon.id,
    },
  });

  console.log('Reviews created/updated');

  // --- 8. Create Bookmark ---
  // Use upsert based on the @@unique([userId, storeId]) constraint
  await prisma.bookmark.upsert({
    where: {
      userId_storeId: {
        userId: client.id,
        storeId: barbershop.id,
      },
    },
    update: {},
    create: {
      userId: client.id,
      storeId: barbershop.id,
    },
  });

  console.log('Bookmark created/updated');

  console.log('Seed completed successfully!');
  console.log('\nTest credentials:');
  console.log('Client: client@example.com / password123');
  console.log('Owner: owner@example.com / password123');
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });