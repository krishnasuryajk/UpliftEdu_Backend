# 📖 Course Chapters Management Guide

## 🎯 Business Logic

**Admin Only Operations:**
1. Admin creates Course
2. Admin adds Chapters to Course
3. Admin manages Chapters (update, delete, reorder)

---

## 🏗️ Chapter System Structure

```
Course
    ↓
Chapters (Ordered Modules)
    ├── Chapter 1: Introduction
    ├── Chapter 2: Basics
    ├── Chapter 3: Advanced
    └── Chapter 4: Projects
```

---

## 📊 Database Structure

### Course Chapters Table

```sql
course_chapters
├── chapter_id (Primary Key)
├── course_id (Foreign Key → courses)
├── chapter_number (Unique per course)
├── chapter_title
├── description
├── duration_hours
├── order_sequence (Display order)
├── is_active
├── created_at
└── updated_at
```

**Constraints:**
- `chapter_number` must be unique per course
- `order_sequence` must be unique per course
- Cascade delete when course is deleted

---

## 🔧 Admin API Endpoints

### 1. Create Chapter

**Endpoint:** `POST /api/admin/courses/:course_id/chapters`

**Headers:**
```
Authorization: Bearer <admin_access_token>
Content-Type: application/json
```

**Request Body:**
```json
{
  "chapter_number": 1,
  "chapter_title": "Introduction to Web Development",
  "description": "Overview of web technologies, HTML, CSS basics",
  "duration_hours": 2.5,
  "order_sequence": 1
}
```

**Response (201):**
```json
{
  "success": true,
  "message": "Chapter created successfully",
  "data": {
    "chapter_id": 1,
    "course_id": 1,
    "chapter_number": 1,
    "chapter_title": "Introduction to Web Development",
    "description": "Overview of web technologies, HTML, CSS basics",
    "duration_hours": 2.5,
    "order_sequence": 1,
    "is_active": true,
    "created_at": "2024-01-06T00:00:00.000Z"
  }
}
```

**Validation Rules:**
- `chapter_number`: Required, positive integer, unique per course
- `chapter_title`: Required, 3-255 characters
- `description`: Optional, max 2000 characters
- `duration_hours`: Optional, positive number
- `order_sequence`: Optional, non-negative integer (defaults to chapter_number)

**Error Responses:**

**Duplicate Chapter Number (400):**
```json
{
  "success": false,
  "message": "Chapter number already exists for this course"
}
```

**Course Not Found (404):**
```json
{
  "success": false,
  "message": "Course not found"
}
```

---

### 2. Get All Chapters for a Course

**Endpoint:** `GET /api/admin/courses/:course_id/chapters`

**Query Parameters:**
- `include_inactive` (optional): `true` to include inactive chapters

**Headers:**
```
Authorization: Bearer <admin_access_token>
```

**Response (200):**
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
        "course_id": 1,
        "chapter_number": 1,
        "chapter_title": "Introduction to Web Development",
        "description": "Overview of web technologies",
        "duration_hours": 2.5,
        "order_sequence": 1,
        "is_active": true,
        "course_name": "Full Stack Development",
        "course_code": "FSD001"
      },
      {
        "chapter_id": 2,
        "course_id": 1,
        "chapter_number": 2,
        "chapter_title": "HTML & CSS Fundamentals",
        "description": "Learning HTML structure and CSS styling",
        "duration_hours": 4.0,
        "order_sequence": 2,
        "is_active": true,
        "course_name": "Full Stack Development",
        "course_code": "FSD001"
      }
    ],
    "total_chapters": 2
  }
}
```

**Note:** Chapters are returned in order by `order_sequence`, then `chapter_number`.

---

### 3. Get Single Chapter

**Endpoint:** `GET /api/admin/chapters/:chapter_id`

**Headers:**
```
Authorization: Bearer <admin_access_token>
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "chapter_id": 1,
    "course_id": 1,
    "chapter_number": 1,
    "chapter_title": "Introduction to Web Development",
    "description": "Overview of web technologies",
    "duration_hours": 2.5,
    "order_sequence": 1,
    "is_active": true,
    "course_name": "Full Stack Development",
    "course_code": "FSD001",
    "created_at": "2024-01-06T00:00:00.000Z",
    "updated_at": "2024-01-06T00:00:00.000Z"
  }
}
```

---

### 4. Update Chapter

**Endpoint:** `PUT /api/admin/chapters/:chapter_id`

**Headers:**
```
Authorization: Bearer <admin_access_token>
Content-Type: application/json
```

**Request Body (all fields optional):**
```json
{
  "chapter_number": 1,
  "chapter_title": "Updated Chapter Title",
  "description": "Updated description",
  "duration_hours": 3.0,
  "order_sequence": 1,
  "is_active": true
}
```

**Response (200):**
```json
{
  "success": true,
  "message": "Chapter updated successfully",
  "data": {
    "chapter_id": 1,
    "chapter_title": "Updated Chapter Title",
    ...
  }
}
```

**Note:** Only provided fields will be updated. Others remain unchanged.

---

### 5. Delete Chapter

**Endpoint:** `DELETE /api/admin/chapters/:chapter_id`

**Headers:**
```
Authorization: Bearer <admin_access_token>
```

**Response (200):**
```json
{
  "success": true,
  "message": "Chapter deleted successfully"
}
```

**Warning:** This permanently deletes the chapter. Consider deactivating instead.

---

### 6. Reorder Chapters

**Endpoint:** `PUT /api/admin/courses/:course_id/chapters/reorder`

**Headers:**
```
Authorization: Bearer <admin_access_token>
Content-Type: application/json
```

**Request Body:**
```json
{
  "chapters": [
    {
      "chapter_id": 3,
      "order_sequence": 1
    },
    {
      "chapter_id": 1,
      "order_sequence": 2
    },
    {
      "chapter_id": 2,
      "order_sequence": 3
    }
  ]
}
```

**Response (200):**
```json
{
  "success": true,
  "message": "Chapters reordered successfully"
}
```

**Use Case:** Change the display order of chapters without changing chapter numbers.

---

## 📋 Complete Workflow Example

### Step 1: Admin Creates Course
```bash
POST /api/admin/courses
{
  "course_name": "Full Stack Development",
  "course_code": "FSD001",
  "description": "Complete full stack course",
  "duration_weeks": 12,
  "price": 50000
}
```

### Step 2: Admin Adds Chapters
```bash
# Chapter 1
POST /api/admin/courses/1/chapters
{
  "chapter_number": 1,
  "chapter_title": "Introduction to Web Development",
  "description": "Overview of web technologies",
  "duration_hours": 2.5,
  "order_sequence": 1
}

# Chapter 2
POST /api/admin/courses/1/chapters
{
  "chapter_number": 2,
  "chapter_title": "HTML & CSS Fundamentals",
  "description": "Learning HTML structure and CSS styling",
  "duration_hours": 4.0,
  "order_sequence": 2
}

# Chapter 3
POST /api/admin/courses/1/chapters
{
  "chapter_number": 3,
  "chapter_title": "JavaScript Basics",
  "description": "Variables, functions, and control flow",
  "duration_hours": 6.0,
  "order_sequence": 3
}
```

### Step 3: Admin Views Chapters
```bash
GET /api/admin/courses/1/chapters
```

### Step 4: Admin Updates Chapter (if needed)
```bash
PUT /api/admin/chapters/1
{
  "description": "Updated description with more details"
}
```

### Step 5: Admin Reorders Chapters (if needed)
```bash
PUT /api/admin/courses/1/chapters/reorder
{
  "chapters": [
    { "chapter_id": 2, "order_sequence": 1 },
    { "chapter_id": 1, "order_sequence": 2 },
    { "chapter_id": 3, "order_sequence": 3 }
  ]
}
```

---

## 🌐 Public Access

### Course Details with Chapters

When students view course details, chapters are included:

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
      "description": "Complete full stack course",
      "duration_weeks": 12,
      "price": 50000
    },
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
        "description": "Learning HTML structure and CSS styling",
        "duration_hours": 4.0,
        "order_sequence": 2
      }
    ],
    "upcoming_batches": [...]
  }
}
```

**Note:** Only active chapters are shown to public.

---

## 🔑 Key Features

### 1. Chapter Numbering
- `chapter_number`: Logical number (1, 2, 3...)
- Must be unique per course
- Used for reference

### 2. Order Sequence
- `order_sequence`: Display order
- Can be different from chapter_number
- Used for custom ordering
- Defaults to chapter_number if not provided

### 3. Chapter Management
- Create, Read, Update, Delete operations
- Reorder functionality
- Activate/Deactivate chapters
- Duration tracking

### 4. Validation
- Chapter number uniqueness per course
- Order sequence uniqueness per course
- Required fields validation
- Data type validation

---

## 📝 Best Practices

### Creating Chapters

1. **Start with Chapter 1**
   ```json
   {
     "chapter_number": 1,
     "chapter_title": "Introduction",
     "order_sequence": 1
   }
   ```

2. **Use Sequential Numbers**
   - Chapter 1, 2, 3... for logical flow
   - Makes it easy to reference

3. **Set Duration Hours**
   - Helps students understand time commitment
   - Useful for course planning

4. **Write Clear Descriptions**
   - Helps students understand what they'll learn
   - Appears in public course details

### Managing Chapters

1. **Use Order Sequence for Custom Ordering**
   - If you want to display chapters differently
   - Without changing chapter numbers

2. **Deactivate Instead of Delete**
   - Set `is_active: false` to hide
   - Preserves data for history

3. **Update Descriptions Regularly**
   - Keep content fresh
   - Reflect current curriculum

---

## 🗄️ Database Migration

Run the migration to create the chapters table:

```bash
psql -U postgres -d upliftedu_db -f database/migrations/003_create_course_chapters_table.sql
```

---

## 📊 Example Course Structure

```
Course: Full Stack Development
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

## 🔄 Integration with Existing System

### Course Creation Flow (Updated)

1. **Admin Creates Course**
   ```
   POST /api/admin/courses
   → Course created
   ```

2. **Admin Adds Chapters**
   ```
   POST /api/admin/courses/:course_id/chapters
   → Chapters added to course
   ```

3. **Admin Creates Batch**
   ```
   POST /api/admin/batches
   → Batch created for course
   ```

4. **Students View Course**
   ```
   GET /api/public/courses/:course_id
   → Sees course + chapters + batches
   ```

5. **Students Enroll**
   ```
   POST /api/public/enroll
   → Enrollment created
   ```

---

## 🎯 Use Cases

### Use Case 1: Create Course with Chapters
```javascript
// 1. Create course
const course = await createCourse({...});

// 2. Add chapters
await createChapter(course.id, {
  chapter_number: 1,
  chapter_title: "Introduction",
  order_sequence: 1
});

await createChapter(course.id, {
  chapter_number: 2,
  chapter_title: "Basics",
  order_sequence: 2
});
```

### Use Case 2: Reorder Chapters
```javascript
// Change display order without changing chapter numbers
await reorderChapters(courseId, [
  { chapter_id: 3, order_sequence: 1 }, // Show chapter 3 first
  { chapter_id: 1, order_sequence: 2 },
  { chapter_id: 2, order_sequence: 3 }
]);
```

### Use Case 3: Update Chapter Content
```javascript
// Update chapter description
await updateChapter(chapterId, {
  description: "Updated content with new topics"
});
```

---

## 📚 API Summary

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/admin/courses/:course_id/chapters` | Create chapter | Admin |
| GET | `/api/admin/courses/:course_id/chapters` | Get all chapters | Admin |
| GET | `/api/admin/chapters/:chapter_id` | Get single chapter | Admin |
| PUT | `/api/admin/chapters/:chapter_id` | Update chapter | Admin |
| DELETE | `/api/admin/chapters/:chapter_id` | Delete chapter | Admin |
| PUT | `/api/admin/courses/:course_id/chapters/reorder` | Reorder chapters | Admin |

---

## ✅ Validation Summary

### Create Chapter
- ✅ Course ID must exist
- ✅ Chapter number required, unique per course
- ✅ Chapter title required (3-255 chars)
- ✅ Description optional (max 2000 chars)
- ✅ Duration hours optional (positive number)
- ✅ Order sequence optional (defaults to chapter_number)

### Update Chapter
- ✅ All fields optional
- ✅ Same validation rules as create
- ✅ Chapter must exist

### Reorder Chapters
- ✅ Chapters array required (non-empty)
- ✅ Each chapter must have chapter_id and order_sequence
- ✅ Course must exist

---

*This system allows admins to structure courses with organized chapters, making it easy for students to understand the curriculum.*

