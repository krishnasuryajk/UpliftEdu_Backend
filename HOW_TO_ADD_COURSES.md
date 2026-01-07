# 📚 How to Add Courses and Chapters

## 🎯 Business Logic

**Admin Only:**
- ✅ Admin creates Course
- ✅ Admin adds Chapters to Course
- ✅ Admin manages Chapters

---

## 🚀 Quick Start Guide

### Step 1: Create Course (Admin Only)

**Endpoint:** `POST /api/admin/courses`

**Request:**
```json
{
  "course_name": "Full Stack Development",
  "course_code": "FSD001",
  "description": "Complete full stack development course covering frontend and backend technologies",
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
    "is_active": true
  }
}
```

---

### Step 2: Add Chapters to Course (Admin Only)

**Endpoint:** `POST /api/admin/courses/:course_id/chapters`

**Example: Adding First Chapter**
```json
{
  "chapter_number": 1,
  "chapter_title": "Introduction to Web Development",
  "description": "Overview of web technologies, HTML basics, CSS fundamentals",
  "duration_hours": 2.5,
  "order_sequence": 1
}
```

**Example: Adding More Chapters**
```json
// Chapter 2
{
  "chapter_number": 2,
  "chapter_title": "HTML & CSS Fundamentals",
  "description": "Learning HTML structure, semantic tags, CSS styling, layouts",
  "duration_hours": 4.0,
  "order_sequence": 2
}

// Chapter 3
{
  "chapter_number": 3,
  "chapter_title": "JavaScript Basics",
  "description": "Variables, functions, control flow, DOM manipulation",
  "duration_hours": 6.0,
  "order_sequence": 3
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

---

## 📋 Complete Example

### Creating a Full Stack Development Course

#### 1. Create Course
```bash
POST /api/admin/courses
Authorization: Bearer <admin_token>

{
  "course_name": "Full Stack Development",
  "course_code": "FSD001",
  "description": "Complete full stack development course",
  "duration_weeks": 12,
  "price": 50000
}
```

#### 2. Add Chapters (course_id = 1)

**Chapter 1:**
```bash
POST /api/admin/courses/1/chapters
Authorization: Bearer <admin_token>

{
  "chapter_number": 1,
  "chapter_title": "Introduction to Web Development",
  "description": "Overview of web technologies, internet basics, client-server model",
  "duration_hours": 2.5,
  "order_sequence": 1
}
```

**Chapter 2:**
```bash
POST /api/admin/courses/1/chapters

{
  "chapter_number": 2,
  "chapter_title": "HTML & CSS Fundamentals",
  "description": "HTML structure, semantic tags, CSS styling, flexbox, grid",
  "duration_hours": 4.0,
  "order_sequence": 2
}
```

**Chapter 3:**
```bash
POST /api/admin/courses/1/chapters

{
  "chapter_number": 3,
  "chapter_title": "JavaScript Basics",
  "description": "Variables, functions, arrays, objects, control flow, DOM manipulation",
  "duration_hours": 6.0,
  "order_sequence": 3
}
```

**Continue adding chapters...**

---

## 🔍 Viewing Courses and Chapters

### Admin: View All Courses
```bash
GET /api/admin/courses
Authorization: Bearer <admin_token>
```

### Admin: View Chapters for a Course
```bash
GET /api/admin/courses/1/chapters
Authorization: Bearer <admin_token>
```

### Public: View Course Details (with Chapters)
```bash
GET /api/public/courses/1
```

**Response includes chapters:**
```json
{
  "success": true,
  "data": {
    "course": {
      "course_id": 1,
      "course_name": "Full Stack Development",
      ...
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
      ...
    ],
    "upcoming_batches": [...]
  }
}
```

---

## ✏️ Managing Chapters

### Update Chapter
```bash
PUT /api/admin/chapters/:chapter_id
Authorization: Bearer <admin_token>

{
  "chapter_title": "Updated Title",
  "description": "Updated description",
  "duration_hours": 3.0
}
```

### Delete Chapter
```bash
DELETE /api/admin/chapters/:chapter_id
Authorization: Bearer <admin_token>
```

### Reorder Chapters
```bash
PUT /api/admin/courses/1/chapters/reorder
Authorization: Bearer <admin_token>

{
  "chapters": [
    { "chapter_id": 3, "order_sequence": 1 },
    { "chapter_id": 1, "order_sequence": 2 },
    { "chapter_id": 2, "order_sequence": 3 }
  ]
}
```

---

## 📊 Chapter Fields Explained

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `chapter_number` | Integer | ✅ Yes | Logical chapter number (1, 2, 3...) - unique per course |
| `chapter_title` | String | ✅ Yes | Chapter title (3-255 characters) |
| `description` | String | ❌ No | Chapter description (max 2000 characters) |
| `duration_hours` | Decimal | ❌ No | Estimated duration in hours |
| `order_sequence` | Integer | ❌ No | Display order (defaults to chapter_number) |

---

## 🎯 Key Points

1. **Admin Only**: Only admins can create courses and add chapters
2. **Chapter Number**: Must be unique per course (1, 2, 3...)
3. **Order Sequence**: Controls display order (can differ from chapter_number)
4. **Public Access**: Students see chapters when viewing course details
5. **Validation**: All inputs are validated before saving

---

## 🔄 Workflow Summary

```
1. Admin Creates Course
   POST /api/admin/courses
   ↓
2. Admin Adds Chapters
   POST /api/admin/courses/:course_id/chapters (multiple times)
   ↓
3. Admin Creates Batch (optional)
   POST /api/admin/batches
   ↓
4. Students View Course (with chapters)
   GET /api/public/courses/:course_id
   ↓
5. Students Enroll
   POST /api/public/enroll
```

---

## 📝 Example Course Structure

```
Course: Full Stack Development (12 weeks, ₹50,000)

Chapters:
├── Chapter 1: Introduction to Web Development (2.5 hours)
├── Chapter 2: HTML & CSS Fundamentals (4 hours)
├── Chapter 3: JavaScript Basics (6 hours)
├── Chapter 4: Advanced JavaScript (8 hours)
├── Chapter 5: React Framework (10 hours)
├── Chapter 6: Node.js & Express (8 hours)
├── Chapter 7: Database Management (6 hours)
├── Chapter 8: Authentication & Security (4 hours)
├── Chapter 9: Deployment (3 hours)
└── Chapter 10: Final Project (20 hours)
```

---

## 🗄️ Database Setup

**Run Migration:**
```bash
psql -U postgres -d upliftedu_db -f database/migrations/003_create_course_chapters_table.sql
```

This creates the `course_chapters` table with all necessary constraints.

---

## ✅ Validation Checklist

Before creating a chapter, ensure:
- ✅ Course exists
- ✅ Chapter number is unique for the course
- ✅ Chapter title is 3-255 characters
- ✅ Description is under 2000 characters (if provided)
- ✅ Duration hours is positive (if provided)
- ✅ Order sequence is non-negative (if provided)

---

## 🐛 Common Errors

| Error | Cause | Solution |
|-------|-------|----------|
| "Chapter number already exists" | Duplicate chapter_number for course | Use different chapter number |
| "Course not found" | Invalid course_id | Check course exists |
| "Order sequence already exists" | Duplicate order_sequence | Use different order_sequence |
| "Chapter title must be between 3 and 255 characters" | Invalid title length | Adjust title length |

---

## 📚 Full Documentation

For complete API documentation, see:
- **`COURSE_CHAPTERS_GUIDE.md`** - Complete chapter management guide
- **`COURSE_SYSTEM_GUIDE.md`** - Complete course system guide
- **API Docs**: http://localhost:5000/api-docs

---

*Last Updated: 2024*

