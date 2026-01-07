# 🎓 Student Login & API Guide

## 🔐 How Student Login Works

### Step 1: Student Account Creation (Sales Activation)

**Student enrollment flow:**
1. Student submits enrollment: `POST /api/public/enroll`
2. Sales reviews enrollment
3. Sales activates student: `POST /api/sales/enrollments/:id/activate`
4. System creates user account with role `student`
5. Password generated automatically
6. Credentials sent via email to student
7. Student can now login

---

### Step 2: Student Login

**Endpoint:** `POST /api/auth/login`

**Request:**
```json
{
  "email": "student@example.com",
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
      "email": "student@example.com",
      "role": "student",
      "profile": {
        "student_id": 1,
        "user_id": 1,
        "full_name": "John Student",
        "phone": "1234567890",
        "date_of_birth": "2000-01-01",
        "address": "123 Main St",
        "created_at": "2024-01-01T00:00:00.000Z"
      }
    }
  }
}
```

**Key Points:**
- ✅ Same login endpoint for all roles (admin, sales, mentor, student)
- ✅ System automatically detects role from user account
- ✅ Returns role-specific profile data
- ✅ Access token required for all student APIs

---

## 🎯 Student APIs After Login

All student APIs require:
- **Authorization Header:** `Bearer <access_token>`
- **Role:** `student` (enforced by middleware)

---

### 1. Dashboard Overview

**Endpoint:** `GET /api/student/dashboard`

**Description:** Get student dashboard with statistics and overview

**Response:**
```json
{
  "success": true,
  "data": {
    "total_courses": 2,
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
        "course_name": "Full Stack Development",
        "batch_name": "FSD Batch 1"
      }
    ],
    "total_chapters": 18
  }
}
```

---

### 2. Get Today's Classes

**Endpoint:** `GET /api/student/today-classes`

**Description:** Get all class sessions scheduled for today

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "session_id": 5,
      "batch_id": 1,
      "batch_name": "FSD Batch 1",
      "course_name": "Full Stack Development",
      "session_date": "2024-01-15",
      "session_time": "10:00:00",
      "topic": "Introduction to Web Development",
      "description": "Overview of web technologies",
      "live_link": null,
      "has_submitted_feedback": false,
      "can_access_link": false
    }
  ]
}
```

---

### 3. Get Enrolled Courses

**Endpoint:** `GET /api/student/courses`

**Description:** Get all courses student is enrolled in with chapters

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "enrollment_id": 1,
      "course_id": 1,
      "course_name": "Full Stack Development",
      "course_code": "FSD001",
      "course_description": "Complete full stack development course",
      "duration_weeks": 12,
      "price": 50000,
      "batch_id": 1,
      "batch_name": "FSD Batch 1",
      "batch_start_date": "2024-01-15",
      "batch_end_date": "2024-04-15",
      "total_sessions": 40,
      "attended_sessions": 35,
      "sessions_so_far": 30,
      "chapters": [
        {
          "chapter_id": 1,
          "chapter_number": 1,
          "chapter_title": "Introduction to Web Development",
          "description": "Overview of web technologies",
          "duration_hours": 2.5,
          "order_sequence": 1
        },
        {
          "chapter_id": 2,
          "chapter_number": 2,
          "chapter_title": "HTML & CSS Fundamentals",
          "description": "HTML structure, CSS styling",
          "duration_hours": 4.0,
          "order_sequence": 2
        }
      ],
      "total_chapters": 10
    }
  ]
}
```

---

### 4. Get Course Calendar

**Endpoint:** `GET /api/student/courses/:batch_id/calendar`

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
        "session_status": "past",
        "has_submitted_feedback": true,
        "live_link": "https://meet.google.com/abc-def-ghi"
      }
    ],
    "total_sessions": 40,
    "upcoming_sessions": 10,
    "past_sessions": 30
  }
}
```

---

### 5. Submit Feedback (Mark Attendance)

**Endpoint:** `POST /api/student/sessions/:session_id/submit-feedback`

**Description:** Submit feedback for today's class session (automatically marks attendance)

**Request:**
```json
{
  "feedback_previous_class": "Great session! Very informative.",
  "feedback_joining_process": null
}
```

**Note:** 
- `feedback_joining_process` is required for students enrolled within 7 days
- `feedback_previous_class` is for regular students

**Response:**
```json
{
  "success": true,
  "message": "Feedback submitted and attendance marked",
  "data": {
    "attendance_id": 1,
    "session_id": 5,
    "live_link": "https://meet.google.com/abc-def-ghi",
    "attendance_status": "present"
  }
}
```

**Important:** Submitting feedback automatically marks attendance as "present"

---

### 6. Get Live Class Link

**Endpoint:** `GET /api/student/sessions/:session_id/live-link`

**Description:** Get live class link (only available after submitting feedback)

**Response:**
```json
{
  "success": true,
  "data": {
    "session_id": 5,
    "live_link": "https://meet.google.com/abc-def-ghi",
    "can_access": true
  }
}
```

**Conditions:**
- ✅ Student must be enrolled in the batch
- ✅ Session must be today's class
- ✅ Student must have submitted feedback
- ✅ Mentor must have posted the live link

---

### 7. Get Attendance History

**Endpoint:** `GET /api/student/courses/:batch_id/attendance`

**Description:** Get attendance history for a specific batch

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
    "attendance": [
      {
        "session_id": 1,
        "session_date": "2024-01-15",
        "session_time": "10:00:00",
        "topic": "Introduction to Web Development",
        "feedback_previous_class": "Great session!",
        "submitted_at": "2024-01-15T10:05:00.000Z",
        "status": "present"
      },
      {
        "session_id": 2,
        "session_date": "2024-01-16",
        "session_time": "10:00:00",
        "topic": "HTML & CSS Basics",
        "submitted_at": null,
        "status": "absent"
      }
    ],
    "statistics": {
      "total_classes": 40,
      "present": 35,
      "absent": 5,
      "attendance_percentage": "87.50"
    }
  }
}
```

---

## 🔄 Complete Student Workflow

### Daily Workflow

1. **Login**
   ```
   POST /api/auth/login
   → Get access token
   ```

2. **Check Dashboard**
   ```
   GET /api/student/dashboard
   → See overview and today's schedule
   ```

3. **View Today's Classes**
   ```
   GET /api/student/today-classes
   → See what classes are today
   ```

4. **Submit Feedback (Mark Attendance)**
   ```
   POST /api/student/sessions/:session_id/submit-feedback
   → Submit feedback for today's class
   → Attendance automatically marked
   ```

5. **Get Live Link**
   ```
   GET /api/student/sessions/:session_id/live-link
   → Get live class link (after feedback submission)
   ```

6. **View Enrolled Courses**
   ```
   GET /api/student/courses
   → See all enrolled courses with chapters
   ```

7. **View Course Calendar**
   ```
   GET /api/student/courses/:batch_id/calendar
   → See all sessions for a batch
   ```

8. **Check Attendance**
   ```
   GET /api/student/courses/:batch_id/attendance
   → Review attendance history
   ```

---

## 📊 Student Dashboard Flow

```
Login
  ↓
GET /api/student/dashboard
  ↓
See Overview:
  - Total courses
  - Total classes
  - Attendance percentage
  - Today's classes
  - Upcoming classes
  - Total chapters
  ↓
GET /api/student/today-classes
  ↓
See Today's Schedule
  ↓
POST /api/student/sessions/:id/submit-feedback
  ↓
Submit Feedback & Mark Attendance
  ↓
GET /api/student/sessions/:id/live-link
  ↓
Access Live Class
```

---

## 🔐 Authentication Flow

```
1. Student Submits Enrollment
   POST /api/public/enroll
   ↓
2. Sales Activates Student
   POST /api/sales/enrollments/:id/activate
   → Account created
   → Password generated
   → Credentials sent via email
   ↓
3. Student Logs In
   POST /api/auth/login
   {
     "email": "student@example.com",
     "password": "received_password"
   }
   ↓
4. System Validates
   - Checks email exists
   - Verifies password
   - Checks role is "student"
   - Checks account is active
   ↓
5. Returns Tokens
   {
     "accessToken": "...",
     "refreshToken": "...",
     "user": {
       "role": "student",
       "profile": { ... }
     }
   }
   ↓
6. Student Uses Access Token
   Authorization: Bearer <access_token>
   ↓
7. Middleware Validates
   - Verifies token
   - Checks role is "student"
   - Allows access to student APIs
```

---

## 🎯 Key Features

### 1. Role-Based Access
- ✅ Only students can access `/api/student/*` endpoints
- ✅ System automatically enforces role restrictions
- ✅ Other roles cannot access student APIs

### 2. Enrollment Verification
- ✅ Student can only see enrolled courses
- ✅ Calendar and session access require enrollment
- ✅ System verifies enrollment status

### 3. Attendance Tracking
- ✅ Feedback submission = Attendance marked
- ✅ Automatic attendance on feedback
- ✅ Tracks present/absent status
- ✅ Calculates attendance percentage

### 4. Live Link Access
- ✅ Only after feedback submission
- ✅ Only for today's classes
- ✅ Only if mentor posted link
- ✅ Enrollment verification required

### 5. Course & Chapter Information
- ✅ See enrolled courses with chapters
- ✅ View complete curriculum
- ✅ Track course progress

---

## 📋 Complete API List

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/student/dashboard` | Dashboard overview | ✅ Student |
| GET | `/api/student/today-classes` | Today's classes | ✅ Student |
| GET | `/api/student/courses` | Enrolled courses with chapters | ✅ Student |
| GET | `/api/student/courses/:batch_id/calendar` | Course calendar | ✅ Student |
| POST | `/api/student/sessions/:session_id/submit-feedback` | Submit feedback & mark attendance | ✅ Student |
| GET | `/api/student/sessions/:session_id/live-link` | Get live class link | ✅ Student |
| GET | `/api/student/courses/:batch_id/attendance` | Attendance history | ✅ Student |

---

## 🧪 Testing Student Login

### Using Swagger UI

1. **Open Swagger:**
   ```
   http://localhost:5000/api-docs
   ```

2. **Login:**
   - Find `POST /api/auth/login`
   - Enter student email and password
   - Get access token

3. **Authorize:**
   - Click "Authorize" button
   - Enter: `Bearer <your_access_token>`
   - Click "Authorize"

4. **Test Student APIs:**
   - Find "Student" section
   - Try any endpoint with "Try it out"

### Using cURL

```bash
# 1. Login
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "student@example.com",
    "password": "password123"
  }'

# 2. Get dashboard
curl -X GET http://localhost:5000/api/student/dashboard \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"

# 3. Get enrolled courses
curl -X GET http://localhost:5000/api/student/courses \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

---

## 🔑 Important Notes

1. **Account Activation:**
   - Student account is created when sales activates enrollment
   - Password is auto-generated and sent via email
   - Student should change password after first login

2. **Enrollment Required:**
   - Student must be enrolled in a batch to access its calendar/sessions
   - Only confirmed enrollments are accessible

3. **Feedback Submission:**
   - Feedback submission automatically marks attendance
   - Can only submit feedback for today's classes
   - New students (enrolled within 7 days) need "joining process" feedback

4. **Live Link Access:**
   - Available only after submitting feedback
   - Only for today's classes
   - Mentor must post the link first

5. **Attendance:**
   - Automatically tracked when feedback is submitted
   - Can view attendance history per batch
   - Statistics include present/absent counts and percentages

---

## 📚 Related Documentation

- **Common Courses API:** `COMMON_COURSES_API.md` - View all courses (authenticated)
- **Course System Guide:** `COURSE_SYSTEM_GUIDE.md`
- **Swagger UI:** http://localhost:5000/api-docs

---

*Student login uses the same authentication system as all other roles, with role-based access control for student-specific APIs.*

