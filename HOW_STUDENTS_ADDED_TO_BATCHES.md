# 👨‍🎓 How Students Are Added to Batches

## 📋 Complete Enrollment Flow

This guide explains the complete process of how students are enrolled and assigned to batches.

---

## 🔄 Step-by-Step Process

### **Phase 1: Student Submits Enrollment (Public)**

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
1. ✅ System checks if user exists:
   - **If new:** Creates user account (inactive) + student profile
   - **If exists:** Uses existing student profile
2. ✅ Creates enrollment record with:
   - `student_id` - Links to student
   - `course_id` - Links to course
   - `batch_id` - **NULL** (not assigned yet)
   - `enrollment_status` - **'pending'**
   - `payment_status` - **'unpaid'**
3. ✅ Sends confirmation email to student
4. ✅ Enrollment appears in sales dashboard

**Database State:**
```sql
enrollments:
  enrollment_id: 1
  student_id: 1
  course_id: 1
  batch_id: NULL          -- ⚠️ Not assigned yet
  enrollment_status: 'pending'
  payment_status: 'unpaid'
```

---

### **Phase 2: Sales Team Processes Enrollment**

#### **Step 1: View Enrollments**

**Endpoint:** `GET /api/sales/enrollments`

Sales team can see all pending enrollments.

#### **Step 2: Update Status (Optional)**

**Endpoint:** `PUT /api/sales/enrollments/:id/status`

**Status Flow:**
```
pending → contacted → in_process → payment_pending → confirmed
                                    ↓
                                 rejected
```

#### **Step 3: Activate Student (Assign to Batch)**

**Endpoint:** `POST /api/sales/enrollments/:id/activate`

**This is where the student gets assigned to a batch!**

**Request:**
```json
{
  "amount_paid": 50000,
  "batch_id": 1
}
```

**What Happens:**
1. ✅ Updates enrollment:
   - `enrollment_status` → **'confirmed'**
   - `payment_status` → **'paid'**
   - `batch_id` → **1** (assigned to batch!)
   - `amount_paid` → 50000
   - `confirmation_date` → Current timestamp
2. ✅ Activates user account:
   - `users.is_active` → **true**
3. ✅ Generates random password
4. ✅ Sends credentials email to student
5. ✅ Student can now login

**Response:**
```json
{
  "success": true,
  "message": "Student activated successfully",
  "data": {
    "enrollment": {
      "enrollment_id": 1,
      "student_id": 1,
      "course_id": 1,
      "batch_id": 1,              // ✅ Now assigned!
      "enrollment_status": "confirmed",
      "payment_status": "paid",
      "amount_paid": 50000
    },
    "credentials_sent": true
  }
}
```

**Database State After Activation:**
```sql
enrollments:
  enrollment_id: 1
  student_id: 1
  course_id: 1
  batch_id: 1                    -- ✅ Assigned to Batch 1!
  enrollment_status: 'confirmed' -- ✅ Confirmed
  payment_status: 'paid'         -- ✅ Paid
  amount_paid: 50000
  confirmation_date: '2024-01-15'

users:
  user_id: 1
  email: 'john@example.com'
  is_active: true                -- ✅ Activated
  role: 'student'
```

---

## 🔍 Code Implementation

### **Activate Student Function**

```javascript
// src/controllers/salesController.js

static async activateStudent(req, res, next) {
  const client = await db.pool.connect();
  
  try {
    await client.query('BEGIN');

    const { enrollment_id } = req.params;
    const { amount_paid, batch_id } = req.body;

    // 1. Get enrollment details
    const enrollment = await client.query(
      `SELECT e.*, s.student_id, s.user_id, u.email, u.is_active
       FROM enrollments e
       JOIN students s ON e.student_id = s.student_id
       JOIN users u ON s.user_id = u.user_id
       WHERE e.enrollment_id = $1`,
      [enrollment_id]
    );

    // 2. Update enrollment with batch_id and payment
    await client.query(
      `UPDATE enrollments
       SET batch_id = $1,                    -- ✅ Assign to batch
           enrollment_status = 'confirmed',  -- ✅ Confirm enrollment
           payment_status = 'paid',
           amount_paid = $2,
           confirmation_date = CURRENT_TIMESTAMP
       WHERE enrollment_id = $3`,
      [batch_id, amount_paid, enrollment_id]
    );

    // 3. Activate user account
    await client.query(
      `UPDATE users
       SET is_active = true
       WHERE user_id = $1`,
      [enrollment.rows[0].user_id]
    );

    // 4. Generate password and send credentials
    const password = AuthService.generatePassword();
    const passwordHash = await AuthService.hashPassword(password);
    
    await client.query(
      `UPDATE users
       SET password_hash = $1
       WHERE user_id = $2`,
      [passwordHash, enrollment.rows[0].user_id]
    );

    // 5. Send email with credentials
    await AuthService.sendCredentialsEmail(
      enrollment.rows[0].email,
      password,
      'student'
    );

    await client.query('COMMIT');

    res.json({
      success: true,
      message: 'Student activated successfully',
      data: {
        enrollment: { ... },
        credentials_sent: true
      }
    });
  } catch (error) {
    await client.query('ROLLBACK');
    next(error);
  } finally {
    client.release();
  }
}
```

---

## 📊 Database Schema

### **Enrollments Table**

```sql
CREATE TABLE enrollments (
    enrollment_id SERIAL PRIMARY KEY,
    student_id INTEGER NOT NULL REFERENCES students(student_id),
    course_id INTEGER NOT NULL REFERENCES courses(course_id),
    batch_id INTEGER REFERENCES batches(batch_id),  -- ✅ Can be NULL initially
    enrollment_status VARCHAR(50) DEFAULT 'pending',
    payment_status VARCHAR(50) DEFAULT 'unpaid',
    amount_paid DECIMAL(10,2),
    enrollment_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    confirmation_date TIMESTAMP,                    -- ✅ Set when activated
    notes TEXT
);
```

**Key Points:**
- `batch_id` can be **NULL** initially (when enrollment is pending)
- `batch_id` is set when sales activates the student
- `enrollment_status` must be **'confirmed'** for student to access classes
- `confirmation_date` is set when student is activated

---

## 🔄 Complete Flow Diagram

```
1. Student Submits Enrollment
   POST /api/public/enroll
   ↓
   Enrollment Created:
   - batch_id: NULL
   - status: 'pending'
   - payment: 'unpaid'
   ↓

2. Sales Views Enrollment
   GET /api/sales/enrollments
   ↓
   Sees: John Doe - Full Stack Dev - Pending
   ↓

3. Sales Contacts Student
   PUT /api/sales/enrollments/1/status
   ↓
   Status: 'contacted'
   ↓

4. Student Makes Payment
   ↓

5. Sales Activates Student
   POST /api/sales/enrollments/1/activate
   {
     "amount_paid": 50000,
     "batch_id": 1          // ✅ Assigns to Batch 1
   }
   ↓
   Enrollment Updated:
   - batch_id: 1            // ✅ Now assigned!
   - status: 'confirmed'
   - payment: 'paid'
   ↓
   User Account Activated:
   - is_active: true
   ↓
   Credentials Email Sent
   ↓

6. Student Logs In
   POST /api/auth/login
   ↓
   Can Access:
   - Dashboard
   - Enrolled Courses (with batch info)
   - Class Sessions (for their batch)
   - Notifications (for their batch)
```

---

## ✅ Key Points

### **1. Batch Assignment Happens During Activation**

- **Before Activation:** `batch_id = NULL`
- **After Activation:** `batch_id = 1` (or whatever batch sales chooses)

### **2. Sales Team Chooses the Batch**

When activating a student, sales provides:
```json
{
  "batch_id": 1  // Sales chooses which batch
}
```

Sales can:
- ✅ Choose from available batches for the course
- ✅ Check batch capacity (max_students)
- ✅ Assign to upcoming batches

### **3. Only Confirmed Enrollments Count**

For a student to:
- ✅ Receive session notifications
- ✅ See class sessions
- ✅ Access course materials

They must have:
- `enrollment_status = 'confirmed'`
- `batch_id` is NOT NULL
- `users.is_active = true`

---

## 🔍 Verification Queries

### **Check Students in a Batch**

```sql
SELECT 
  s.student_id,
  s.full_name,
  u.email,
  e.enrollment_status,
  e.batch_id,
  b.batch_name
FROM enrollments e
JOIN students s ON e.student_id = s.student_id
JOIN users u ON s.user_id = u.user_id
LEFT JOIN batches b ON e.batch_id = b.batch_id
WHERE e.batch_id = 1                    -- Specific batch
  AND e.enrollment_status = 'confirmed' -- Only confirmed
  AND u.is_active = true;               -- Only active
```

### **Check Pending Enrollments (Not Assigned to Batch)**

```sql
SELECT 
  e.enrollment_id,
  s.full_name,
  c.course_name,
  e.enrollment_status,
  e.batch_id  -- Will be NULL
FROM enrollments e
JOIN students s ON e.student_id = s.student_id
JOIN courses c ON e.course_id = c.course_id
WHERE e.batch_id IS NULL                -- Not assigned yet
  AND e.enrollment_status != 'rejected';
```

### **Check Batch Capacity**

```sql
SELECT 
  b.batch_id,
  b.batch_name,
  b.max_students,
  COUNT(e.enrollment_id) as enrolled_students,
  (b.max_students - COUNT(e.enrollment_id)) as available_slots
FROM batches b
LEFT JOIN enrollments e ON b.batch_id = e.batch_id 
  AND e.enrollment_status = 'confirmed'
WHERE b.batch_id = 1
GROUP BY b.batch_id, b.batch_name, b.max_students;
```

---

## 📝 Summary

**How Students Are Added to Batches:**

1. ✅ **Student submits enrollment** → `batch_id = NULL`, `status = 'pending'`
2. ✅ **Sales processes enrollment** → Updates status, contacts student
3. ✅ **Student makes payment** → Payment received
4. ✅ **Sales activates student** → **Assigns `batch_id`**, confirms enrollment
5. ✅ **Student receives credentials** → Can login and access batch content

**Key API:**
- `POST /api/sales/enrollments/:id/activate` - **This is where batch assignment happens!**

**Important:**
- Batch assignment happens **during activation**, not during initial enrollment
- Sales team chooses which batch to assign
- Only confirmed enrollments with `batch_id` can access batch content

---

## 🎯 Quick Reference

| Stage | batch_id | enrollment_status | Can Access Batch? |
|-------|----------|-------------------|-------------------|
| Initial Enrollment | NULL | pending | ❌ No |
| Contacted | NULL | contacted | ❌ No |
| Payment Pending | NULL | payment_pending | ❌ No |
| **Activated** | **1** | **confirmed** | **✅ Yes** |
| Rejected | NULL | rejected | ❌ No |

---

**The student is assigned to a batch when sales activates them using the `activateStudent` endpoint!** ✅

