import bcrypt from "bcrypt";
import crypto from "crypto";
import type { FastifyInstance } from "fastify";
import { UserRole, type User } from "../../../generated/prisma/client.js";
import emailService from "@/services/email.service.js";
import {
  validate,
  registerSchema,
  loginSchema,
  refreshTokenSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  changePasswordSchema,
  updateProfileSchema,
} from "@/schemas/validation.schemas.js";
import {
  authenticate,
  requireEmailVerified,
  requireRole,
} from "@/middleware/auth.middleware.js";

import { prisma } from "../../../lib/prisma.js";

interface RegisterBody {
  email: string;
  password: string;
  confirmPassword: string;
  firstName: string;
  lastName: string;
  phone?: string;
}

interface LoginBody {
  email: string;
  password: string;
}

interface RefreshToken {
  refreshToken: string;
}

interface ForgotPasswordBody {
  email: string;
}

interface ResetPasswordBody {
  token: string;
  password: string;
}

interface ChangePasswordBody {
  currentPassword: string;
  password: string;
  confirmPassword: string;
}

interface UpdateProfileBody {
  firstName?: string;
  lastName?: string;
  phone?: string;
}

// JWT Payload type
interface JWTPayload {
  userId: string;
  role: string;
  type?: string;
  iat?: number;
  exp?: number;
}

// Extend FastifyRequest to include currentUser
declare module "fastify" {
  interface FastifyRequest {
    currentUser?: User;
    validatedData?: any;
  }
}

export default async function userRoutes(
  fastify: FastifyInstance,
  _options: any
) {
  async function generateTokens(userId: string, role: string) {
    const accessToken = fastify.jwt.sign(
      { userId, role },
      { expiresIn: "30m" }
    );

    const refreshToken = fastify.jwt.sign(
      { userId, role, type: "refresh" },
      { expiresIn: "30d" }
    );

    // Store refresh token in database
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 30);

    await prisma.refreshToken.create({
      data: {
        token: refreshToken,
        userId,
        expiresAt,
      },
    });

    return { accessToken, refreshToken };
  }

  // Register
  fastify.post<{ Body: RegisterBody }>(
    "/register",
    {
      preHandler: validate(registerSchema) as any,
    },
    async (request, reply) => {
      const { email, password, firstName, lastName, phone } =
        request.validatedData;

      // Check if user exists
      const existingUser = await prisma.user.findUnique({
        where: {
          email,
          role: UserRole.CLIENT,
        },
      });
      if (existingUser) {
        return reply
          .status(409)
          .send({ error: "OperationFailed", details: ["EmailAlreadyExists"] });
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(password, 10);

      // Generate email verification token
      const emailVerifyToken = crypto.randomBytes(32).toString("hex");

      // Create user
      const user = await prisma.user.create({
        data: {
          email,
          password: hashedPassword,
          firstName,
          lastName,
          emailVerifyToken,
          phone,
          role: UserRole.CLIENT,
        },
      });

      emailService
        .sendVerificationEmail(email, firstName, emailVerifyToken)
        .catch((err) => {
          fastify.log.error("Failed to send welcome email:", err);
        });

      const { accessToken, refreshToken } = await generateTokens(
        user.id,
        user.role
      );

      return reply.status(201).send({
        user: {
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          phone: user.phone,
          address: user.address,
          isEmailVerified: user.isEmailVerified,
        },
        accessToken,
        refreshToken,
      });
    }
  );

  // Login
  fastify.post<{ Body: LoginBody }>(
    "/login",
    {
      preHandler: validate(loginSchema) as any,
    },
    async (request, reply) => {
      const { email, password } = request.validatedData;

      // Find user
      const user = await prisma.user.findUnique({
        where: {
          email,
          role: UserRole.CLIENT,
        },
      });
      const isValid = await bcrypt.compare(password, user?.password || "");

      if (!user || !isValid) {
        return reply
          .status(401)
          .send({ error: "OperationFailed", details: ["InvalidCredentials"] });
      }

      // Generate JWT - user can login even without email verification
      const { accessToken, refreshToken } = await generateTokens(
        user.id,
        user.role
      );

      return reply.status(200).send({
        user: {
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          phone: user.phone,
          address: user.address,
          isEmailVerified: user.isEmailVerified,
        },
        accessToken,
        refreshToken,
      });
    }
  );

  // Refresh Token
  fastify.post<{ Body: RefreshToken }>(
    "/refreshToken",
    {
      preHandler: validate(refreshTokenSchema) as any,
    },
    async (request, reply) => {
      const { refreshToken } = request.validatedData;

      try {
        const decoded = fastify.jwt.verify(refreshToken) as JWTPayload;

        if (decoded["type"] !== "refresh") {
          return reply.status(403).send({
            error: "OperationFailed",
            details: ["AuthenticationRequired"],
          });
        }

        // Verify token exists in database
        const storedToken = await prisma.refreshToken.findUnique({
          where: { token: refreshToken },
        });

        if (!storedToken) {
          return reply.status(403).send({
            error: "OperationFailed",
            details: ["AuthenticationRequired"],
          });
        }

        // Check if token has expired
        if (storedToken.expiresAt < new Date()) {
          await prisma.refreshToken.delete({
            where: { token: refreshToken },
          });
          return reply.status(403).send({
            error: "OperationFailed",
            details: ["AuthenticationRequired"],
          });
        }

        // Remove used refresh token from database
        await prisma.refreshToken.delete({
          where: { token: refreshToken },
        });

        const { accessToken: newAccessToken, refreshToken: newRefreshToken } =
          await generateTokens(decoded.userId, decoded.role);

        return reply
          .status(200)
          .send({ accessToken: newAccessToken, refreshToken: newRefreshToken });
      } catch (error) {
        reply.status(401).send({
          error: "OperationFailed",
          details: ["InvalidOrExpiredRefreshToken"],
        });
      }
    }
  );

  // Logout
  fastify.post(
    "/logout",
    {
      preHandler: authenticate,
    },
    async (request, reply) => {
      const userId = request.currentUser!.id;

      // Remove all refresh tokens for this user from database
      await prisma.refreshToken.deleteMany({
        where: { userId },
      });

      return reply.status(200).send({ message: "LogoutSuccessful" });
    }
  );

  // Verify Email
  fastify.get<{ Params: { token: string } }>(
    "/verify-email/:token",
    async (request, reply) => {
      const { token } = request.params;

      const user = await prisma.user.findUnique({
        where: { emailVerifyToken: token },
      });

      if (!user) {
        return reply.status(400).send({
          error: "OperationFailed",
          details: ["InvalidOrExpiredVerificationToken"],
        });
      }

      // Update user
      await prisma.user.update({
        where: { id: user.id },
        data: {
          isEmailVerified: true,
          emailVerifyToken: null,
        },
      });

      return reply.status(200).send();
    }
  );

  // Resend Verification Email
  fastify.get(
    "/resend-verification",
    {
      preHandler: authenticate as any,
    },
    async (request, reply) => {
      const user = request.currentUser!;

      if (user.isEmailVerified) {
        return reply
          .status(400)
          .send({ error: "OperationFailed", details: ["EmailVerified"] });
      }

      // Generate new token
      const emailVerifyToken = crypto.randomBytes(32).toString("hex");

      await prisma.user.update({
        where: { id: user.id },
        data: { emailVerifyToken },
      });

      emailService
        .sendVerificationEmail(user.email, user.firstName, emailVerifyToken)
        .catch((err) => {
          fastify.log.error("Failed to send welcome email:", err);
        });

      return reply.status(202).send();
    }
  );

  // Forgot Password
  fastify.post<{ Body: ForgotPasswordBody }>(
    "/forgot-password",
    {
      preHandler: validate(forgotPasswordSchema) as any,
    },
    async (request, reply) => {
      const { email } = request.validatedData;

      const user = await prisma.user.findUnique({ where: { email } });

      // Don't reveal if email exists
      if (!user) {
        return reply.send();
      }

      // Generate reset token
      const resetPasswordToken = crypto.randomBytes(32).toString("hex");
      const resetPasswordExpires = new Date(Date.now() + 3600000); // 1 hour

      await prisma.user.update({
        where: { id: user.id },
        data: {
          resetPasswordToken,
          resetPasswordExpires,
        },
      });

      // Send reset email
      emailService
        .sendPasswordResetEmail(email, resetPasswordToken)
        .catch((err) => {
          fastify.log.error("Failed to send reset email:", err);
        });

      return reply.send();
    }
  );

  // Reset Password
  fastify.post<{ Body: ResetPasswordBody }>(
    "/reset-password",
    {
      preHandler: validate(resetPasswordSchema) as any,
    },
    async (request, reply) => {
      const { token, newPassword } = request.validatedData;

      const user = await prisma.user.findUnique({
        where: { resetPasswordToken: token },
      });

      if (
        !user ||
        !user.resetPasswordExpires ||
        user.resetPasswordExpires < new Date()
      ) {
        return reply.status(400).send({
          error: "OperationFailed",
          details: ["InvalidOrExpiredResetToken"],
        });
      }

      // Hash new password
      const hashedPassword = await bcrypt.hash(newPassword, 10);

      // Update user
      await prisma.user.update({
        where: { id: user.id },
        data: {
          password: hashedPassword,
          resetPasswordToken: null,
          resetPasswordExpires: null,
        },
      });

      return reply.send();
    }
  );

  // Change Password
  fastify.post<{ Body: ChangePasswordBody }>(
    "/change-password",
    {
      preHandler: [
        authenticate,
        requireEmailVerified,
        validate(changePasswordSchema),
      ] as any,
    },
    async (request, reply) => {
      const { currentPassword, newPassword } = request.validatedData;
      const user = request.currentUser!;

      // Verify current password
      const isValid = await bcrypt.compare(currentPassword, user.password);
      if (!isValid) {
        return reply.status(401).send({
          error: "OperationFailed",
          details: ["InvalidCurrentPassword"],
        });
      }

      // Hash new password
      const hashedPassword = await bcrypt.hash(newPassword, 10);

      await prisma.user.update({
        where: { id: user.id },
        data: { password: hashedPassword },
      });

      return reply.send();
    }
  );

  // // Get Current User
  fastify.get(
    "/me",
    {
      preHandler: authenticate as any,
    },
    async (request, reply) => {
      const user = request.currentUser!;

      return reply.send({
        user: {
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          phone: user.phone,
          address: user.address,
          isEmailVerified: user.isEmailVerified,
        },
      });
    }
  );

  // Update User Profile
  fastify.put<{ Body: UpdateProfileBody }>(
    "/profile",
    {
      preHandler: [
        authenticate,
        validate(updateProfileSchema),
        requireEmailVerified,
        requireRole(UserRole.CLIENT),
      ] as any,
    },
    async (request, reply) => {
      const { firstName, lastName, phone } = request.validatedData;
      const userId = request.currentUser!.id;

      const updatedUser = await prisma.user.update({
        where: { id: userId },
        data: {
          ...(firstName && { firstName }),
          ...(lastName && { lastName }),
          ...(phone !== undefined && { phone }),
        },
        select: {
          email: true,
          firstName: true,
          lastName: true,
          phone: true,
          role: true,
          isEmailVerified: true,
        },
      });

      return reply.send({ user: updatedUser });
    }
  );
}
