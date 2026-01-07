# 📚 Common Courses API - All Authenticated Users

## 🎯 Overview

A common API endpoint available to **all authenticated users** (Admin, Sales, Mentor, Student) to view courses and their chapters.

**Base URL:** `/api/courses`

**Authentication:** Required (Bearer token)

**Access:** All authenticated users (any role)

---

## 📋 API Endpoints

### 1. Get All Courses

**Endpoint:** `GET /api/courses`

**Description:** Get list of all active courses with chapter and batch counts

**Headers:**
```
Authorization: Bearer <access_token>
```

**Query Parameters:**
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 10)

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
      "total_chapters": 10,
      "total_batches": 3
    },
    {
      "course_id": 2,
      "course_name": "Data Science Fundamentals",
      "course_code": "DSF001",
      "description": "Introduction to data science",
      "duration_weeks": 10,
      "price": 40000,
      "total_chapters": 8,
      "total_batches": 2
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 5,
    "totalPages": 1
  }
}
```

**Example Request:**
```bash
GET /api/courses?page=1&limit=10
Authorization: Bearer <your_token>
```

---

### 2. Get Course Details with Chapters

**Endpoint:** `GET /api/courses/:course_id`

**Description:** Get detailed course information including all chapters and upcoming batches

**Headers:**
```
Authorization: Bearer <access_token>
```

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
    "chapters": [
      {
        "chapter_id": 1,
        "chapter_number": 1,
        "chapter_title": "Introduction to Web Development",
        "description": "Overview of web technologies, HTML basics, CSS fundamentals",
        "duration_hours": 2.5,
        "order_sequence": 1
      },
      {
        "chapter_id": 2,
        "chapter_number": 2,
        "chapter_title": "HTML & CSS Fundamentals",
        "description": "HTML structure, semantic tags, CSS styling, layouts",
        "duration_hours": 4.0,
        "order_sequence": 2
      },
      {
        "chapter_id": 3,
        "chapter_number": 3,
        "chapter_title": "JavaScript Basics",
        "description": "Variables, functions, control flow, DOM manipulation",
        "duration_hours": 6.0,
        "order_sequence": 3
      }
    ],
    "upcoming_batches": [
      {
        "batch_id": 1,
        "batch_name": "FSD Batch 1",
        "start_date": "2024-02-01",
        "end_date": "2024-05-01",
        "max_students": 30,
        "enrolled_students": 25
      }
    ]
  }
}
```

**Example Request:**
```bash
GET /api/courses/1
Authorization: Bearer <your_token>
```

---

## 🔐 Authentication

### How to Use

1. **Login first:**
   ```
   POST /api/auth/login
   {
     "email": "user@example.com",
     "password": "password123"
   }
   ```

2. **Get access token from response**

3. **Use token in Authorization header:**
   ```
   Authorization: Bearer <access_token>
   ```

---

## 👥 Who Can Access

| Role | Access | Notes |
|------|--------|-------|
| **Admin** | ✅ Yes | Can see all courses |
| **Sales** | ✅ Yes | Can see all courses |
| **Mentor** | ✅ Yes | Can see all courses |
| **Student** | ✅ Yes | Can see all courses |
| **Unauthenticated** | ❌ No | Must login first |

---

## 🔄 Comparison with Other Endpoints

### `/api/public/courses` (Public - No Auth)
- ❌ No authentication required
- ✅ Shows active courses
- ❌ No chapter information
- ✅ Available to everyone

### `/api/admin/courses` (Admin Only)
- ✅ Admin authentication required
- ✅ Shows all courses (including inactive)
- ✅ Additional admin features
- ❌ Only for admins

### `/api/courses` (Common - All Authenticated Users) ⭐ NEW
- ✅ Authentication required (any role)
- ✅ Shows active courses
- ✅ **Includes chapter counts**
- ✅ **Includes chapter details** in course details
- ✅ Available to all authenticated users

---

## 📊 Use Cases

### For Students
- Browse available courses
- See course curriculum (chapters)
- Check upcoming batches
- Make informed enrollment decisions

### For Mentors
- View all courses they might teach
- See course structure and chapters
- Understand curriculum before assignment

### For Sales
- Show courses to potential students
- Explain course structure (chapters)
- Help with enrollment decisions

### For Admins
- Quick reference for all courses
- See course structure
- Verify chapter information

---

## 🧪 Testing

### Using Swagger UI

1. **Open Swagger:**
   ```
   http://localhost:5000/api-docs
   ```

2. **Authorize:**
   - Click "Authorize" button
   - Enter: `Bearer <your_access_token>`
   - Click "Authorize"

3. **Find "Common" section:**
   - Look for `GET /api/courses`
   - Click "Try it out"
   - Execute

### Using cURL

```bash
# 1. Login
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "password123"
  }'

# 2. Get courses list
curl -X GET http://localhost:5000/api/courses \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"

# 3. Get course details
curl -X GET http://localhost:5000/api/courses/1 \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

---

## 📋 Response Fields

### Course List Response
- `course_id` - Course ID
- `course_name` - Course name
- `course_code` - Course code
- `description` - Course description
- `duration_weeks` - Duration in weeks
- `price` - Course price
- `total_chapters` - **Number of chapters** ⭐
- `total_batches` - Number of active batches

### Course Details Response
- `course` - Course information
- `chapters` - **Array of all chapters** ⭐
  - `chapter_id`
  - `chapter_number`
  - `chapter_title`
  - `description`
  - `duration_hours`
  - `order_sequence`
- `upcoming_batches` - Upcoming batches for enrollment

---

## ✅ Key Features

1. **Common Access:** All authenticated users can access
2. **Chapter Information:** Includes chapter counts and details
3. **Pagination:** Supports pagination for course list
4. **Active Only:** Shows only active courses and chapters
5. **Batch Information:** Shows upcoming batches in course details

---

## 🔗 Related Endpoints

- **Public Courses:** `GET /api/public/courses` (no auth, no chapters)
- **Admin Courses:** `GET /api/admin/courses` (admin only, all courses)
- **Student Enrolled:** `GET /api/student/courses` (student's enrolled courses)

---

*This common API provides a unified way for all authenticated users to view courses and their curriculum structure.*

