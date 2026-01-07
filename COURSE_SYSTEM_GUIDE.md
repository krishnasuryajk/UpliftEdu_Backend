# 📚 Course System - Complete Guide

## 🏗️ Course System Architecture

The course system follows a hierarchical structure:

```
Course (Template)
    ↓
Batch (Instance of Course with Schedule)
    ↓
Enrollment (Student joins Batch)
    ↓
Class Sessions (Scheduled Classes)
    ↓
Attendance (Student participation)
```

---

## 📊 Database Structure

### 1. **Courses Table** (Course Template)
- `course_id` - Unique identifier
- `course_name` - Name of the course
- `course_code` - Course code (e.g., "FSD001")
- `description` - Course description
- `duration_weeks` - Duration in weeks
- `price` - Course price
- `is_active` - Whether course is active

### 2. **Batches Table** (Course Instance)
- `batch_id` - Unique identifier
- `course_id` - Reference to course
- `batch_name` - Batch name (e.g., "FSD Batch 1")
- `start_date` - Batch start date
- `end_date` - Batch end date
- `max_students` - Maximum students allowed
- `is_active` - Whether batch is active

### 3. **Enrollments Table** (Student Enrollment)
- `enrollment_id` - Unique identifier
- `student_id` - Reference to student
- `course_id` - Reference to course
- `batch_id` - Reference to batch (assigned after payment)
- `enrollment_status` - Status: pending, contacted, in_process, payment_pending, confirmed, rejected
- `payment_status` - unpaid, partial, paid, refunded
- `amount_paid` - Payment amount
- `enrollment_date` - When enrollment was submitted
- `confirmation_date` - When enrollment was confirmed

### 4. **Class Sessions Table** (Scheduled Classes)
- `session_id` - Unique identifier
- `batch_id` - Reference to batch
- `mentor_id` - Assigned mentor
- `session_date` - Class date
- `session_time` - Class time
- `topic` - Session topic
- `description` - Session description
- `live_link` - Live class link (posted by mentor)
- `is_completed` - Whether session is completed

### 5. **Student Attendance Table** (Attendance Tracking)
- `attendance_id` - Unique identifier
- `student_id` - Reference to student
- `session_id` - Reference to class session
- `feedback_previous_class` - Feedback about previous class
- `feedback_joining_process` - Feedback for new students
- `submitted_at` - When feedback was submitted

---

## 🔄 Complete Course Flow

### Phase 1: Course Creation (Admin)

#### Step 1: Admin Creates Course
**Endpoint:** `POST /api/admin/courses`

**Request:**
```json
{
  "course_name": "Full Stack Development",
  "course_code": "FSD001",
  "description": "Complete full stack development course covering frontend and backend",
  "duration_weeks": 12,
  "price": 50000
}
```

**What Happens:**
- Course is created in `courses` table
- Course is set as active
- Course becomes available for enrollment

#### Step 2: Admin Creates Batch
**Endpoint:** `POST /api/admin/batches`

**Request:**
```json
{
  "course_id": 1,
  "batch_name": "FSD Batch 1",
  "start_date": "2024-01-15",
  "end_date": "2024-04-15",
  "max_students": 30
}
```

**What Happens:**
- Batch is created for the course
- Batch has specific start/end dates
- Maximum students limit is set

#### Step 3: Admin Assigns Mentor
**Endpoint:** `POST /api/admin/assign-mentor`

**Request:**
```json
{
  "mentor_id": 1,
  "batch_id": 1
}
```

**What Happens:**
- Mentor is assigned to the batch
- Mentor can create class sessions for this batch

---

### Phase 2: Student Enrollment (Public)

#### Step 1: Student Views Courses
**Endpoint:** `GET /api/public/courses`

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "course_id": 1,
      "course_name": "Full Stack Development",
      "course_code": "FSD001",
      "description": "Complete full stack development course",
      "duration_weeks": 12,
      "price": 50000,
      "available_batches": 2
    }
  ]
}
```

#### Step 2: Student Views Course Details
**Endpoint:** `GET /api/public/courses/:course_id`

**Response:**
```json
{
  "success": true,
  "data": {
    "course": {
      "course_id": 1,
      "course_name": "Full Stack Development",
      "course_code": "FSD001",
      "description": "Complete full stack development course",
      "duration_weeks": 12,
      "price": 50000
    },
    "upcoming_batches": [
      {
        "batch_id": 1,
        "batch_name": "FSD Batch 1",
        "start_date": "2024-01-15",
        "end_date": "2024-04-15",
        "max_students": 30,
        "enrolled_students": 15
      }
    ]
  }
}
```

#### Step 3: Student Submits Enrollment
**Endpoint:** `POST /api/public/enroll`

**Request:**
```json
{
  "full_name": "John Doe",
  "email": "john@example.com",
  "phone": "1234567890",
  "course_id": 1,
  "date_of_birth": "2000-01-01",
  "address": "123 Main St"
}
```

**What Happens:**
1. System checks if user exists:
   - If new: Creates user account (inactive) + student profile
   - If exists: Uses existing student profile
2. Creates enrollment with status: `pending`
3. Sends confirmation email to student
4. Enrollment appears in sales dashboard

**Response:**
```json
{
  "success": true,
  "message": "Enrollment submitted successfully! Our team will contact you soon.",
  "data": {
    "enrollment_id": 1
  }
}
```

---

### Phase 3: Sales Team Processing

#### Step 1: Sales Views Enrollments
**Endpoint:** `GET /api/sales/enrollments`

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "enrollment_id": 1,
      "enrollment_status": "pending",
      "student_name": "John Doe",
      "student_email": "john@example.com",
      "course_name": "Full Stack Development",
      "enrollment_date": "2024-01-01T00:00:00.000Z"
    }
  ]
}
```

#### Step 2: Sales Updates Enrollment Status
**Endpoint:** `PUT /api/sales/enrollments/:id/status`

**Request:**
```json
{
  "enrollment_status": "contacted",
  "notes": "Called student, interested in joining"
}
```

**Status Flow:**
```
pending → contacted → in_process → payment_pending → confirmed
                                    ↓
                                 rejected
```

#### Step 3: Sales Activates Student (After Payment)
**Endpoint:** `POST /api/sales/enrollments/:id/activate`

**Request:**
```json
{
  "amount_paid": 50000,
  "batch_id": 1
}
```

**What Happens:**
1. Updates enrollment status to `confirmed`
2. Sets payment status to `paid`
3. Assigns student to specific batch
4. Activates user account (sets `is_active = true`)
5. Generates password and sends credentials email
6. Student can now login

**Response:**
```json
{
  "success": true,
  "message": "Student activated successfully",
  "data": {
    "enrollment": { ... },
    "credentials_sent": true
  }
}
```

---

### Phase 4: Class Sessions (Mentor)

#### Step 1: Mentor Creates Class Session
**Endpoint:** `POST /api/mentor/batches/:batch_id/sessions`

**Request:**
```json
{
  "session_date": "2024-01-15",
  "session_time": "10:00:00",
  "topic": "Introduction to Web Development",
  "description": "Overview of web technologies and tools"
}
```

**What Happens:**
- Class session is created for the batch
- All enrolled students can see this session
- Session appears in student calendar

#### Step 2: Mentor Posts Live Link
**Endpoint:** `PUT /api/mentor/sessions/:session_id/live-link`

**Request:**
```json
{
  "live_link": "https://meet.google.com/abc-def-ghi"
}
```

**What Happens:**
- Live link is added to session
- Students who submitted feedback can access the link

---

### Phase 5: Student Participation

#### Step 1: Student Views Enrolled Courses
**Endpoint:** `GET /api/student/courses`

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "course_id": 1,
      "course_name": "Full Stack Development",
      "batch_id": 1,
      "batch_name": "FSD Batch 1",
      "total_sessions": 48,
      "attended_sessions": 35,
      "sessions_so_far": 40
    }
  ]
}
```

#### Step 2: Student Views Course Calendar
**Endpoint:** `GET /api/student/courses/:batch_id/calendar`

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "session_id": 1,
      "session_date": "2024-01-15",
      "session_time": "10:00:00",
      "topic": "Introduction to Web Development",
      "session_status": "past",
      "has_submitted_feedback": true
    },
    {
      "session_id": 2,
      "session_date": "2024-01-06",
      "session_time": "10:00:00",
      "topic": "JavaScript Fundamentals",
      "session_status": "today",
      "has_submitted_feedback": false
    }
  ]
}
```

#### Step 3: Student Submits Feedback (Marks Attendance)
**Endpoint:** `POST /api/student/sessions/:session_id/submit-feedback`

**Request:**
```json
{
  "feedback_previous_class": "Great session! Very informative."
}
```

**What Happens:**
1. Checks if session is for today
2. Verifies student is enrolled in batch
3. Creates attendance record
4. Returns live class link (if available)
5. Attendance is automatically marked

**Response:**
```json
{
  "success": true,
  "message": "Feedback submitted successfully! Attendance marked.",
  "data": {
    "attendance_marked": true,
    "live_link": "https://meet.google.com/abc-def-ghi",
    "session_date": "2024-01-06",
    "topic": "JavaScript Fundamentals"
  }
}
```

#### Step 4: Student Views Attendance History
**Endpoint:** `GET /api/student/courses/:batch_id/attendance`

**Response:**
```json
{
  "success": true,
  "data": {
    "attendance": [
      {
        "session_id": 1,
        "session_date": "2024-01-15",
        "topic": "Introduction to Web Development",
        "status": "present"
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

## 🔑 Key Concepts

### 1. **Course vs Batch**

**Course:**
- Template/blueprint
- Defines what will be taught
- Has price, duration, description
- Can have multiple batches

**Batch:**
- Instance of a course
- Has specific schedule (start/end dates)
- Has maximum students limit
- Students enroll in batches, not courses directly

**Example:**
```
Course: "Full Stack Development"
├── Batch 1: Jan 15 - Apr 15 (30 students)
├── Batch 2: Feb 15 - May 15 (30 students)
└── Batch 3: Mar 15 - Jun 15 (30 students)
```

### 2. **Enrollment Status Flow**

```
pending (Initial)
    ↓
contacted (Sales contacted student)
    ↓
in_process (Student interested)
    ↓
payment_pending (Waiting for payment)
    ↓
confirmed (Payment received, student activated)
    OR
rejected (Not interested/rejected)
```

### 3. **Attendance Mechanism**

**How Attendance Works:**
1. Mentor creates class session for a date
2. On that date, student submits feedback
3. Feedback submission = Attendance marked
4. Student gets live class link after feedback
5. System tracks attendance automatically

**New Students (enrolled within 7 days):**
- Must provide "joining process" feedback
- Regular students provide "previous class" feedback

### 4. **Live Link Access**

**Flow:**
1. Mentor creates session (no live link yet)
2. Student submits feedback → Attendance marked
3. Mentor posts live link
4. Student can access live link (already submitted feedback)

**Security:**
- Only enrolled students can access
- Only for today's classes
- Must submit feedback first

---

## 📋 API Endpoints Summary

### Public (No Auth Required)
- `GET /api/public/courses` - List active courses
- `GET /api/public/courses/:course_id` - Course details with batches
- `POST /api/public/enroll` - Submit enrollment

### Admin (Admin Only)
- `POST /api/admin/courses` - Create course
- `GET /api/admin/courses` - List all courses
- `POST /api/admin/batches` - Create batch
- `GET /api/admin/batches` - List all batches
- `POST /api/admin/assign-mentor` - Assign mentor to batch

### Sales (Sales Only)
- `GET /api/sales/enrollments` - List enrollments
- `PUT /api/sales/enrollments/:id/status` - Update enrollment status
- `POST /api/sales/enrollments/:id/activate` - Activate student

### Mentor (Mentor Only)
- `POST /api/mentor/batches/:batch_id/sessions` - Create class session
- `PUT /api/mentor/sessions/:session_id/live-link` - Post live link

### Student (Student Only)
- `GET /api/student/courses` - Get enrolled courses
- `GET /api/student/courses/:batch_id/calendar` - Get course calendar
- `POST /api/student/sessions/:session_id/submit-feedback` - Submit feedback
- `GET /api/student/courses/:batch_id/attendance` - Get attendance history

---

## 🔄 Complete Example Flow

### Scenario: New Student Enrolls in Course

1. **Admin Creates Course**
   ```
   POST /api/admin/courses
   → Course "Full Stack Development" created
   ```

2. **Admin Creates Batch**
   ```
   POST /api/admin/batches
   → Batch "FSD Batch 1" created (Jan 15 - Apr 15)
   ```

3. **Admin Assigns Mentor**
   ```
   POST /api/admin/assign-mentor
   → Mentor assigned to batch
   ```

4. **Student Views Courses**
   ```
   GET /api/public/courses
   → Sees "Full Stack Development" course
   ```

5. **Student Views Course Details**
   ```
   GET /api/public/courses/1
   → Sees course details and upcoming batches
   ```

6. **Student Submits Enrollment**
   ```
   POST /api/public/enroll
   → Enrollment created (status: pending)
   → Email sent to student
   ```

7. **Sales Reviews Enrollment**
   ```
   GET /api/sales/enrollments
   → Sees new enrollment
   ```

8. **Sales Updates Status**
   ```
   PUT /api/sales/enrollments/1/status
   → Status: contacted → in_process → payment_pending
   ```

9. **Sales Activates Student (After Payment)**
   ```
   POST /api/sales/enrollments/1/activate
   → Status: confirmed
   → Student account activated
   → Credentials sent via email
   ```

10. **Student Logs In**
    ```
    POST /api/auth/login
    → Gets access token
    ```

11. **Mentor Creates Class Session**
    ```
    POST /api/mentor/batches/1/sessions
    → Session created for Jan 15
    ```

12. **Student Views Calendar**
    ```
    GET /api/student/courses/1/calendar
    → Sees upcoming session
    ```

13. **On Class Day - Student Submits Feedback**
    ```
    POST /api/student/sessions/1/submit-feedback
    → Attendance marked
    → Gets live link (if mentor posted)
    ```

14. **Mentor Posts Live Link**
    ```
    PUT /api/mentor/sessions/1/live-link
    → Live link available
    ```

15. **Student Accesses Live Link**
    ```
    GET /api/student/sessions/1/live-link
    → Gets live class link
    ```

---

## 💡 Important Features

### 1. **Course Activation**
- Courses can be active/inactive
- Only active courses appear in public listing
- Admin controls course visibility

### 2. **Batch Capacity**
- Each batch has `max_students` limit
- System tracks enrolled students
- Prevents over-enrollment

### 3. **Enrollment Validation**
- Prevents duplicate enrollments
- Checks if student already enrolled
- Validates course exists

### 4. **Attendance Tracking**
- Automatic attendance on feedback submission
- Tracks present/absent
- Calculates attendance percentage

### 5. **Session Management**
- Sessions linked to batches
- Mentor creates sessions
- Students see only their batch sessions

---

## 🗄️ Database Relationships

```
courses (1) ──→ (many) batches
batches (1) ──→ (many) enrollments
batches (1) ──→ (many) class_sessions
class_sessions (1) ──→ (many) student_attendance
students (1) ──→ (many) enrollments
enrollments (many) ──→ (1) courses
enrollments (many) ──→ (1) batches
```

---

## 📊 Data Flow Diagram

```
┌─────────┐
│  Admin  │
└────┬────┘
     │ Creates
     ↓
┌─────────┐
│ Course  │
└────┬────┘
     │ Has
     ↓
┌─────────┐
│ Batch   │
└────┬────┘
     │
     ├──→ Enrollments ←──┐
     │                    │
     └──→ Class Sessions  │
          │               │
          └──→ Attendance │
                          │
                    ┌──────┘
                    │
               ┌────▼────┐
               │ Student │
               └─────────┘
```

---

## 🎯 Key Takeaways

1. **Course** = Template (what will be taught)
2. **Batch** = Instance (when it will be taught)
3. **Enrollment** = Student's request to join
4. **Class Session** = Individual class in batch
5. **Attendance** = Marked via feedback submission
6. **Live Link** = Accessible after feedback submission

---

*This system allows flexible course management with multiple batches, proper enrollment workflow, and automated attendance tracking.*

