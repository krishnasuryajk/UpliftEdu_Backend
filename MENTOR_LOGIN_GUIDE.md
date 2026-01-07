# 👨‍🏫 Mentor Login & API Guide

## 🔐 How Mentor Login Works

### Step 1: Mentor Account Creation (Admin Only)

**Admin creates mentor account:**
```
POST /api/admin/mentor/create
```

**Request:**
```json
{
  "email": "mentor@example.com",
  "full_name": "John Mentor",
  "phone": "1234567890",
  "specialization": "Full Stack Development"
}
```

**What Happens:**
1. User account created with role `mentor`
2. Mentor profile created
3. Password generated automatically
4. Credentials sent via email to mentor
5. Mentor can now login

---

### Step 2: Mentor Login

**Endpoint:** `POST /api/auth/login`

**Request:**
```json
{
  "email": "mentor@example.com",
  "password": "generated_password_from_email"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "userId": 1,
      "email": "mentor@example.com",
      "role": "mentor",
      "profile": {
        "mentor_id": 1,
        "full_name": "John Mentor",
        "phone": "1234567890",
        "specialization": "Full Stack Development"
      }
    }
  }
}
```

**Key Points:**
- ✅ Same login endpoint for all roles (admin, sales, mentor, student)
- ✅ System automatically detects role from user account
- ✅ Returns role-specific profile data
- ✅ Access token required for all mentor APIs

---

## 🎯 Mentor APIs After Login

All mentor APIs require:
- **Authorization Header:** `Bearer <access_token>`
- **Role:** `mentor` (enforced by middleware)

---

### 1. Dashboard Overview

**Endpoint:** `GET /api/mentor/dashboard`

**Description:** Get mentor dashboard with statistics, upcoming classes, and **courses with their chapters**

**Response:**
```json
{
  "success": true,
  "data": {
    "total_batches": 3,
    "total_students": 90,
    "total_classes": 45,
    "attended_classes": 40,
    "attendance_percentage": 88.89,
    "classes_today": 2,
    "upcoming_classes": [
      {
        "session_id": 10,
        "session_date": "2024-01-20",
        "session_time": "10:00:00",
        "topic": "JavaScript Basics",
        "batch_name": "FSD Batch 1",
        "course_name": "Full Stack Development"
      }
    ],
    "total_courses": 3,
    "total_chapters": 25
  }
}
```

**Key Features:**
- ✅ Shows count of courses mentor is teaching (through assigned batches)
- ✅ Shows **total count of chapters** across all courses
- ✅ Quick overview of curriculum scope
- ✅ Only active courses and chapters are counted

---

### 2. Get Today's Classes

**Endpoint:** `GET /api/mentor/today-classes`

**Description:** Get all class sessions scheduled for today

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "session_id": 1,
      "batch_id": 1,
      "batch_name": "FSD Batch 1",
      "course_name": "Full Stack Development",
      "session_date": "2024-01-15",
      "session_time": "10:00:00",
      "topic": "Introduction to Web Development",
      "description": "Overview of web technologies",
      "live_link": null,
      "is_completed": false,
      "attendance_count": 0,
      "total_students": 30
    }
  ]
}
```

---

### 3. Get Assigned Batches

**Endpoint:** `GET /api/mentor/batches`

**Description:** Get all batches assigned to the mentor

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "batch_id": 1,
      "batch_name": "FSD Batch 1",
      "course_id": 1,
      "course_name": "Full Stack Development",
      "course_code": "FSD001",
      "start_date": "2024-01-15",
      "end_date": "2024-04-15",
      "max_students": 30,
      "enrolled_students": 25,
      "total_sessions": 40,
      "completed_sessions": 10,
      "upcoming_sessions": 30
    }
  ]
}
```

---

### 4. Get Batch Calendar

**Endpoint:** `GET /api/mentor/batches/:batch_id/calendar`

**Description:** Get calendar view of all sessions for a specific batch

**Response:**
```json
{
  "success": true,
  "data": {
    "batch": {
      "batch_id": 1,
      "batch_name": "FSD Batch 1",
      "course_name": "Full Stack Development"
    },
    "sessions": [
      {
        "session_id": 1,
        "session_date": "2024-01-15",
        "session_time": "10:00:00",
        "topic": "Introduction to Web Development",
        "is_completed": false,
        "live_link": null,
        "attendance_count": 0
      }
    ],
    "total_sessions": 40,
    "upcoming_sessions": 30,
    "completed_sessions": 10
  }
}
```

---

### 5. Create Class Session

**Endpoint:** `POST /api/mentor/batches/:batch_id/sessions`

**Description:** Create a new class session for an assigned batch

**Request:**
```json
{
  "session_date": "2024-01-20",
  "session_time": "10:00:00",
  "topic": "JavaScript Basics",
  "description": "Variables, functions, and control flow"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Class session created successfully",
  "data": {
    "session_id": 5,
    "batch_id": 1,
    "mentor_id": 1,
    "session_date": "2024-01-20",
    "session_time": "10:00:00",
    "topic": "JavaScript Basics",
    "description": "Variables, functions, and control flow",
    "live_link": null,
    "is_completed": false,
    "created_at": "2024-01-15T08:00:00.000Z"
  }
}
```

**Validation:**
- ✅ Mentor must be assigned to the batch
- ✅ Session date must be valid
- ✅ Session time must be valid
- ✅ Topic is required

---

### 6. Submit Feedback and Post Live Link

**Endpoint:** `POST /api/mentor/sessions/:session_id/submit-feedback`

**Description:** Submit session feedback and optionally post live link

**Request:**
```json
{
  "live_link": "https://meet.google.com/abc-def-ghi",
  "feedback": "Great session! Students were engaged."
}
```

**Response:**
```json
{
  "success": true,
  "message": "Feedback submitted and live link posted",
  "data": {
    "session_id": 1,
    "live_link": "https://meet.google.com/abc-def-ghi",
    "feedback": "Great session! Students were engaged."
  }
}
```

**Note:** This endpoint allows mentor to:
- Post live link for the session
- Add session feedback
- Students who submitted feedback can access the live link

---

### 7. Get Session Attendance

**Endpoint:** `GET /api/mentor/sessions/:session_id/attendance`

**Description:** Get attendance list for a specific session

**Response:**
```json
{
  "success": true,
  "data": {
    "session": {
      "session_id": 1,
      "session_date": "2024-01-15",
      "topic": "Introduction to Web Development",
      "total_students": 30
    },
    "attendance": [
      {
        "student_id": 1,
        "full_name": "John Student",
        "email": "john@example.com",
        "attendance_status": "present",
        "feedback_submitted": true,
        "submitted_at": "2024-01-15T10:05:00.000Z"
      }
    ],
    "statistics": {
      "present": 25,
      "absent": 5,
      "attendance_percentage": "83.33"
    }
  }
}
```

---

### 8. Get Batch Attendance Overview

**Endpoint:** `GET /api/mentor/batches/:batch_id/attendance-overview`

**Description:** Get overall attendance statistics for a batch

**Response:**
```json
{
  "success": true,
  "data": {
    "batch": {
      "batch_id": 1,
      "batch_name": "FSD Batch 1",
      "total_students": 30
    },
    "attendance_summary": {
      "total_sessions": 40,
      "average_attendance": "85.50",
      "students_attendance": [
        {
          "student_id": 1,
          "full_name": "John Student",
          "present": 35,
          "absent": 5,
          "attendance_percentage": "87.50"
        }
      ]
    }
  }
}
```

---

### 9. Get Mentor Attendance History

**Endpoint:** `GET /api/mentor/batches/:batch_id/my-attendance`

**Description:** Get mentor's own attendance/participation history for a batch

**Response:**
```json
{
  "success": true,
  "data": {
    "batch": {
      "batch_id": 1,
      "batch_name": "FSD Batch 1"
    },
    "sessions_conducted": [
      {
        "session_id": 1,
        "session_date": "2024-01-15",
        "topic": "Introduction to Web Development",
        "is_completed": true,
        "attendance_count": 25
      }
    ],
    "total_sessions_conducted": 10,
    "total_sessions_scheduled": 40
  }
}
```

---

## 🔄 Complete Mentor Workflow

### Daily Workflow

1. **Login**
   ```
   POST /api/auth/login
   → Get access token
   ```

2. **Check Today's Classes**
   ```
   GET /api/mentor/today-classes
   → See what classes are scheduled today
   ```

3. **View Batch Details**
   ```
   GET /api/mentor/batches
   → See all assigned batches
   ```

4. **Create Session (if needed)**
   ```
   POST /api/mentor/batches/:batch_id/sessions
   → Create class session
   ```

5. **Post Live Link (during/after class)**
   ```
   POST /api/mentor/sessions/:session_id/submit-feedback
   → Post live link and feedback
   ```

6. **Check Attendance**
   ```
   GET /api/mentor/sessions/:session_id/attendance
   → See who attended
   ```

---

## 📊 Mentor Dashboard Flow

```
Login
  ↓
GET /api/mentor/dashboard
  ↓
See Overview:
  - Total batches
  - Total sessions
  - Today's classes
  - Upcoming sessions
  - Total students
  ↓
GET /api/mentor/today-classes
  ↓
See Today's Schedule
  ↓
Conduct Classes
  ↓
POST /api/mentor/sessions/:id/submit-feedback
  ↓
Post Live Link & Feedback
  ↓
GET /api/mentor/sessions/:id/attendance
  ↓
Review Attendance
```

---

## 🔐 Authentication Flow

```
1. Admin Creates Mentor Account
   POST /api/admin/mentor/create
   ↓
2. Mentor Receives Email
   - Email: mentor@example.com
   - Password: auto-generated
   ↓
3. Mentor Logs In
   POST /api/auth/login
   {
     "email": "mentor@example.com",
     "password": "received_password"
   }
   ↓
4. System Validates
   - Checks email exists
   - Verifies password
   - Checks role is "mentor"
   - Checks account is active
   ↓
5. Returns Tokens
   {
     "accessToken": "...",
     "refreshToken": "...",
     "user": {
       "role": "mentor",
       "profile": { ... }
     }
   }
   ↓
6. Mentor Uses Access Token
   Authorization: Bearer <access_token>
   ↓
7. Middleware Validates
   - Verifies token
   - Checks role is "mentor"
   - Allows access to mentor APIs
```

---

## 🎯 Key Features

### 1. Role-Based Access
- ✅ Only mentors can access `/api/mentor/*` endpoints
- ✅ System automatically enforces role restrictions
- ✅ Other roles (admin, sales, student) cannot access mentor APIs

### 2. Batch Assignment
- ✅ Mentor can only see batches assigned to them
- ✅ Admin assigns mentor to batch: `POST /api/admin/assign-mentor`
- ✅ Mentor can only create sessions for assigned batches

### 3. Session Management
- ✅ Mentor creates class sessions
- ✅ Mentor posts live links
- ✅ Mentor can view attendance
- ✅ Mentor can track session completion

### 4. Attendance Tracking
- ✅ View attendance per session
- ✅ View batch attendance overview
- ✅ Track attendance statistics
- ✅ See individual student attendance

---

## 📋 Complete API List

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/mentor/dashboard` | Dashboard overview | ✅ Mentor |
| GET | `/api/mentor/today-classes` | Today's classes | ✅ Mentor |
| GET | `/api/mentor/batches` | Assigned batches | ✅ Mentor |
| GET | `/api/mentor/batches/:id/calendar` | Batch calendar | ✅ Mentor |
| POST | `/api/mentor/batches/:id/sessions` | Create session | ✅ Mentor |
| POST | `/api/mentor/sessions/:id/submit-feedback` | Post live link & feedback | ✅ Mentor |
| GET | `/api/mentor/sessions/:id/attendance` | Session attendance | ✅ Mentor |
| GET | `/api/mentor/batches/:id/attendance-overview` | Batch attendance overview | ✅ Mentor |
| GET | `/api/mentor/batches/:id/my-attendance` | Mentor attendance history | ✅ Mentor |

---

## 🧪 Testing Mentor Login

### Using Swagger UI

1. **Open Swagger:**
   ```
   http://localhost:5000/api-docs
   ```

2. **Login:**
   - Find `POST /api/auth/login`
   - Enter mentor email and password
   - Get access token

3. **Authorize:**
   - Click "Authorize" button
   - Enter: `Bearer <your_access_token>`
   - Click "Authorize"

4. **Test Mentor APIs:**
   - Find "Mentor" section
   - Try any endpoint with "Try it out"

### Using cURL

```bash
# 1. Login
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "mentor@example.com",
    "password": "password123"
  }'

# 2. Use token for mentor API
curl -X GET http://localhost:5000/api/mentor/dashboard \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

---

## 🔑 Important Notes

1. **Account Creation:**
   - Only admin can create mentor accounts
   - Password is auto-generated and sent via email
   - Mentor should change password after first login

2. **Batch Assignment:**
   - Admin must assign mentor to batch before mentor can create sessions
   - Mentor can only see and manage assigned batches

3. **Session Creation:**
   - Mentor can create sessions only for assigned batches
   - Session date/time must be valid
   - Topic is required

4. **Live Link:**
   - Mentor posts live link after/during class
   - Students who submitted feedback can access the link
   - Link is available only for today's sessions

5. **Attendance:**
   - Attendance is automatically marked when students submit feedback
   - Mentor can view attendance per session or batch overview
   - Statistics include present/absent counts and percentages

---

## 📚 Related Documentation

- **Student API Guide:** `STUDENT_API_GUIDE.md`
- **Course System Guide:** `COURSE_SYSTEM_GUIDE.md`
- **Swagger UI:** http://localhost:5000/api-docs

---

*Mentor login uses the same authentication system as all other roles, with role-based access control for mentor-specific APIs.*

