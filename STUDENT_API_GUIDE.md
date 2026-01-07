# 📚 Student Login & API Guide

## 🔐 Student Login

### Login Endpoint
```
POST /api/auth/login
```

### Request Body
```json
{
  "email": "student@example.com",
  "password": "your_password"
}
```

### Success Response (200)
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
        "full_name": "John Doe",
        "phone": "1234567890",
        "date_of_birth": "2000-01-01",
        "address": "123 Main St",
        "created_at": "2024-01-01T00:00:00.000Z"
      }
    }
  }
}
```

### Error Responses

**Invalid Credentials (401)**
```json
{
  "success": false,
  "message": "Invalid email or password"
}
```

**Account Not Active (401)**
```json
{
  "success": false,
  "message": "Account is not active. Please contact support."
}
```

**Rate Limit Exceeded (429)**
```json
{
  "success": false,
  "message": "Too many login attempts, please try again after 15 minutes"
}
```

### Using the Access Token

After login, include the access token in all subsequent requests:

```
Authorization: Bearer <access_token>
```

---

## 📡 Student API Endpoints

All student endpoints require authentication and student role.

**Base URL:** `/api/student`

**Authentication:** Bearer token required in header

---

### 1. Dashboard Overview

Get student dashboard statistics and overview.

**Endpoint:**
```
GET /api/student/dashboard
```

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "total_courses": 2,
    "total_classes": 45,
    "attended_classes": 38,
    "attendance_percentage": "84.44",
    "classes_today": 2,
    "upcoming_classes": [
      {
        "session_id": 10,
        "session_date": "2024-01-08",
        "session_time": "10:00:00",
        "topic": "Advanced JavaScript",
        "course_name": "Full Stack Development",
        "batch_name": "FSD Batch 1"
      }
    ]
  }
}
```

---

### 2. Today's Classes

Get all classes scheduled for today across all enrolled batches.

**Endpoint:**
```
GET /api/student/today-classes
```

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response (200):**
```json
{
  "success": true,
  "data": [
    {
      "session_id": 5,
      "session_date": "2024-01-06",
      "session_time": "10:00:00",
      "topic": "React Basics",
      "description": "Introduction to React components",
      "live_link": "https://meet.google.com/abc-def-ghi",
      "course_name": "Full Stack Development",
      "batch_name": "FSD Batch 1",
      "attendance_id": 12,
      "feedback_submitted": true
    }
  ]
}
```

---

### 3. Get Enrolled Courses

Get all courses the student is enrolled in.

**Endpoint:**
```
GET /api/student/courses
```

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response (200):**
```json
{
  "success": true,
  "data": [
    {
      "enrollment_id": 1,
      "enrollment_date": "2024-01-01T00:00:00.000Z",
      "confirmation_date": "2024-01-02T00:00:00.000Z",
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
      "max_students": 30,
      "total_sessions": 48,
      "attended_sessions": 38,
      "sessions_so_far": 40
    }
  ]
}
```

---

### 4. Get Course Calendar

Get all class sessions for a specific batch with attendance status.

**Endpoint:**
```
GET /api/student/courses/:batch_id/calendar
```

**Parameters:**
- `batch_id` (path) - Batch ID

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response (200):**
```json
{
  "success": true,
  "data": [
    {
      "session_id": 1,
      "session_date": "2024-01-15",
      "session_time": "10:00:00",
      "topic": "Introduction to Web Development",
      "description": "Overview of web technologies",
      "is_completed": true,
      "live_link": "https://meet.google.com/abc-def-ghi",
      "attendance_id": 1,
      "feedback_previous_class": "Great session!",
      "feedback_joining_process": null,
      "submitted_at": "2024-01-15T10:05:00.000Z",
      "has_submitted_feedback": true,
      "session_status": "past"
    },
    {
      "session_id": 2,
      "session_date": "2024-01-16",
      "session_time": "10:00:00",
      "topic": "HTML & CSS Basics",
      "description": "Learning HTML structure and CSS styling",
      "is_completed": false,
      "live_link": null,
      "attendance_id": null,
      "feedback_previous_class": null,
      "feedback_joining_process": null,
      "submitted_at": null,
      "has_submitted_feedback": false,
      "session_status": "upcoming"
    },
    {
      "session_id": 3,
      "session_date": "2024-01-06",
      "session_time": "10:00:00",
      "topic": "JavaScript Fundamentals",
      "description": "Variables, functions, and control flow",
      "is_completed": false,
      "live_link": "https://meet.google.com/xyz-123-456",
      "attendance_id": null,
      "feedback_previous_class": null,
      "feedback_joining_process": null,
      "submitted_at": null,
      "has_submitted_feedback": false,
      "session_status": "today"
    }
  ]
}
```

**Error Response (403):**
```json
{
  "success": false,
  "message": "You are not enrolled in this batch"
}
```

---

### 5. Submit Feedback & Get Live Link

Submit feedback for today's class and get the live class link. This also marks attendance.

**Endpoint:**
```
POST /api/student/sessions/:session_id/submit-feedback
```

**Parameters:**
- `session_id` (path) - Session ID

**Headers:**
```
Authorization: Bearer <access_token>
Content-Type: application/json
```

**Request Body:**

For regular students:
```json
{
  "feedback_previous_class": "The previous class was very helpful. I understood the concepts clearly."
}
```

For new students (enrolled within 7 days):
```json
{
  "feedback_joining_process": "The enrollment process was smooth. Looking forward to learning!"
}
```

**Response (200) - With Live Link:**
```json
{
  "success": true,
  "message": "Feedback submitted successfully! Attendance marked. Here is your live class link.",
  "data": {
    "attendance_marked": true,
    "live_link": "https://meet.google.com/abc-def-ghi",
    "session_date": "2024-01-06",
    "session_time": "10:00:00",
    "topic": "JavaScript Fundamentals",
    "description": "Variables, functions, and control flow"
  }
}
```

**Response (200) - Live Link Not Available Yet:**
```json
{
  "success": true,
  "message": "Feedback submitted successfully! Attendance marked. Live link will be available once mentor posts it.",
  "data": {
    "attendance_marked": true,
    "live_link": null,
    "session_date": "2024-01-06",
    "topic": "JavaScript Fundamentals"
  }
}
```

**Response (200) - Already Submitted:**
```json
{
  "success": true,
  "message": "You have already submitted feedback for this class",
  "data": {
    "live_link": "https://meet.google.com/abc-def-ghi",
    "session_date": "2024-01-06",
    "topic": "JavaScript Fundamentals"
  }
}
```

**Error Responses:**

**Not Enrolled (403):**
```json
{
  "success": false,
  "message": "You are not enrolled in this batch"
}
```

**Not Today's Class (400):**
```json
{
  "success": false,
  "message": "You can only submit feedback and access live link for today's class"
}
```

**Missing Feedback (400):**
```json
{
  "success": false,
  "message": "Please provide feedback about the previous class"
}
```

**New Student Missing Feedback (400):**
```json
{
  "success": false,
  "message": "As a new student, please provide feedback about the joining process"
}
```

---

### 6. Get Live Class Link

Get the live class link for a session (if feedback already submitted).

**Endpoint:**
```
GET /api/student/sessions/:session_id/live-link
```

**Parameters:**
- `session_id` (path) - Session ID

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "session_id": 5,
    "session_date": "2024-01-06",
    "session_time": "10:00:00",
    "topic": "React Basics",
    "description": "Introduction to React components",
    "live_link": "https://meet.google.com/abc-def-ghi"
  }
}
```

**Error Responses:**

**Feedback Not Submitted (403):**
```json
{
  "success": false,
  "message": "Please submit feedback first to access the live class link"
}
```

**Live Link Not Available (200):**
```json
{
  "success": false,
  "message": "Live link not yet posted by mentor. Please check back later."
}
```

---

### 7. Get Attendance History

Get attendance history for a specific batch with statistics.

**Endpoint:**
```
GET /api/student/courses/:batch_id/attendance
```

**Parameters:**
- `batch_id` (path) - Batch ID

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "attendance": [
      {
        "session_id": 1,
        "session_date": "2024-01-15",
        "session_time": "10:00:00",
        "topic": "Introduction to Web Development",
        "feedback_previous_class": "Great session!",
        "feedback_joining_process": null,
        "submitted_at": "2024-01-15T10:05:00.000Z",
        "status": "present"
      },
      {
        "session_id": 2,
        "session_date": "2024-01-16",
        "session_time": "10:00:00",
        "topic": "HTML & CSS Basics",
        "feedback_previous_class": null,
        "feedback_joining_process": null,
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

## 🔄 Token Management

### Refresh Access Token

When access token expires, use refresh token to get a new one.

**Endpoint:**
```
POST /api/auth/refresh-token
```

**Request Body:**
```json
{
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Response (200):**
```json
{
  "success": true,
  "message": "Token refreshed successfully",
  "data": {
    "accessToken": "new_access_token_here",
    "user": {
      "userId": 1,
      "email": "student@example.com",
      "role": "student",
      "profile": { ... }
    }
  }
}
```

### Logout

**Endpoint:**
```
POST /api/auth/logout
```

**Headers:**
```
Authorization: Bearer <access_token>
```

**Request Body:**
```json
{
  "refreshToken": "refresh_token_here"
}
```

**Response (200):**
```json
{
  "success": true,
  "message": "Logout successful"
}
```

---

## 📋 Complete Student Flow Example

### Step 1: Login
```bash
POST http://localhost:5000/api/auth/login
Content-Type: application/json

{
  "email": "student@example.com",
  "password": "password123"
}
```

### Step 2: Get Dashboard
```bash
GET http://localhost:5000/api/student/dashboard
Authorization: Bearer <access_token>
```

### Step 3: Get Today's Classes
```bash
GET http://localhost:5000/api/student/today-classes
Authorization: Bearer <access_token>
```

### Step 4: Submit Feedback for Today's Class
```bash
POST http://localhost:5000/api/student/sessions/5/submit-feedback
Authorization: Bearer <access_token>
Content-Type: application/json

{
  "feedback_previous_class": "Great session! Very informative."
}
```

### Step 5: Get Course Calendar
```bash
GET http://localhost:5000/api/student/courses/1/calendar
Authorization: Bearer <access_token>
```

### Step 6: Get Attendance History
```bash
GET http://localhost:5000/api/student/courses/1/attendance
Authorization: Bearer <access_token>
```

---

## 🔒 Security Notes

1. **Rate Limiting**: Login endpoint is rate-limited (5 attempts per 15 minutes)
2. **Token Expiration**: Access tokens expire in 7 days (configurable)
3. **Refresh Tokens**: Valid for 30 days, stored in database
4. **Role Verification**: All student endpoints verify the user has "student" role
5. **Enrollment Check**: Calendar and session endpoints verify student enrollment

---

## 📝 Important Notes

1. **Feedback Submission = Attendance**: Submitting feedback automatically marks attendance
2. **Today's Classes Only**: Feedback can only be submitted for today's classes
3. **New Students**: Students enrolled within 7 days must provide "joining process" feedback
4. **Live Link Access**: Live link is only available after submitting feedback
5. **Enrollment Required**: Student must be enrolled in a batch to access its calendar/sessions

---

## 🐛 Common Errors

| Error | Status | Solution |
|-------|--------|----------|
| Invalid credentials | 401 | Check email/password |
| Account not active | 401 | Contact support to activate account |
| Not enrolled in batch | 403 | Verify enrollment status |
| Can only submit for today | 400 | Wait for class day |
| Feedback already submitted | 200 | Use get live link endpoint |
| Token expired | 401 | Use refresh token endpoint |

---

## 📚 Additional Resources

- **API Documentation**: http://localhost:5000/api-docs
- **Health Check**: http://localhost:5000/health
- **Profile**: `GET /api/auth/profile` - Get student profile

---

*Last Updated: 2024*

