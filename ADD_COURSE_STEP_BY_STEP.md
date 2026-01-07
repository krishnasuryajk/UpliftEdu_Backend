# 📚 How to Add a Course - Step by Step

## 🎯 Overview

**Process:**
1. Admin logs in → Gets access token
2. Admin creates course
3. Admin adds chapters to course
4. (Optional) Admin creates batches

---

## 📋 Step 1: Admin Login

**Endpoint:** `POST /api/auth/login`

**Request:**
```json
{
  "email": "admin@example.com",
  "password": "your_password"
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
      "email": "admin@example.com",
      "role": "admin"
    }
  }
}
```

**Save the `accessToken` - you'll need it for all admin operations!**

---

## 📋 Step 2: Create Course

**Endpoint:** `POST /api/admin/courses`

**Headers:**
```
Authorization: Bearer <your_access_token>
Content-Type: application/json
```

**Request Body:**
```json
{
  "course_name": "Full Stack Development",
  "course_code": "FSD001",
  "description": "Complete full stack development course covering frontend and backend technologies, databases, and deployment",
  "duration_weeks": 12,
  "price": 50000
}
```

**Response:**
```json
{
  "success": true,
  "message": "Course created successfully",
  "data": {
    "course_id": 1,
    "course_name": "Full Stack Development",
    "course_code": "FSD001",
    "description": "Complete full stack development course...",
    "duration_weeks": 12,
    "price": 50000,
    "is_active": true,
    "created_at": "2024-01-07T08:00:00.000Z"
  }
}
```

**Save the `course_id` (in this example: 1) - you'll need it to add chapters!**

---

## 📋 Step 3: Add Chapters to Course

**Endpoint:** `POST /api/admin/courses/:course_id/chapters`

**Headers:**
```
Authorization: Bearer <your_access_token>
Content-Type: application/json
```

### Example: Add Chapter 1

**Request:**
```json
POST /api/admin/courses/1/chapters

{
  "chapter_number": 1,
  "chapter_title": "Introduction to Web Development",
  "description": "Overview of web technologies, internet basics, client-server model, HTTP protocol",
  "duration_hours": 2.5,
  "order_sequence": 1
}
```

**Response:**
```json
{
  "success": true,
  "message": "Chapter created successfully",
  "data": {
    "chapter_id": 1,
    "course_id": 1,
    "chapter_number": 1,
    "chapter_title": "Introduction to Web Development",
    "description": "Overview of web technologies...",
    "duration_hours": 2.5,
    "order_sequence": 1,
    "is_active": true
  }
}
```

### Example: Add Chapter 2

**Request:**
```json
POST /api/admin/courses/1/chapters

{
  "chapter_number": 2,
  "chapter_title": "HTML & CSS Fundamentals",
  "description": "HTML structure, semantic tags, CSS styling, flexbox, grid layouts, responsive design",
  "duration_hours": 4.0,
  "order_sequence": 2
}
```

### Example: Add Chapter 3

**Request:**
```json
POST /api/admin/courses/1/chapters

{
  "chapter_number": 3,
  "chapter_title": "JavaScript Basics",
  "description": "Variables, data types, functions, arrays, objects, control flow, DOM manipulation",
  "duration_hours": 6.0,
  "order_sequence": 3
}
```

**Continue adding more chapters as needed...**

---

## 🔍 Step 4: Verify Course and Chapters

### View All Courses

**Endpoint:** `GET /api/admin/courses`

**Headers:**
```
Authorization: Bearer <your_access_token>
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "course_id": 1,
      "course_name": "Full Stack Development",
      "course_code": "FSD001",
      "description": "Complete full stack development course...",
      "duration_weeks": 12,
      "price": 50000,
      "total_batches": 0,
      "total_enrollments": 0
    }
  ]
}
```

### View Chapters for a Course

**Endpoint:** `GET /api/admin/courses/1/chapters`

**Headers:**
```
Authorization: Bearer <your_access_token>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "course": {
      "course_id": 1,
      "course_name": "Full Stack Development",
      "course_code": "FSD001"
    },
    "chapters": [
      {
        "chapter_id": 1,
        "chapter_number": 1,
        "chapter_title": "Introduction to Web Development",
        "description": "Overview of web technologies...",
        "duration_hours": 2.5,
        "order_sequence": 1
      },
      {
        "chapter_id": 2,
        "chapter_number": 2,
        "chapter_title": "HTML & CSS Fundamentals",
        "description": "HTML structure, semantic tags...",
        "duration_hours": 4.0,
        "order_sequence": 2
      },
      {
        "chapter_id": 3,
        "chapter_number": 3,
        "chapter_title": "JavaScript Basics",
        "description": "Variables, data types...",
        "duration_hours": 6.0,
        "order_sequence": 3
      }
    ],
    "total_chapters": 3
  }
}
```

---

## 🧪 Testing with cURL

### 1. Login
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@example.com",
    "password": "your_password"
  }'
```

### 2. Create Course (replace TOKEN with actual token)
```bash
curl -X POST http://localhost:5000/api/admin/courses \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "course_name": "Full Stack Development",
    "course_code": "FSD001",
    "description": "Complete full stack development course",
    "duration_weeks": 12,
    "price": 50000
  }'
```

### 3. Add Chapter (replace TOKEN and course_id)
```bash
curl -X POST http://localhost:5000/api/admin/courses/1/chapters \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "chapter_number": 1,
    "chapter_title": "Introduction to Web Development",
    "description": "Overview of web technologies",
    "duration_hours": 2.5,
    "order_sequence": 1
  }'
```

---

## 🧪 Testing with Swagger UI

1. **Open Swagger UI:**
   ```
   http://localhost:5000/api-docs
   ```

2. **Authorize:**
   - Click the green "Authorize" button
   - Enter your access token: `Bearer <your_token>`
   - Click "Authorize"

3. **Create Course:**
   - Find `POST /api/admin/courses` in the Admin section
   - Click "Try it out"
   - Enter the course data
   - Click "Execute"

4. **Add Chapters:**
   - Find `POST /api/admin/courses/{course_id}/chapters`
   - Click "Try it out"
   - Enter `course_id` (e.g., 1)
   - Enter chapter data
   - Click "Execute"

---

## 📊 Complete Example: Full Stack Development Course

### Course Details
- **Name:** Full Stack Development
- **Code:** FSD001
- **Duration:** 12 weeks
- **Price:** ₹50,000

### Chapters Structure

```json
[
  {
    "chapter_number": 1,
    "chapter_title": "Introduction to Web Development",
    "description": "Overview of web technologies, internet basics",
    "duration_hours": 2.5
  },
  {
    "chapter_number": 2,
    "chapter_title": "HTML & CSS Fundamentals",
    "description": "HTML structure, CSS styling, layouts",
    "duration_hours": 4.0
  },
  {
    "chapter_number": 3,
    "chapter_title": "JavaScript Basics",
    "description": "Variables, functions, DOM manipulation",
    "duration_hours": 6.0
  },
  {
    "chapter_number": 4,
    "chapter_title": "Advanced JavaScript",
    "description": "ES6+, async/await, modules",
    "duration_hours": 8.0
  },
  {
    "chapter_number": 5,
    "chapter_title": "React Framework",
    "description": "Components, hooks, state management",
    "duration_hours": 10.0
  },
  {
    "chapter_number": 6,
    "chapter_title": "Node.js & Express",
    "description": "Backend development, REST APIs",
    "duration_hours": 8.0
  },
  {
    "chapter_number": 7,
    "chapter_title": "Database Management",
    "description": "SQL, PostgreSQL, ORMs",
    "duration_hours": 6.0
  },
  {
    "chapter_number": 8,
    "chapter_title": "Authentication & Security",
    "description": "JWT, password hashing, security best practices",
    "duration_hours": 4.0
  },
  {
    "chapter_number": 9,
    "chapter_title": "Deployment",
    "description": "Cloud deployment, CI/CD, production setup",
    "duration_hours": 3.0
  },
  {
    "chapter_number": 10,
    "chapter_title": "Final Project",
    "description": "Build a complete full stack application",
    "duration_hours": 20.0
  }
]
```

---

## ✅ Required Fields

### Course Creation
- ✅ `course_name` - Course name (required)
- ✅ `course_code` - Unique course code (required)
- ✅ `duration_weeks` - Duration in weeks (required)
- ✅ `price` - Course price (required)
- ❌ `description` - Optional

### Chapter Creation
- ✅ `chapter_number` - Chapter number, unique per course (required)
- ✅ `chapter_title` - Chapter title, 3-255 characters (required)
- ❌ `description` - Optional, max 2000 characters
- ❌ `duration_hours` - Optional, positive number
- ❌ `order_sequence` - Optional, defaults to chapter_number

---

## 🐛 Common Issues

### Issue 1: "Unauthorized" Error
**Solution:** Make sure you're using a valid admin access token in the Authorization header:
```
Authorization: Bearer <your_token>
```

### Issue 2: "Chapter number already exists"
**Solution:** Each chapter number must be unique per course. Use sequential numbers (1, 2, 3...).

### Issue 3: "Course not found"
**Solution:** Verify the `course_id` exists. Use `GET /api/admin/courses` to list all courses.

### Issue 4: "Validation failed"
**Solution:** Check that all required fields are provided and meet the validation rules:
- `chapter_title`: 3-255 characters
- `description`: Max 2000 characters
- `duration_hours`: Positive number
- `order_sequence`: Non-negative integer

---

## 🎯 Quick Checklist

- [ ] Admin logged in and has access token
- [ ] Course created successfully (got `course_id`)
- [ ] Chapters added to course
- [ ] Verified chapters using `GET /api/admin/courses/:course_id/chapters`
- [ ] Course visible to public at `GET /api/public/courses/:course_id`

---

## 📚 Next Steps

After creating a course with chapters:

1. **Create Batches** (optional):
   ```
   POST /api/admin/batches
   ```

2. **Assign Mentor** (optional):
   ```
   POST /api/admin/assign-mentor
   ```

3. **Students can view course:**
   ```
   GET /api/public/courses/:course_id
   ```
   This will show the course with all its chapters!

---

## 🔗 Related Documentation

- **`HOW_TO_ADD_COURSES.md`** - Detailed guide
- **`COURSE_CHAPTERS_GUIDE.md`** - Complete chapter management guide
- **Swagger UI**: http://localhost:5000/api-docs

---

*Last Updated: 2024*

