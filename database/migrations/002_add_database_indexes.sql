-- Migration: Add performance indexes
-- Description: Add indexes to frequently queried columns for better performance
-- Created: 2024

-- Users table indexes
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_is_active ON users(is_active);

-- Enrollments table indexes
CREATE INDEX IF NOT EXISTS idx_enrollments_student_id ON enrollments(student_id);
CREATE INDEX IF NOT EXISTS idx_enrollments_course_id ON enrollments(course_id);
CREATE INDEX IF NOT EXISTS idx_enrollments_batch_id ON enrollments(batch_id);
CREATE INDEX IF NOT EXISTS idx_enrollments_status ON enrollments(enrollment_status);
CREATE INDEX IF NOT EXISTS idx_enrollments_student_course ON enrollments(student_id, course_id);

-- Class sessions table indexes
CREATE INDEX IF NOT EXISTS idx_class_sessions_batch_id ON class_sessions(batch_id);
CREATE INDEX IF NOT EXISTS idx_class_sessions_date ON class_sessions(session_date);
CREATE INDEX IF NOT EXISTS idx_class_sessions_batch_date ON class_sessions(batch_id, session_date);

-- Student attendance table indexes
CREATE INDEX IF NOT EXISTS idx_student_attendance_student_id ON student_attendance(student_id);
CREATE INDEX IF NOT EXISTS idx_student_attendance_session_id ON student_attendance(session_id);
CREATE INDEX IF NOT EXISTS idx_student_attendance_student_session ON student_attendance(student_id, session_id);

-- Batches table indexes
CREATE INDEX IF NOT EXISTS idx_batches_course_id ON batches(course_id);
CREATE INDEX IF NOT EXISTS idx_batches_start_date ON batches(start_date);
CREATE INDEX IF NOT EXISTS idx_batches_status ON batches(status);

-- Activity logs table indexes (if exists)
CREATE INDEX IF NOT EXISTS idx_activity_logs_user_id ON activity_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_activity_logs_action ON activity_logs(action);
CREATE INDEX IF NOT EXISTS idx_activity_logs_created_at ON activity_logs(created_at);

COMMENT ON INDEX idx_users_email IS 'Index for fast email lookups during login';
COMMENT ON INDEX idx_enrollments_student_course IS 'Composite index for checking duplicate enrollments';

