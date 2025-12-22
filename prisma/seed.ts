import {
  UserRole,
  DayOfWeek,
  ServiceCategory,
  BookingStatus,
} from '../generated/prisma/client.js'
import bcrypt from 'bcrypt';

import { prisma } from '../lib/prisma.js'

async function main() {
  console.log('Starting database seed...');

  const password = await bcrypt.hash('password123', 10);

  // --- 1. Create Users ---
  const client = await prisma.user.upsert({
    where: { email: 'anaqa.app@gmail.com' },
    update: {},
    create: {
      email: 'anaqa.app@gmail.com',
      password,
      firstName: 'Kevin',
      lastName: 'Ziadeh',
      phone: '+33123456789',
      role: UserRole.CLIENT,
      isEmailVerified: true,
    },
  });

  const owner1 = await prisma.user.upsert({
    where: { email: 'owner@example.com' },
    update: {},
    create: {
      email: 'owner@example.com',
      password,
      firstName: 'Marie',
      lastName: 'Martin',
      phone: '+33987654321',
      role: UserRole.OWNER,
      isEmailVerified: true,
    },
  });

  const owner2 = await prisma.user.upsert({
    where: { email: 'owner2@example.com' },
    update: {},
    create: {
      email: 'owner2@example.com',
      password,
      firstName: 'Jean',
      lastName: 'Dupont',
      phone: '+33987654322',
      role: UserRole.OWNER,
      isEmailVerified: true,
    },
  });

  const owner3 = await prisma.user.upsert({
    where: { email: 'owner3@example.com' },
    update: {},
    create: {
      email: 'owner3@example.com',
      password,
      firstName: 'Sophie',
      lastName: 'Bernard',
      phone: '+33987654323',
      role: UserRole.OWNER,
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
      description: 'Expert barber shop in the heart of Paris. Traditional cuts and modern styles.',
      phone: '+33142345678',
      address: '15 Rue de Rivoli, Paris',
      latitude: 48.8566,
      longitude: 2.3522,
      rating: 5,
      trendingScore: 9,
      ownerId: owner1.id,
    },
  });

  const salon = await prisma.store.upsert({
    where: { id: 'store-2' },
    update: {},
    create: {
      id: 'store-2',
      name: 'Élégance Coiffure',
      description: 'Modern hair salon offering cuts, coloring, and styling for all hair types.',
      phone: '+33145678901',
      address: '42 Avenue des Champs-Élysées, Paris',
      latitude: 48.8698,
      longitude: 2.3082,
      rating: 4,
      trendingScore: 8,
      ownerId: owner1.id,
    },
  });

  const nailSpa = await prisma.store.upsert({
    where: { id: 'store-3' },
    update: {},
    create: {
      id: 'store-3',
      name: 'Belle Manucure',
      description: 'Premium nail salon specializing in artistic nail designs and spa treatments.',
      phone: '+33145678902',
      address: '28 Rue du Faubourg Saint-Honoré, Paris',
      latitude: 48.8708,
      longitude: 2.3168,
      rating: 5,
      trendingScore: 10,
      ownerId: owner2.id,
    },
  });

  const makeupStudio = await prisma.store.upsert({
    where: { id: 'store-4' },
    update: {},
    create: {
      id: 'store-4',
      name: 'Studio Beauté',
      description: 'Professional makeup studio for all occasions - weddings, events, photo shoots.',
      phone: '+33145678903',
      address: '56 Rue de la Paix, Paris',
      latitude: 48.8692,
      longitude: 2.3310,
      rating: 5,
      trendingScore: 7,
      ownerId: owner2.id,
    },
  });

  const luxurySpa = await prisma.store.upsert({
    where: { id: 'store-5' },
    update: {},
    create: {
      id: 'store-5',
      name: 'Spa Royal',
      description: 'Luxury spa retreat offering massages, facials, and complete wellness packages.',
      phone: '+33145678904',
      address: '88 Avenue Montaigne, Paris',
      latitude: 48.8667,
      longitude: 2.3048,
      rating: 4,
      trendingScore: 9,
      ownerId: owner3.id,
    },
  });

  const unisexSalon = await prisma.store.upsert({
    where: { id: 'store-6' },
    update: {},
    create: {
      id: 'store-6',
      name: 'Style & Co',
      description: 'Trendy unisex salon offering haircuts, colors, and styling for everyone.',
      phone: '+33145678905',
      address: '12 Boulevard Saint-Germain, Paris',
      latitude: 48.8534,
      longitude: 2.3488,
      rating: 4,
      trendingScore: 6,
      ownerId: owner3.id,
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
          dayOfWeek: day,
        },
      },
      update: {},
      create: {
        storeId: barbershop.id,
        dayOfWeek: day,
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
          dayOfWeek: day,
        },
      },
      update: {},
      create: {
        storeId: salon.id,
        dayOfWeek: day,
        openTime: '09:00',
        closeTime: '19:00',
        isClosed: day === DayOfWeek.SUNDAY,
      },
    });
  }

  // Working hours for other stores
  const otherStores = [nailSpa, makeupStudio, luxurySpa, unisexSalon];
  for (const store of otherStores) {
    for (const day of days) {
      await prisma.workingHours.upsert({
        where: {
          storeId_dayOfWeek: {
            storeId: store.id,
            dayOfWeek: day,
          },
        },
        update: {},
        create: {
          storeId: store.id,
          dayOfWeek: day,
          openTime: '09:00',
          closeTime: '19:00',
          isClosed: day === DayOfWeek.SUNDAY,
        },
      });
    }
  }

  console.log('Working hours created/updated');

  // --- 4. Create Service Groups ---
  
  // BARBERSHOP GROUPS
  const barbershopHaircutsGroup = await prisma.serviceGroup.upsert({
    where: { id: 'group-b1' },
    update: {},
    create: {
      id: 'group-b1',
      name: 'Haircuts',
      order: 1,
      storeId: barbershop.id,
    },
  });

  const barbershopBeardGroup = await prisma.serviceGroup.upsert({
    where: { id: 'group-b2' },
    update: {},
    create: {
      id: 'group-b2',
      name: 'Beard Services',
      order: 2,
      storeId: barbershop.id,
    },
  });

  const barbershopUngrouped = await prisma.serviceGroup.upsert({
    where: { id: 'group-b3' },
    update: {},
    create: {
      id: 'group-b3',
      name: '_ungrouped',
      order: 999,
      storeId: barbershop.id,
    },
  });

  // SALON GROUPS
  const salonWomenGroup = await prisma.serviceGroup.upsert({
    where: { id: 'group-s1' },
    update: {},
    create: {
      id: 'group-s1',
      name: 'Women Services',
      order: 1,
      storeId: salon.id,
    },
  });

  const salonColorGroup = await prisma.serviceGroup.upsert({
    where: { id: 'group-s2' },
    update: {},
    create: {
      id: 'group-s2',
      name: 'Color Services',
      order: 2,
      storeId: salon.id,
    },
  });

  const salonUngrouped = await prisma.serviceGroup.upsert({
    where: { id: 'group-s3' },
    update: {},
    create: {
      id: 'group-s3',
      name: '_ungrouped',
      order: 999,
      storeId: salon.id,
    },
  });

  // NAIL SPA GROUPS
  const nailManicuresGroup = await prisma.serviceGroup.upsert({
    where: { id: 'group-n1' },
    update: {},
    create: {
      id: 'group-n1',
      name: 'Manicures',
      order: 1,
      storeId: nailSpa.id,
    },
  });

  const nailPedicuresGroup = await prisma.serviceGroup.upsert({
    where: { id: 'group-n2' },
    update: {},
    create: {
      id: 'group-n2',
      name: 'Pedicures',
      order: 2,
      storeId: nailSpa.id,
    },
  });

  const nailUngrouped = await prisma.serviceGroup.upsert({
    where: { id: 'group-n3' },
    update: {},
    create: {
      id: 'group-n3',
      name: '_ungrouped',
      order: 999,
      storeId: nailSpa.id,
    },
  });

  // MAKEUP STUDIO GROUP (only ungrouped)
  const makeupUngrouped = await prisma.serviceGroup.upsert({
    where: { id: 'group-m1' },
    update: {},
    create: {
      id: 'group-m1',
      name: '_ungrouped',
      order: 999,
      storeId: makeupStudio.id,
    },
  });

  // SPA GROUPS
  const spaMassagesGroup = await prisma.serviceGroup.upsert({
    where: { id: 'group-sp1' },
    update: {},
    create: {
      id: 'group-sp1',
      name: 'Massages',
      order: 1,
      storeId: luxurySpa.id,
    },
  });

  const spaFacialsGroup = await prisma.serviceGroup.upsert({
    where: { id: 'group-sp2' },
    update: {},
    create: {
      id: 'group-sp2',
      name: 'Facials',
      order: 2,
      storeId: luxurySpa.id,
    },
  });

  const spaUngrouped = await prisma.serviceGroup.upsert({
    where: { id: 'group-sp3' },
    update: {},
    create: {
      id: 'group-sp3',
      name: '_ungrouped',
      order: 999,
      storeId: luxurySpa.id,
    },
  });

  // UNISEX SALON GROUP (only ungrouped)
  const unisexUngrouped = await prisma.serviceGroup.upsert({
    where: { id: 'group-u1' },
    update: {},
    create: {
      id: 'group-u1',
      name: '_ungrouped',
      order: 999,
      storeId: unisexSalon.id,
    },
  });

  console.log('Service groups created/updated');

  // --- 5. Create Services ---
  
  // BARBERSHOP SERVICES
  const barbershopServices = [
    // Haircuts Group
    {
      id: 'service-b1',
      name: 'Classic Haircut',
      description: 'Traditional haircut with scissors and clippers',
      category: ServiceCategory.BARBER,
      price: 25,
      priceLocale: 89500,
      duration: 30,
      isFeatured: true,
      featureOrder: 1,
      order: 1,
      serviceGroupId: barbershopHaircutsGroup.id,
      storeId: barbershop.id,
    },
    {
      id: 'service-b2',
      name: 'Modern Fade',
      description: 'Contemporary fade with precise detailing',
      category: ServiceCategory.BARBER,
      price: 30,
      priceLocale: 107400,
      duration: 40,
      isFeatured: true,
      featureOrder: 2,
      order: 2,
      serviceGroupId: barbershopHaircutsGroup.id,
      storeId: barbershop.id,
    },
    {
      id: 'service-b3',
      name: 'Kids Haircut',
      description: 'Haircut for children under 12',
      category: ServiceCategory.BARBER,
      price: 18,
      priceLocale: 64440,
      duration: 25,
      order: 3,
      serviceGroupId: barbershopHaircutsGroup.id,
      storeId: barbershop.id,
    },
    // Beard Services Group
    {
      id: 'service-b4',
      name: 'Beard Trim',
      description: 'Professional beard shaping and trimming',
      category: ServiceCategory.BARBER,
      price: 15,
      priceLocale: 53700,
      duration: 20,
      order: 1,
      serviceGroupId: barbershopBeardGroup.id,
      storeId: barbershop.id,
    },
    {
      id: 'service-b5',
      name: 'Hot Towel Shave',
      description: 'Traditional hot towel shave with straight razor',
      category: ServiceCategory.BARBER,
      price: 30,
      priceLocale: 107400,
      duration: 40,
      isFeatured: true,
      featureOrder: 3,
      order: 2,
      serviceGroupId: barbershopBeardGroup.id,
      storeId: barbershop.id,
    },
    // Ungrouped services
    {
      id: 'service-b6',
      name: 'Haircut + Beard Combo',
      description: 'Complete grooming service',
      category: ServiceCategory.BARBER,
      price: 35,
      priceLocale: 125300,
      duration: 45,
      order: 1,
      serviceGroupId: barbershopUngrouped.id,
      storeId: barbershop.id,
    },
    {
      id: 'service-b7',
      name: 'Hair Design',
      description: 'Custom patterns and designs',
      category: ServiceCategory.BARBER,
      price: 40,
      priceLocale: 143200,
      duration: 50,
      order: 2,
      serviceGroupId: barbershopUngrouped.id,
      storeId: barbershop.id,
    },
  ];

  // SALON SERVICES
  const salonServices = [
    // Women Services Group
    {
      id: 'service-s1',
      name: 'Women Haircut & Blow Dry',
      description: 'Cut and professional blow-dry styling',
      category: ServiceCategory.HAIRSTYLIST,
      price: 45,
      priceLocale: 161100,
      duration: 60,
      isFeatured: true,
      featureOrder: 1,
      order: 1,
      serviceGroupId: salonWomenGroup.id,
      storeId: salon.id,
    },
    {
      id: 'service-s2',
      name: 'Women Styling',
      description: 'Professional styling for special occasions',
      category: ServiceCategory.HAIRSTYLIST,
      price: 50,
      priceLocale: 179000,
      duration: 75,
      order: 2,
      serviceGroupId: salonWomenGroup.id,
      storeId: salon.id,
    },
    // Color Services Group
    {
      id: 'service-s3',
      name: 'Balayage',
      description: 'Natural-looking highlights with hand-painted technique',
      category: ServiceCategory.HAIRSTYLIST,
      price: 120,
      priceLocale: 429600,
      duration: 180,
      isFeatured: true,
      featureOrder: 2,
      order: 1,
      serviceGroupId: salonColorGroup.id,
      storeId: salon.id,
    },
    {
      id: 'service-s4',
      name: 'Full Hair Coloring',
      description: 'Complete color transformation',
      category: ServiceCategory.HAIRSTYLIST,
      price: 80,
      priceLocale: 286400,
      duration: 120,
      order: 2,
      serviceGroupId: salonColorGroup.id,
      storeId: salon.id,
    },
    {
      id: 'service-s5',
      name: 'Root Touch Up',
      description: 'Quick root color refresh',
      category: ServiceCategory.HAIRSTYLIST,
      price: 50,
      priceLocale: 179000,
      duration: 60,
      order: 3,
      serviceGroupId: salonColorGroup.id,
      storeId: salon.id,
    },
    // Ungrouped
    {
      id: 'service-s6',
      name: 'Men Haircut',
      description: 'Professional cut for men',
      category: ServiceCategory.HAIRSTYLIST,
      price: 35,
      priceLocale: 125300,
      duration: 45,
      order: 1,
      serviceGroupId: salonUngrouped.id,
      storeId: salon.id,
    },
  ];

  // NAIL SPA SERVICES
  const nailSpaServices = [
    // Manicures Group
    {
      id: 'service-n1',
      name: 'Classic Manicure',
      description: 'Traditional nail care and polish',
      category: ServiceCategory.NAILS,
      price: 25,
      priceLocale: 89500,
      duration: 45,
      isFeatured: true,
      featureOrder: 1,
      order: 1,
      serviceGroupId: nailManicuresGroup.id,
      storeId: nailSpa.id,
    },
    {
      id: 'service-n2',
      name: 'Gel Manicure',
      description: 'Long-lasting gel polish application',
      category: ServiceCategory.NAILS,
      price: 40,
      priceLocale: 143200,
      duration: 60,
      isFeatured: true,
      featureOrder: 2,
      order: 2,
      serviceGroupId: nailManicuresGroup.id,
      storeId: nailSpa.id,
    },
    {
      id: 'service-n3',
      name: 'Nail Art',
      description: 'Custom designs and artistic details',
      category: ServiceCategory.NAILS,
      price: 55,
      priceLocale: 196900,
      duration: 75,
      order: 3,
      serviceGroupId: nailManicuresGroup.id,
      storeId: nailSpa.id,
    },
    // Pedicures Group
    {
      id: 'service-n4',
      name: 'Classic Pedicure',
      description: 'Complete foot care and polish',
      category: ServiceCategory.NAILS,
      price: 35,
      priceLocale: 125300,
      duration: 60,
      order: 1,
      serviceGroupId: nailPedicuresGroup.id,
      storeId: nailSpa.id,
    },
    {
      id: 'service-n5',
      name: 'Spa Pedicure',
      description: 'Luxurious pedicure with massage',
      category: ServiceCategory.NAILS,
      price: 50,
      priceLocale: 179000,
      duration: 75,
      isFeatured: true,
      featureOrder: 3,
      order: 2,
      serviceGroupId: nailPedicuresGroup.id,
      storeId: nailSpa.id,
    },
    {
      id: 'service-n6',
      name: 'Gel Pedicure',
      description: 'Long-lasting gel polish for toes',
      category: ServiceCategory.NAILS,
      price: 55,
      priceLocale: 196900,
      duration: 75,
      order: 3,
      serviceGroupId: nailPedicuresGroup.id,
      storeId: nailSpa.id,
    },
    // Ungrouped
    {
      id: 'service-n7',
      name: 'Nail Repair',
      description: 'Fix broken or damaged nails',
      category: ServiceCategory.NAILS,
      price: 15,
      priceLocale: 53700,
      duration: 30,
      order: 1,
      serviceGroupId: nailUngrouped.id,
      storeId: nailSpa.id,
    },
    {
      id: 'service-n8',
      name: 'Polish Change',
      description: 'Quick polish refresh',
      category: ServiceCategory.NAILS,
      price: 15,
      priceLocale: 53700,
      duration: 20,
      order: 2,
      serviceGroupId: nailUngrouped.id,
      storeId: nailSpa.id,
    },
  ];

  // MAKEUP STUDIO SERVICES (all ungrouped)
  const makeupServices = [
    {
      id: 'service-m1',
      name: 'Bridal Makeup',
      description: 'Complete bridal makeup with trial session',
      category: ServiceCategory.MAKEUP,
      price: 150,
      priceLocale: 537000,
      duration: 120,
      isFeatured: true,
      featureOrder: 1,
      order: 1,
      serviceGroupId: makeupUngrouped.id,
      storeId: makeupStudio.id,
    },
    {
      id: 'service-m2',
      name: 'Evening Makeup',
      description: 'Glamorous makeup for special events',
      category: ServiceCategory.MAKEUP,
      price: 80,
      priceLocale: 286400,
      duration: 60,
      isFeatured: true,
      featureOrder: 2,
      order: 2,
      serviceGroupId: makeupUngrouped.id,
      storeId: makeupStudio.id,
    },
    {
      id: 'service-m3',
      name: 'Natural Day Makeup',
      description: 'Fresh, natural look for daytime',
      category: ServiceCategory.MAKEUP,
      price: 50,
      priceLocale: 179000,
      duration: 45,
      order: 3,
      serviceGroupId: makeupUngrouped.id,
      storeId: makeupStudio.id,
    },
    {
      id: 'service-m4',
      name: 'Makeup Lesson',
      description: 'Learn professional makeup techniques',
      category: ServiceCategory.MAKEUP,
      price: 100,
      priceLocale: 358000,
      duration: 90,
      order: 4,
      serviceGroupId: makeupUngrouped.id,
      storeId: makeupStudio.id,
    },
  ];

  // SPA SERVICES
  const spaServices = [
    // Massages Group
    {
      id: 'service-sp1',
      name: 'Swedish Massage',
      description: 'Relaxing full-body massage',
      category: ServiceCategory.SPA,
      price: 90,
      priceLocale: 322200,
      duration: 60,
      isFeatured: true,
      featureOrder: 1,
      order: 1,
      serviceGroupId: spaMassagesGroup.id,
      storeId: luxurySpa.id,
    },
    {
      id: 'service-sp2',
      name: 'Deep Tissue Massage',
      description: 'Therapeutic massage for muscle tension',
      category: ServiceCategory.SPA,
      price: 110,
      priceLocale: 393800,
      duration: 75,
      order: 2,
      serviceGroupId: spaMassagesGroup.id,
      storeId: luxurySpa.id,
    },
    {
      id: 'service-sp3',
      name: 'Hot Stone Massage',
      description: 'Massage with heated volcanic stones',
      category: ServiceCategory.SPA,
      price: 120,
      priceLocale: 429600,
      duration: 90,
      order: 3,
      serviceGroupId: spaMassagesGroup.id,
      storeId: luxurySpa.id,
    },
    // Facials Group
    {
      id: 'service-sp4',
      name: 'Hydrating Facial',
      description: 'Deep moisture treatment for face',
      category: ServiceCategory.SPA,
      price: 85,
      priceLocale: 304300,
      duration: 60,
      order: 1,
      serviceGroupId: spaFacialsGroup.id,
      storeId: luxurySpa.id,
    },
    {
      id: 'service-sp5',
      name: 'Anti-Aging Facial',
      description: 'Advanced facial with anti-aging treatment',
      category: ServiceCategory.SPA,
      price: 130,
      priceLocale: 465400,
      duration: 75,
      isFeatured: true,
      featureOrder: 2,
      order: 2,
      serviceGroupId: spaFacialsGroup.id,
      storeId: luxurySpa.id,
    },
    // Ungrouped
    {
      id: 'service-sp6',
      name: 'Body Scrub',
      description: 'Exfoliating full-body treatment',
      category: ServiceCategory.SPA,
      price: 70,
      priceLocale: 250600,
      duration: 45,
      order: 1,
      serviceGroupId: spaUngrouped.id,
      storeId: luxurySpa.id,
    },
  ];

  // UNISEX SALON SERVICES (all ungrouped)
  const unisexServices = [
    {
      id: 'service-u1',
      name: 'Unisex Haircut',
      description: 'Professional cut for all genders',
      category: ServiceCategory.HAIRSTYLIST,
      price: 35,
      priceLocale: 125300,
      duration: 45,
      isFeatured: true,
      featureOrder: 1,
      order: 1,
      serviceGroupId: unisexUngrouped.id,
      storeId: unisexSalon.id,
    },
    {
      id: 'service-u2',
      name: 'Hair Coloring',
      description: 'Full color service',
      category: ServiceCategory.HAIRSTYLIST,
      price: 75,
      priceLocale: 268500,
      duration: 120,
      order: 2,
      serviceGroupId: unisexUngrouped.id,
      storeId: unisexSalon.id,
    },
    {
      id: 'service-u3',
      name: 'Highlights',
      description: 'Partial highlights',
      category: ServiceCategory.HAIRSTYLIST,
      price: 90,
      priceLocale: 322200,
      duration: 150,
      order: 3,
      serviceGroupId: unisexUngrouped.id,
      storeId: unisexSalon.id,
    },
    {
      id: 'service-u4',
      name: 'Keratin Treatment',
      description: 'Smoothing treatment for frizz control',
      category: ServiceCategory.HAIRSTYLIST,
      price: 200,
      priceLocale: 716000,
      duration: 180,
      order: 4,
      serviceGroupId: unisexUngrouped.id,
      storeId: unisexSalon.id,
    },
  ];

  // Insert all services
  const allServices = [
    ...barbershopServices,
    ...salonServices,
    ...nailSpaServices,
    ...makeupServices,
    ...spaServices,
    ...unisexServices,
  ];

  for (const service of allServices) {
    await prisma.service.upsert({
      where: { id: service.id },
      update: {},
      create: service,
    });
  }

  console.log('Services created/updated');

  // --- 6. Create Staff Members ---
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

  // --- 7. Create Sample Bookings ---
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(10, 0, 0, 0);

  await prisma.booking.upsert({
    where: { id: 'booking-1' },
    update: {},
    create: {
      id: 'booking-1',
      date: tomorrow,
      duration: 45,
      status: BookingStatus.CONFIRMED,
      totalPrice: 25,
      userId: client.id,
      storeId: barbershop.id,
      serviceId: 'service-b1',
    },
  });

  const nextWeek = new Date(tomorrow);
  nextWeek.setDate(nextWeek.getDate() + 7);
  nextWeek.setHours(14, 0, 0, 0);

  await prisma.booking.upsert({
    where: { id: 'booking-2' },
    update: {},
    create: {
      id: 'booking-2',
      date: nextWeek,
      duration: 60,
      status: BookingStatus.CONFIRMED,
      totalPrice: 40,
      userId: client.id,
      storeId: nailSpa.id,
      serviceId: 'service-n2',
    },
  });

  console.log('Sample bookings created/updated');

  // --- 8. Create Sample Reviews ---
  await prisma.review.upsert({
    where: {
      userId_storeId: {
        userId: client.id,
        storeId: barbershop.id,
      },
    },
    update: {},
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
    update: {},
    create: {
      rating: 4,
      content: 'Great haircut, will definitely come back.',
      userId: client.id,
      storeId: salon.id,
    },
  });

  await prisma.review.upsert({
    where: {
      userId_storeId: {
        userId: client.id,
        storeId: nailSpa.id,
      },
    },
    update: {},
    create: {
      rating: 5,
      content: 'Amazing nail art! The staff is incredibly talented.',
      userId: client.id,
      storeId: nailSpa.id,
    },
  });

  console.log('Reviews created/updated');

  // --- 9. Create Bookmarks ---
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

  await prisma.bookmark.upsert({
    where: {
      userId_storeId: {
        userId: client.id,
        storeId: nailSpa.id,
      },
    },
    update: {},
    create: {
      userId: client.id,
      storeId: nailSpa.id,
    },
  });

  console.log('Bookmarks created/updated');

  console.log('\n=================================');
  console.log('Seed completed successfully!');
  console.log('=================================');
  console.log('\nTest credentials:');
  console.log('Client: anaqa.app@gmail.com / password123');
  console.log('Owner 1: owner@example.com / password123');
  console.log('Owner 2: owner2@example.com / password123');
  console.log('Owner 3: owner3@example.com / password123');
  console.log('\nStores created: 6');
  console.log('Service Groups created: 15');
  console.log('Services created: 33');
  console.log('- Barbershop: 7 services (3 groups: Haircuts, Beard Services, _ungrouped)');
  console.log('- Salon: 6 services (3 groups: Women Services, Color Services, _ungrouped)');
  console.log('- Nail Spa: 8 services (3 groups: Manicures, Pedicures, _ungrouped)');
  console.log('- Makeup Studio: 4 services (1 group: _ungrouped)');
  console.log('- Luxury Spa: 6 services (3 groups: Massages, Facials, _ungrouped)');
  console.log('- Unisex Salon: 4 services (1 group: _ungrouped)');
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