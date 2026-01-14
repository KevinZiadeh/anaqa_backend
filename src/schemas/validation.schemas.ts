import { z, ZodObject } from "zod";

import {
  ServiceCategory,
  BookingStatus,
  DayOfWeek,
} from "../../generated/prisma/client.js";
import { SortOptions } from "@/routes/stores/routes.js";

// Helper regex for HH:MM time format
const timeRegex = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/;

// Helper function to validate UUID strings
const zodUuid = z.uuid("Invalid ID format");

const PasswordSchema = z
  .string()
  .min(8, "PasswordShort")
  .max(128, "PasswordLong")
  .refine((val) => /[a-z]/.test(val), "PasswordNotComplex")
  .refine((val) => /[A-Z]/.test(val), "PasswordNotComplex")
  .refine((val) => /[0-9]/.test(val), "PasswordNotComplex");

// #region: User Schemas

export const registerSchema = z
  .object({
    email: z.email("InvalidEmail"),
    password: PasswordSchema,
    phone: z.string().optional(),
    confirmPassword: z.string(),
    firstName: z.string().min(1, "FirstnameRequired"),
    lastName: z.string().min(1, "LastnameRequired"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "PasswordMatch",
  });

export const loginSchema = z.object({
  email: z.email("InvalidEmail"),
  password: z.string().min(1, "PasswordRequired"),
});

export const refreshTokenSchema = z.object({
  token: z.string().min(1, "TokenRequired"),
});

export const forgotPasswordSchema = z.object({
  email: z.email("InvalidEmail"),
});

export const resetPasswordSchema = z
  .object({
    token: z.string().min(1, "TokenRequired"),
    newPassword: PasswordSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "PasswordMatch",
  });

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "PasswordRequired"),
    newPassword: PasswordSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "PasswordMatch",
  });

export const updateProfileSchema = z.object({
  email: z.email("InvalidEmail").optional(),
  phone: z.string().optional(),
  firstName: z.string().min(1, "FirstnameRequired").optional(),
  lastName: z.string().min(1, "LastnameRequired").optional(),
});

// #endregion

// #region: Bookmark Schemas

export const createBookmarkSchema = z.object({
  storeId: z.string().min(1, "StoreIdRequired"),
});

// #endregion

// --- Store Schemas ---

// // Use z.enum to link directly to the Prisma enum
// export const createStoreSchema = z.object({
//   name: z.string().min(1, "Name is required"),
//   description: z.string().optional(),
//   phone: z.string().min(1, "Phone is required"),
//   email: z.email("Invalid email format"),
//   address: z.string().min(1, "Address is required"),
//   city: z.string().min(1, "City is required"),
//   postalCode: z.string().min(1, "Postal code is required"),
//   country: z.string().default("France"),
//   latitude: z.number().optional(),
//   longitude: z.number().optional(),
// });

// // Use the base schema and .partial() for updates
// export const updateStoreSchema = createStoreSchema.partial();

// // --- Service Schemas ---

// const serviceCategoryEnum = z.enum(ServiceCategory);

// export const createServiceSchema = z.object({
//   name: z.string().min(1, "Name is required"),
//   description: z.string().optional(),
//   category: serviceCategoryEnum,
//   price: z.number().positive("Price must be positive"),
//   duration: z.number().int().positive("Duration must be a positive integer"), // in minutes
//   storeId: zodUuid.describe("Store ID is required to link the service"),
// });

// // For update, omit the storeId to prevent accidental re-assignment
// export const updateServiceSchema = createServiceSchema
//   .partial()
//   .omit({ storeId: true });

// // --- Booking Schemas ---

// const bookingStatusEnum = z.enum(BookingStatus);

// export const createBookingSchema = z.object({
//   // Use z.string().datetime() or a date-refinement like you had,
//   // ensuring the string format matches your backend's expectation (e.g., ISO 8601).
//   // I'll keep your original simple date refinement for continuity.
//   date: z
//     .string()
//     .refine(
//       (date) => !isNaN(Date.parse(date)),
//       "Invalid date format (must be parseable)"
//     ),
//   startTime: z.string().regex(timeRegex, "Invalid time format (HH:MM)"),
//   storeId: zodUuid,
//   serviceId: zodUuid,
//   staffId: zodUuid.optional(), // Staff can be optional based on your Prisma schema's `staffId String?`
//   notes: z.string().optional(),
// });

// export const updateBookingStatusSchema = z.object({
//   status: bookingStatusEnum,
// });

// // --- Staff Schemas ---

// export const createStaffSchema = z.object({
//   firstName: z.string().min(1, "First name is required"),
//   lastName: z.string().min(1, "Last name is required"),
//   email: z.email("Invalid email format").optional(), // Based on your Prisma schema: `email String?`
//   phone: z.string().optional(),
//   specialty: z.string().optional(),
//   storeId: zodUuid,
// });

// export const updateStaffSchema = createStaffSchema
//   .partial()
//   .omit({ storeId: true });

// --- Working Hours Schemas ---

const dayOfWeekEnum = z.enum(DayOfWeek);

export const workingHoursSchema = z.object({
  dayOfWeek: dayOfWeekEnum,
  openTime: z.string().regex(timeRegex, "Invalid time format (HH:MM)"),
  closeTime: z.string().regex(timeRegex, "Invalid time format (HH:MM)"),
  isClosed: z.boolean().default(false),
  // storeId should usually be passed in params or context,
  // but if it's part of the body, you'd add: storeId: zodUuid,
});

// #region: Review Schemas

export const addReviewSchema = z.object({
  rating: z.number().int().min(1).max(5, "Rating must be between 1 and 5"),
  content: z.string(),
  storeId: z.string().min(1, "StoreIdRequired"),
});

export const editReviewSchema = z.object({
  rating: z.number().int().min(1).max(5).optional(),
  content: z.string(),
});

// #endregion

// #region: Search Schemas

export const searchStoresSchema = z.object({
  longitude: z
    .string()
    .transform((val) => parseFloat(val))
    .pipe(z.number().min(-180).max(180))
    .optional(),
  latitude: z
    .string()
    .transform((val) => parseFloat(val))
    .pipe(z.number().min(-90).max(90))
    .optional(),
  serviceCategory: z.enum(ServiceCategory).optional(),
  storeOrService: z.string().min(1).max(100).optional(),
  minimumRating: z
    .string()
    .transform((val) => parseFloat(val))
    .pipe(z.number().min(0).max(5))
    .optional(),
  maxPrice: z
    .string()
    .transform((val) => parseFloat(val))
    .pipe(z.number().min(0))
    .optional(),
  radius: z
    .string()
    .transform((val) => parseFloat(val))
    .pipe(z.number().min(0))
    .optional(),
  sort: z.enum(SortOptions).default(SortOptions.TRENDING),
  page: z
    .string()
    .transform((val) => parseInt(val, 10))
    .pipe(z.number().int().min(1))
    .default(1),
});

// #endregion

// #region: Validation Middleware

// Define a type for your request object to include validatedData
type RequestWithValidation = {
  body?: Record<string, any>;
  query?: Record<string, any>;
  params?: Record<string, any>;
  validatedData?: any; // The result of the schema parse
};

// Define a type for your Reply object (adjust based on your framework)
type Reply = {
  status: (statusCode: number) => {
    send: (body: any) => any;
  };
};

// Middleware type definition
type ValidationMiddleware = (
  request: RequestWithValidation,
  reply: Reply
) => Promise<void | Reply>;

/**
 * Validation middleware factory using Zod.
 * @param schema The Zod schema to validate against.
 * @returns An async middleware function.
 */
export function validate(schema: ZodObject): ValidationMiddleware {
  return async (request, reply) => {
    try {
      // Prioritize body, then query, then params
      const data = request.body || request.query || request.params || {};

      // Use parseAsync for validation and casting
      const validated = await schema.parseAsync(data);

      // Attach the validated data (which is correctly typed/cast) to the request object
      request.validatedData = validated;
    } catch (error) {
      if (error instanceof z.ZodError) {
        // Handle Zod validation errors
        return reply.status(400).send({
          error: "ValidationFailed",
          details: error.issues.map((e) => e.message),
        });
      }

      console.error("Unexpected validation error:", error);
      throw error;
    }
  };
}
// #endregion
