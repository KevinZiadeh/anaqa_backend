# BookingSalon API - Appointment Booking System

A complete backend API for booking appointments with barbers, salons, spas, and beauty centers, similar to Planity. Built with Fastify, Prisma ORM, PostgreSQL, and Node.js.

## 🚀 Features

### Core Functionality
- **User Authentication** - JWT-based auth with email verification, password reset
- **Store Management** - Create and manage barbershops, salons, spas
- **Service Catalog** - Multiple service categories with pricing and duration
- **Appointment Booking** - Real-time availability checking and booking management
- **Staff Management** - Assign staff members to stores
- **Reviews & Ratings** - Customer feedback system
- **Bookmarks/Favorites** - Save favorite stores
- **Working Hours** - Flexible scheduling per day of week
- **Notifications** - In-app notifications and email alerts

### Advanced Features
- **Email Notifications** - Welcome emails, booking confirmations, reminders
- **Automated Reminders** - Cron jobs for appointment reminders (24h before)
- **Search & Filtering** - Search stores by location, type, services
- **Location-based Search** - Find nearby stores using coordinates
- **Availability Management** - Real-time slot availability checking
- **Role-based Access** - CLIENT, OWNER, ADMIN roles
- **Rate Limiting** - API rate limiting for security
- **Comprehensive Validation** - Zod schemas for all inputs

## 📋 Prerequisites

- Node.js 18+ 
- PostgreSQL 14+
- npm or yarn

## 🛠️ Installation

### 1. Clone and Install Dependencies

```bash
# Clone repository
git clone <your-repo-url>
cd booking-app-api

# Install dependencies
npm install
```

### 2. Database Setup

**Create PostgreSQL Database:**

```bash
# Connect to PostgreSQL
psql -U postgres

# Create database
CREATE DATABASE booking_db;

# Exit psql
\q
```

### 3. Environment Configuration

Create `.env` file in the root directory:

```bash
cp .env.example .env
```

Edit `.env` and configure:

```env
# Database
DATABASE_URL="postgresql://postgres:your-password@localhost:5432/booking_db?schema=public"

# Server
PORT=3000
NODE_ENV=development

# JWT
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRES_IN=7d

# Email (Gmail example)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_SECURE=false
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-app-specific-password
EMAIL_FROM=noreply@yourbookingapp.com

# Frontend URL
FRONTEND_URL=http://localhost:3001
```

**⚠️ Important: Gmail Configuration**

If using Gmail, you need an **App Password**:
1. Go to Google Account Settings
2. Security → 2-Step Verification (enable it)
3. Security → App Passwords
4. Generate password for "Mail"
5. Use this password in `EMAIL_PASSWORD`

### 4. Database Migration

```bash
# Generate Prisma Client
npx prisma generate

# Run migrations
npx prisma migrate dev --name init

# Seed database with sample data
npm run db:seed
```

### 5. Start the Server

```bash
# Development mode (with auto-reload)
npm run dev

# Production mode
npm start
```

Server will run on `http://localhost:3000`

## 📁 Project Structure

```
booking-app-api/
├── prisma/
│   ├── schema.prisma          # Database schema
│   └── seed.js                # Sample data seeder
├── src/
│   ├── middleware/
│   │   └── auth.middleware.js # Authentication & authorization
│   ├── routes/
│   │   ├── auth.routes.js     # Auth endpoints
│   │   ├── store.routes.js    # Store management
│   │   ├── service.routes.js  # Service CRUD
│   │   ├── booking.routes.js  # Booking management
│   │   ├── review.routes.js   # Reviews & bookmarks
│   │   ├── staff.routes.js    # Staff management
│   │   └── workinghours.routes.js
│   ├── schemas/
│   │   └── validation.schemas.js # Zod validation
│   ├── services/
│   │   ├── email.service.js   # Email sending
│   │   └── notification.service.js # Notifications & cron
│   └── server.js              # Main server file
├── .env                       # Environment variables
├── package.json
└── README.md
```

## 🔐 Authentication Flow

### 1. User Registration

```bash
POST /api/auth/register
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123",
  "firstName": "John",
  "lastName": "Doe",
  "phone": "+33123456789"
}

# Response includes JWT token
# User receives welcome email with verification link
```

### 2. Email Verification

```bash
GET /api/auth/verify-email/:token

# User clicks link in email
# Account is verified
```

### 3. Login

```bash
POST /api/auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123"
}

# Returns JWT token
```

### 4. Authenticated Requests

Add JWT token to all protected requests:

```bash
Authorization: Bearer <your-jwt-token>
```

### 5. Password Reset

```bash
# Request reset
POST /api/auth/forgot-password
{
  "email": "user@example.com"
}

# User receives email with reset link
# Reset password
POST /api/auth/reset-password
{
  "token": "reset-token-from-email",
  "password": "newpassword123"
}
```

## 📚 API Endpoints

### Authentication (`/api/auth`)

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/register` | Register new user | No |
| POST | `/login` | Login user | No |
| GET | `/verify-email/:token` | Verify email | No |
| POST | `/forgot-password` | Request password reset | No |
| POST | `/reset-password` | Reset password | No |
| GET | `/me` | Get current user | Yes |
| PATCH | `/profile` | Update profile | Yes |
| POST | `/change-password` | Change password | Yes |

### Stores (`/api/stores`)

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/` | Search/list stores | No |
| GET | `/:id` | Get store details | No |
| POST | `/` | Create store | Yes (Owner) |
| PATCH | `/:id` | Update store | Yes (Owner) |
| DELETE | `/:id` | Delete store | Yes (Owner) |
| GET | `/owner/my-stores` | Get my stores | Yes (Owner) |
| GET | `/:id/stats` | Get store statistics | Yes (Owner) |

### Services (`/api/services`)

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/store/:storeId` | Get store services | No |
| GET | `/:id` | Get service details | No |
| POST | `/` | Create service | Yes (Owner) |
| PATCH | `/:id` | Update service | Yes (Owner) |
| DELETE | `/:id` | Delete service | Yes (Owner) |

### Bookings (`/api/bookings`)

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/availability/:storeId` | Check available slots | No |
| POST | `/` | Create booking | Yes |
| GET | `/my-bookings` | Get user bookings | Yes |
| GET | `/store/:storeId` | Get store bookings | Yes (Owner) |
| GET | `/:id` | Get booking details | Yes |
| PATCH | `/:id/status` | Update booking status | Yes |
| DELETE | `/:id` | Cancel booking | Yes |

### Reviews (`/api/reviews`)

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/store/:storeId` | Get store reviews | No |
| POST | `/` | Create review | Yes |
| PATCH | `/:id` | Update review | Yes |
| DELETE | `/:id` | Delete review | Yes |

### Bookmarks (`/api/bookmarks`)

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/` | Get user bookmarks | Yes |
| POST | `/:storeId` | Add bookmark | Yes |
| DELETE | `/:storeId` | Remove bookmark | Yes |
| GET | `/check/:storeId` | Check if bookmarked | Yes |

### Notifications (`/api/notifications`)

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/` | Get notifications | Yes |
| PATCH | `/:id/read` | Mark as read | Yes |
| POST | `/mark-all-read` | Mark all as read | Yes |
| DELETE | `/:id` | Delete notification | Yes |

## 🔄 Automated Cron Jobs

The application runs several background jobs:

1. **Booking Reminders** (Hourly)
   - Sends email reminders 24 hours before appointments
   - Creates in-app notifications

2. **Notification Cleanup** (Daily at 2 AM)
   - Removes read notifications older than 30 days

3. **Booking Status Update** (Daily at Midnight)
   - Marks expired pending/confirmed bookings as NO_SHOW

## 🧪 Testing with Sample Data

After seeding, you can test with:

**Test Accounts:**
- Client: `client@example.com` / `password123`
- Owner: `owner@example.com` / `password123`

**Sample Stores:**
- Le Barbier Parisien (Barbershop)
- Élégance Coiffure (Salon)

## 📊 Database Schema Highlights

### Key Models

- **User** - Authentication, profile, roles
- **Store** - Business locations with types (BARBERSHOP, SALON, SPA, BEAUTY_CENTER)
- **Service** - Services offered by stores with pricing
- **Booking** - Appointments with status tracking
- **Staff** - Employees assigned to stores
- **WorkingHours** - Store operating hours per day
- **Review** - Customer reviews and ratings (1-5)
- **Bookmark** - User's favorite stores
- **Notification** - System notifications

### Prisma Features Used

- ✅ Enums for type safety
- ✅ Relations with cascading deletes
- ✅ Composite unique keys
- ✅ Indexes for query optimization
- ✅ Default values
- ✅ Timestamps (createdAt, updatedAt)

## 🔒 Security Features

- **Password Hashing** - Bcrypt with salt rounds
- **JWT Authentication** - Stateless token-based auth
- **Email Verification** - Prevents fake accounts
- **Rate Limiting** - 100 requests per 15 minutes
- **Input Validation** - Zod schemas for all inputs
- **Role-based Access Control** - CLIENT, OWNER, ADMIN
- **SQL Injection Prevention** - Prisma ORM parameterized queries

## 🚀 Production Deployment

### Environment Variables

Update for production:

```env
NODE_ENV=production
DATABASE_URL=<production-database-url>
JWT_SECRET=<strong-random-secret>
FRONTEND_URL=<production-frontend-url>
```

### Recommended Hosting

- **Database**: Railway, Supabase, Heroku Postgres
- **API**: Railway, Render, Fly.io, Heroku
- **Email**: SendGrid, Mailgun, AWS SES

### Pre-deployment Checklist

- [ ] Change JWT_SECRET to strong random value
- [ ] Configure production database
- [ ] Set up email service (SendGrid recommended)
- [ ] Configure CORS for production frontend
- [ ] Enable HTTPS
- [ ] Set up database backups
- [ ] Configure monitoring (e.g., Sentry)

## 🛠️ Useful Commands

```bash
# Database management
npm run db:migrate    # Run migrations
npm run db:push       # Push schema changes
npm run db:studio     # Open Prisma Studio GUI
npm run db:seed       # Seed sample data

# Development
npm run dev           # Start dev server with hot reload
npm start             # Start production server

# Prisma
npx prisma generate   # Generate Prisma Client
npx prisma migrate dev # Create and apply migration
npx prisma studio     # Visual database browser
```

## 📝 Example API Usage

### Create a Booking

```javascript
// 1. Check availability
GET /api/bookings/availability/:storeId?date=2025-11-15&serviceId=xxx

// 2. Create booking
POST /api/bookings
Authorization: Bearer <token>
{
  "date": "2025-11-15",
  "startTime": "14:30",
  "storeId": "store-id",
  "serviceId": "service-id",
  "notes": "First time customer"
}

// Response: Booking created + confirmation email sent
```

### Search Stores

```javascript
// Search by query and location
GET /api/stores?query=barber&city=Paris&type=BARBERSHOP&page=1&limit=20

// Location-based search
GET /api/stores?latitude=48.8566&longitude=2.3522&radius=5
```

## 🤝 Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

## 📄 License

MIT License - feel free to use for personal or commercial projects.

## 🐛 Troubleshooting

### Database Connection Issues

```bash
# Check PostgreSQL is running
sudo service postgresql status

# Test connection
psql -U postgres -d booking_db
```

### Email Not Sending

- Verify EMAIL_* env variables
- Check Gmail App Password (not regular password)
- Enable "Less secure app access" if needed
- Check firewall/port 587

### Prisma Errors

```bash
# Regenerate client
npx prisma generate

# Reset database (WARNING: deletes all data)
npx prisma migrate reset
```

### Port Already in Use

```bash
# Find process using port 3000
lsof -i :3000

# Kill process
kill -9 <PID>
```

## 📞 Support

For issues or questions:
- Create an issue on GitHub
- Check existing documentation
- Review error logs in console

---

Built with ❤️ using Fastify, Prisma, and PostgreSQL