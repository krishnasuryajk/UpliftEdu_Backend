# 🎓 Mentor Session Creation & Student Notifications Guide

## Overview

This guide explains the new features for mentors to create class sessions with live links and how students receive notifications when they login.

---

## 🆕 New Features

### 1. **Mentor Session Creation API**
Mentors can now create class sessions for their assigned batches with optional live links.

### 2. **Student Notifications System**
Students receive in-app notifications when:
- A new class session is created
- A live link is posted for a class

### 3. **Notification Management**
Students can view, mark as read, and manage their notifications.

---

## 📋 Database Migration Required

**Important:** Run this migration before using the new features:

```sql
-- Run this migration file
database/migrations/004_create_notifications_table.sql
```

This creates the `notifications` table to store in-app notifications.

---

## 🔧 Mentor APIs

### 1. Create Class Session

**Endpoint:** `POST /api/mentor/batches/:batch_id/sessions`

**Description:** Create a new class session for an assigned batch. All enrolled students will receive notifications.

**Request:**
```json
{
  "session_date": "2024-01-20",
  "session_time": "10:00:00",
  "topic": "JavaScript Basics",
  "description": "Variables, functions, and control flow",
  "live_link": "https://meet.google.com/abc-def-ghi"  // Optional
}
```

**Response:**
```json
{
  "success": true,
  "message": "Class session created successfully. Students have been notified.",
  "data": {
    "session": {
      "session_id": 1,
      "batch_id": 1,
      "mentor_id": 1,
      "session_date": "2024-01-20",
      "session_time": "10:00:00",
      "topic": "JavaScript Basics",
      "description": "Variables, functions, and control flow",
      "live_link": "https://meet.google.com/abc-def-ghi"
    },
    "students_notified": 25
  }
}
```

**Validation Rules:**
- `session_date`: Required, must be valid date (YYYY-MM-DD), cannot be in the past
- `session_time`: Required, must be in HH:MM:SS format
- `topic`: Required, 3-255 characters
- `description`: Optional, max 1000 characters
- `live_link`: Optional, must be valid URL if provided

**What Happens:**
1. ✅ Session is created in database
2. ✅ If `live_link` is provided, it's saved with the session
3. ✅ All enrolled students receive notifications
4. ✅ Activity is logged

---

### 2. Submit Feedback & Post Live Link (Updated)

**Endpoint:** `POST /api/mentor/sessions/:session_id/submit-feedback`

**Description:** Submit feedback and post live link for today's class. Students receive notifications when live link is posted.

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
  "message": "Feedback submitted and live link posted successfully! Students have been notified. Mentor attendance marked.",
  "data": {
    "session_id": 1,
    "live_link": "https://meet.google.com/abc-def-ghi",
    "session_date": "2024-01-20",
    "session_time": "10:00:00",
    "topic": "JavaScript Basics",
    "mentor_attendance_marked": true,
    "students_ready": 20,
    "students_notified": 25
  }
}
```

**What Happens:**
1. ✅ Mentor attendance is marked
2. ✅ Live link is saved to session
3. ✅ All enrolled students receive notifications about the live link
4. ✅ Activity is logged

---

## 👨‍🎓 Student APIs

### 1. Get Notifications

**Endpoint:** `GET /api/student/notifications`

**Description:** Get all notifications for the student.

**Query Parameters:**
- `include_read` (boolean, default: false): Include read notifications
- `limit` (integer, default: 50): Maximum number of notifications

**Response:**
```json
{
  "success": true,
  "data": {
    "notifications": [
      {
        "notification_id": 1,
        "title": "New Class Session Scheduled",
        "message": "A new class \"JavaScript Basics\" has been scheduled for 2024-01-20 at 10:00:00 for Full Stack Development - FSD Batch 1.",
        "type": "session_created",
        "entity_type": "class_session",
        "entity_id": 1,
        "is_read": false,
        "created_at": "2024-01-19T10:00:00Z"
      },
      {
        "notification_id": 2,
        "title": "Live Class Link Posted",
        "message": "Live link for class \"JavaScript Basics\" on 2024-01-20 at 10:00:00 is now available: https://meet.google.com/abc-def-ghi",
        "type": "live_link_posted",
        "entity_type": "class_session",
        "entity_id": 1,
        "is_read": false,
        "created_at": "2024-01-20T09:00:00Z"
      }
    ],
    "unread_count": 2,
    "total": 2
  }
}
```

---

### 2. Mark Notification as Read

**Endpoint:** `PUT /api/student/notifications/:notification_id/read`

**Description:** Mark a specific notification as read.

**Response:**
```json
{
  "success": true,
  "message": "Notification marked as read",
  "data": {
    "notification_id": 1,
    "is_read": true,
    "read_at": "2024-01-20T10:30:00Z"
  }
}
```

---

### 3. Mark All Notifications as Read

**Endpoint:** `PUT /api/student/notifications/read-all`

**Description:** Mark all unread notifications as read.

**Response:**
```json
{
  "success": true,
  "message": "Marked 5 notifications as read",
  "data": {
    "marked_count": 5
  }
}
```

---

## 🔐 Login Response (Updated)

When students login, they now receive their unread notification count:

**Endpoint:** `POST /api/auth/login`

**Response (for students):**
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "accessToken": "...",
    "refreshToken": "...",
    "user": {
      "userId": 1,
      "email": "student@example.com",
      "role": "student",
      "profile": { ... }
    },
    "unread_notifications": 3
  }
}
```

**Frontend Integration:**
- Display notification badge with count
- Show notification icon in header
- Redirect to notifications page if count > 0

---

## 🔄 Complete Workflow

### Mentor Workflow

1. **Create Session**
   ```
   POST /api/mentor/batches/1/sessions
   {
     "session_date": "2024-01-20",
     "session_time": "10:00:00",
     "topic": "JavaScript Basics",
     "live_link": "https://meet.google.com/abc-def-ghi"
   }
   ```
   → Students receive notifications ✅

2. **Or Post Live Link Later**
   ```
   POST /api/mentor/sessions/1/submit-feedback
   {
     "live_link": "https://meet.google.com/abc-def-ghi",
     "feedback": "Great session!"
   }
   ```
   → Students receive notifications ✅

### Student Workflow

1. **Login**
   ```
   POST /api/auth/login
   ```
   → Receives `unread_notifications: 3` ✅

2. **View Notifications**
   ```
   GET /api/student/notifications
   ```
   → See all notifications ✅

3. **Mark as Read**
   ```
   PUT /api/student/notifications/1/read
   ```
   → Notification marked as read ✅

4. **Join Class**
   → Use live link from notification ✅

---

## 📊 Notification Types

| Type | Description | When Created |
|------|-------------|--------------|
| `session_created` | New class session scheduled | When mentor creates session |
| `live_link_posted` | Live link posted for class | When mentor posts live link |
| `info` | General information | Manual/admin created |
| `warning` | Warning notification | System/admin created |
| `success` | Success notification | System/admin created |
| `error` | Error notification | System/admin created |

---

## 🔒 Security & Permissions

- ✅ Only mentors assigned to a batch can create sessions for it
- ✅ Only enrolled students receive notifications
- ✅ Students can only view their own notifications
- ✅ All endpoints require authentication
- ✅ Role-based access control enforced

---

## 📝 Swagger Documentation

All endpoints are documented in Swagger UI:

```
http://localhost:5000/api-docs
```

Look for:
- **Mentor** section: `POST /api/mentor/batches/{batch_id}/sessions`
- **Student** section: Notification endpoints

---

## 🚀 Setup Instructions

1. **Run Migration**
   ```bash
   # Connect to PostgreSQL and run:
   psql -U your_user -d your_database -f database/migrations/004_create_notifications_table.sql
   ```

2. **Restart Server**
   ```bash
   npm run dev
   ```

3. **Test Endpoints**
   - Use Swagger UI to test
   - Or use Postman/curl

---

## 💡 Best Practices

1. **For Mentors:**
   - Create sessions in advance
   - Post live links before class starts
   - Include clear topic descriptions

2. **For Students:**
   - Check notifications regularly
   - Mark notifications as read after viewing
   - Use live links from notifications

3. **For Frontend:**
   - Show notification badge with count
   - Auto-refresh notification count on login
   - Provide easy access to notifications page
   - Show notification toast when new ones arrive

---

## 🐛 Troubleshooting

**Issue:** Notifications not appearing
- ✅ Check if migration was run
- ✅ Verify students are enrolled and active
- ✅ Check database connection

**Issue:** Cannot create session
- ✅ Verify mentor is assigned to batch
- ✅ Check session date is not in past
- ✅ Validate all required fields

**Issue:** Login doesn't show notification count
- ✅ Check if user role is 'student'
- ✅ Verify Notification model is working
- ✅ Check database queries

---

## 📚 Related Documentation

- `MENTOR_LOGIN_GUIDE.md` - Complete mentor guide
- `STUDENT_LOGIN_GUIDE.md` - Complete student guide
- `COURSE_SYSTEM_GUIDE.md` - Course system overview

---

## ✅ Summary

✅ Mentors can create sessions with live links  
✅ Students receive notifications automatically  
✅ Students see notification count on login  
✅ Students can manage their notifications  
✅ All endpoints are documented in Swagger  
✅ Security and permissions enforced  

**Ready to use!** 🎉

