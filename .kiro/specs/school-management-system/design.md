# Design Document

## Overview

The School Management System is a full-stack monorepo application built with Turborepo. It consists of a NestJS backend API (`apps/api`), a Next.js 14 frontend (`apps/web`), and a shared TypeScript package (`packages/shared`) containing interfaces, enums, DTOs, and Zod schemas. The system is containerized with Docker Compose and backed by MongoDB.

## Architecture

### Technology Stack

- **Monorepo**: Turborepo
- **Language**: TypeScript 5.x (strict mode across all packages)
- **Backend**: NestJS (latest), MongoDB 7.x (Mongoose ODM)
- **Frontend**: Next.js 14 (App Router), Tailwind CSS, shadcn/ui, Zustand, TanStack Query, React Hook Form + Zod, Axios
- **Shared**: `/packages/shared` — TypeScript interfaces, enums, DTOs, Zod schemas
- **Authentication**: JWT (access + refresh tokens)
- **Validation**: class-validator + class-transformer (backend), Zod (shared + frontend)
- **Security**: bcrypt, Helmet, CORS, rate limiting
- **API Docs**: @nestjs/swagger
- **Containerization**: Docker + Docker Compose

### Monorepo Structure

```
/
├── apps/
│   ├── web/                    → Next.js 14 frontend
│   └── api/                    → NestJS backend
├── packages/
│   └── shared/                 → shared types, enums, DTOs, Zod schemas
├── turbo.json
├── package.json                (root workspace)
├── docker-compose.yml
└── .env.example
```

### Backend Structure — apps/api

```
apps/api/
├── src/
│   ├── config/                 # env validation, DB config
│   ├── common/                 # filters, interceptors, guards, decorators, pipes
│   ├── modules/
│   │   ├── auth/
│   │   ├── schools/
│   │   ├── branches/
│   │   ├── users/
│   │   ├── students/
│   │   ├── parents/
│   │   ├── teachers/
│   │   ├── classes/
│   │   ├── subjects/
│   │   ├── attendance/
│   │   ├── exams/
│   │   ├── fees/
│   │   ├── timetable/
│   │   ├── communication/
│   │   ├── transport/
│   │   ├── inventory/
│   │   └── dashboard/
│   ├── app.module.ts
│   └── main.ts
├── Dockerfile
└── package.json
```

### Module Structure (per NestJS module)

```
module/
├── dto/
│   ├── create-{module}.dto.ts
│   └── update-{module}.dto.ts
├── schemas/
│   └── {module}.schema.ts      # Mongoose schema + document type
├── {module}.controller.ts
├── {module}.service.ts
└── {module}.module.ts
```

### Frontend Structure — apps/web

```
apps/web/
├── app/
│   ├── (auth)/
│   │   ├── login/
│   │   │   └── page.tsx
│   │   └── register/
│   │       └── page.tsx
│   └── (dashboard)/
│       ├── layout.tsx
│       ├── page.tsx            # dashboard home
│       ├── students/
│       ├── payments/
│       ├── attendance/
│       └── reports/
├── components/                 # shadcn/ui + custom components
├── lib/
│   ├── api.ts                  # Axios instance (centralized)
│   ├── auth.ts                 # token helpers
│   └── query-client.ts         # TanStack Query setup
├── store/                      # Zustand stores
├── hooks/                      # TanStack Query hooks per resource
├── Dockerfile
└── package.json
```

### Shared Package — packages/shared

```
packages/shared/
├── src/
│   ├── interfaces/             # IStudent, ITeacher, IFee, etc.
│   ├── enums/                  # UserRole, PaymentStatus, AttendanceStatus, etc.
│   ├── schemas/                # Zod validation schemas
│   └── index.ts
└── package.json
```

## Data Models

### School

```typescript
// packages/shared/src/interfaces/school.interface.ts
export interface ISchool {
  _id: string;
  name: string;
  code: string;           // unique school code
  address: IAddress;
  contactInfo: IContactInfo;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
```

### Branch

```typescript
export interface IBranch {
  _id: string;
  schoolId: string;
  name: string;
  code: string;           // unique within school
  address: IAddress;
  contactInfo: IContactInfo;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
```

### User

```typescript
// packages/shared/src/enums/user-role.enum.ts
export enum UserRole {
  SUPER_ADMIN = 'super_admin',
  SCHOOL_ADMIN = 'school_admin',
  BRANCH_ADMIN = 'branch_admin',
  TEACHER = 'teacher',
  PARENT = 'parent',
  ACCOUNTANT = 'accountant',
  STAFF = 'staff',
}

export interface IUser {
  _id: string;
  schoolId: string;
  branchId?: string;
  email: string;
  role: UserRole;
  profile: IUserProfile;
  isActive: boolean;
  lastLogin?: Date;
  createdAt: Date;
  updatedAt: Date;
}
```

### Student

```typescript
export interface IStudent {
  _id: string;
  schoolId: string;
  branchId: string;
  studentId: string;      // auto-generated unique ID
  userId?: string;
  classId: string;
  parentIds: string[];
  personalInfo: IPersonalInfo;
  academicInfo: IAcademicInfo;
  enrollmentHistory: IEnrollmentRecord[];
  status: 'active' | 'inactive' | 'transferred' | 'graduated';
  createdAt: Date;
  updatedAt: Date;
}
```

### Parent

```typescript
export interface IParent {
  _id: string;
  schoolId: string;
  userId: string;
  studentIds: string[];
  contactInfo: IContactInfo;
  emergencyContacts: IEmergencyContact[];
  createdAt: Date;
  updatedAt: Date;
}
```

### Teacher

```typescript
export interface ITeacher {
  _id: string;
  schoolId: string;
  branchId: string;
  userId: string;
  employeeId: string;
  qualifications: IQualification[];
  subjectIds: string[];
  classAssignments: IClassAssignment[];
  salaryInfo?: ISalaryInfo;
  createdAt: Date;
  updatedAt: Date;
}
```

### Class

```typescript
export interface IClass {
  _id: string;
  schoolId: string;
  branchId: string;
  name: string;           // e.g. "Grade 5"
  section: string;        // e.g. "A"
  academicYear: string;
  classTeacherId?: string;
  capacity: number;
  currentEnrollment: number;
  subjectIds: string[];
  createdAt: Date;
  updatedAt: Date;
}
```

### Subject

```typescript
export interface ISubject {
  _id: string;
  schoolId: string;
  name: string;
  code: string;
  description?: string;
  prerequisites: string[];
  createdAt: Date;
  updatedAt: Date;
}
```

### Attendance

```typescript
export enum AttendanceStatus {
  PRESENT = 'present',
  ABSENT = 'absent',
  LATE = 'late',
  EXCUSED = 'excused',
}

export interface IAttendance {
  _id: string;
  schoolId: string;
  branchId: string;
  date: Date;
  type: 'student' | 'teacher';
  entityId: string;
  classId?: string;
  status: AttendanceStatus;
  lateTimestamp?: Date;
  markedBy: string;
  correctedBy?: string;
  correctionReason?: string;
  createdAt: Date;
  updatedAt: Date;
}
```

### Exam

```typescript
export interface IExam {
  _id: string;
  schoolId: string;
  branchId: string;
  classId: string;
  subjectId: string;
  name: string;
  term: string;
  academicYear: string;
  date: Date;
  maxMarks: number;
  passingMarks: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface IExamResult {
  _id: string;
  examId: string;
  studentId: string;
  marksObtained: number;
  grade: string;
  remarks?: string;
  createdAt: Date;
  updatedAt: Date;
}
```

### Fee

```typescript
export enum PaymentStatus {
  PENDING = 'pending',
  PARTIAL = 'partial',
  PAID = 'paid',
  OVERDUE = 'overdue',
}

export interface IFeeStructure {
  _id: string;
  schoolId: string;
  branchId: string;
  classId: string;
  academicYear: string;
  categories: IFeeCategory[];
  createdAt: Date;
  updatedAt: Date;
}

export interface IFeePayment {
  _id: string;
  schoolId: string;
  studentId: string;
  feeStructureId: string;
  amount: number;
  paidAmount: number;
  discount?: number;
  fine?: number;
  status: PaymentStatus;
  paymentMethod: string;
  transactionId?: string;
  receiptNumber: string;
  dueDate: Date;
  paidDate?: Date;
  createdAt: Date;
  updatedAt: Date;
}
```

### Timetable

```typescript
export interface ITimetableSlot {
  day: 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday';
  period: number;
  startTime: string;
  endTime: string;
  subjectId: string;
  teacherId: string;
}

export interface ITimetable {
  _id: string;
  schoolId: string;
  branchId: string;
  classId: string;
  academicYear: string;
  slots: ITimetableSlot[];
  createdAt: Date;
  updatedAt: Date;
}
```

### Communication

```typescript
export interface IAnnouncement {
  _id: string;
  schoolId: string;
  branchId?: string;
  title: string;
  content: string;
  targetRoles: UserRole[];
  targetClassIds?: string[];
  priority: 'normal' | 'high' | 'emergency';
  scheduledAt?: Date;
  sentAt?: Date;
  status: 'draft' | 'scheduled' | 'sent';
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface INotification {
  _id: string;
  announcementId: string;
  recipientId: string;
  channel: 'email' | 'sms' | 'in_app';
  status: 'queued' | 'sent' | 'delivered' | 'failed';
  deliveredAt?: Date;
  readAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}
```

### Transport

```typescript
export interface IBus {
  _id: string;
  schoolId: string;
  registrationNumber: string;
  capacity: number;
  routeId?: string;
  driverInfo: IDriverInfo;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface IRoute {
  _id: string;
  schoolId: string;
  name: string;
  stops: IRouteStop[];
  busId?: string;
  createdAt: Date;
  updatedAt: Date;
}
```

### Inventory

```typescript
export interface IAsset {
  _id: string;
  schoolId: string;
  branchId: string;
  assetId: string;
  name: string;
  category: string;
  condition: 'new' | 'good' | 'fair' | 'poor' | 'disposed';
  purchaseDate?: Date;
  purchasePrice?: number;
  currentValue?: number;
  location: string;
  assignedTo?: string;
  maintenanceHistory: IMaintenanceRecord[];
  createdAt: Date;
  updatedAt: Date;
}
```

## API Design

### Base URL: `/api/v1`

### Response Format

```typescript
// packages/shared/src/interfaces/api-response.interface.ts
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  errors?: FieldError[];
  pagination?: PaginationMeta;
}
```

### Authentication Endpoints

```
POST /api/v1/auth/login
POST /api/v1/auth/register
POST /api/v1/auth/refresh
POST /api/v1/auth/logout
POST /api/v1/auth/change-password
```

### Core Resource Endpoints (pattern per module)

```
GET    /api/v1/{resource}          # list with pagination
POST   /api/v1/{resource}          # create
GET    /api/v1/{resource}/:id      # get by id
PUT    /api/v1/{resource}/:id      # update
DELETE /api/v1/{resource}/:id      # soft delete
```

### Key Module Endpoints

```
# School & Branch
GET/POST        /api/v1/schools
GET/PUT/DELETE  /api/v1/schools/:id
GET/POST        /api/v1/branches
GET/PUT/DELETE  /api/v1/branches/:id

# Students
POST   /api/v1/students/:id/transfer
GET    /api/v1/students/:id/history

# Attendance
POST   /api/v1/attendance/bulk
GET    /api/v1/attendance/report
PUT    /api/v1/attendance/:id/correct

# Exams
POST   /api/v1/exams/:id/results
GET    /api/v1/exams/:id/report-card
GET    /api/v1/exams/:id/analytics

# Fees
POST   /api/v1/fees/payments
GET    /api/v1/fees/report
POST   /api/v1/fees/discounts

# Timetable
POST   /api/v1/timetables/validate
GET    /api/v1/timetables/teacher/:teacherId

# Dashboard
GET    /api/v1/dashboard/summary
GET    /api/v1/dashboard/analytics
```

## NestJS Application Bootstrap

```typescript
// apps/api/src/main.ts
async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('api/v1');
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  app.useGlobalFilters(new AllExceptionsFilter());
  app.useGlobalInterceptors(new TransformInterceptor());
  app.use(helmet());
  app.enableCors({ origin: process.env.CORS_ORIGIN });
  // Swagger
  const config = new DocumentBuilder()
    .setTitle('School Management API')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('api/docs', app, SwaggerModule.createDocument(app, config));
  await app.listen(process.env.PORT ?? 3001);
}
```

## NestJS Guards and Decorators

```typescript
// JWT auth guard — apps/api/src/common/guards/jwt-auth.guard.ts
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {}

// Roles guard — apps/api/src/common/guards/roles.guard.ts
@Injectable()
export class RolesGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.get<UserRole[]>('roles', context.getHandler());
    const { user } = context.switchToHttp().getRequest();
    return requiredRoles.includes(user.role);
  }
}

// Roles decorator
export const Roles = (...roles: UserRole[]) => SetMetadata('roles', roles);
```

## Frontend Architecture

### Axios API Layer

```typescript
// apps/web/lib/api.ts
const api = axios.create({ baseURL: process.env.NEXT_PUBLIC_API_URL });

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    if (error.response?.status === 401) {
      // attempt token refresh
      await refreshTokens();
      return api.request(error.config);
    }
    return Promise.reject(error);
  }
);
```

### Zustand Auth Store

```typescript
// apps/web/store/auth.store.ts
interface AuthState {
  user: IUser | null;
  accessToken: string | null;
  setAuth: (user: IUser, token: string) => void;
  clearAuth: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      accessToken: null,
      setAuth: (user, accessToken) => set({ user, accessToken }),
      clearAuth: () => set({ user: null, accessToken: null }),
    }),
    { name: 'auth-storage' }
  )
);
```

### TanStack Query Pattern

```typescript
// apps/web/hooks/use-students.ts
export const useStudents = (params: StudentQueryParams) =>
  useQuery({
    queryKey: ['students', params],
    queryFn: () => api.get<ApiResponse<IStudent[]>>('/students', { params }).then(r => r.data),
  });
```

## Security Design

- Passwords hashed with bcrypt (rounds: 12)
- Access tokens: 15min expiry, Refresh tokens: 7d expiry
- Refresh tokens stored hashed in DB, rotated on use
- Helmet sets security headers (CSP, HSTS, etc.)
- CORS whitelist from environment variable
- Rate limiting: 100 req/15min per IP (auth: 10 req/15min) via `@nestjs/throttler`
- Input validation via class-validator + class-transformer (strips unknown fields)
- Audit log for all write operations
- MongoDB indexes on schoolId+branchId for all collections

## Docker Configuration

### apps/api/Dockerfile (multi-stage)

```dockerfile
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json tsconfig*.json ./
RUN npm ci
COPY src ./src
RUN npm run build

FROM node:20-alpine AS production
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY --from=builder /app/dist ./dist
EXPOSE 3001
CMD ["node", "dist/main.js"]
```

### apps/web/Dockerfile (multi-stage)

```dockerfile
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:20-alpine AS production
WORKDIR /app
ENV NODE_ENV=production
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
EXPOSE 3000
CMD ["node", "server.js"]
```

### docker-compose.yml (root)

```yaml
services:
  api:
    build: ./apps/api
    ports: ["3001:3001"]
    env_file: .env
    depends_on: [mongodb]
    healthcheck:
      test: ["CMD", "wget", "-qO-", "http://localhost:3001/api/v1/health"]
      interval: 30s

  web:
    build: ./apps/web
    ports: ["3000:3000"]
    env_file: .env
    depends_on: [api]

  mongodb:
    image: mongo:7
    volumes:
      - mongo_data:/data/db
    environment:
      MONGO_INITDB_ROOT_USERNAME: ${MONGO_USER}
      MONGO_INITDB_ROOT_PASSWORD: ${MONGO_PASSWORD}

volumes:
  mongo_data:
```

## Correctness Properties

### Property 1: School-Branch Isolation
For any data entity E with schoolId S1, no query scoped to school S2 (S1 ≠ S2) shall return E.
- Validates: Requirements 1.5, 1.6

### Property 2: JWT Token Validity
For any access token T generated at time t with expiry d, T shall be valid for all times in [t, t+d) and invalid for all times ≥ t+d.
- Validates: Requirements 2.1, 2.5

### Property 3: Password Storage Safety
For any plaintext password P stored via the system, the stored value shall never equal P (always bcrypt hash).
- Validates: Requirement 2.4

### Property 4: Attendance Timestamp Monotonicity
For any attendance record marked as 'late', lateTimestamp shall be after the scheduled start time.
- Validates: Requirement 7.7

### Property 5: Exam Marks Bounds
For any exam result R with marksObtained M and exam maxMarks X, 0 ≤ M ≤ X shall always hold.
- Validates: Requirement 8.5

### Property 6: Fee Balance Consistency
For any fee payment P, paidAmount + outstanding = totalAmount + fine - discount shall always hold.
- Validates: Requirements 9.2, 9.3

### Property 7: Timetable Conflict-Free
For any teacher T, no two timetable slots on the same day and overlapping time range shall reference T.
- Validates: Requirements 10.2, 5.6

### Property 8: Pagination Completeness
For any paginated list query with total N items and page size K, iterating all pages shall yield exactly N unique items.
- Validates: Requirement 15.3

### Property 9: Role Authorization Boundary
For any endpoint E restricted to roles R, a request with role r ∉ R shall always receive HTTP 403.
- Validates: Requirements 2.6, 2.7

### Property 10: Student ID Uniqueness
For any two students S1 and S2 within the same school, S1.studentId ≠ S2.studentId shall always hold.
- Validates: Requirement 3.6
