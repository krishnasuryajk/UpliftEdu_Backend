-- Migration: Create course_chapters table
-- Description: Stores chapters/modules for courses
-- Created: 2024

CREATE TABLE IF NOT EXISTS course_chapters (
    chapter_id SERIAL PRIMARY KEY,
    course_id INTEGER NOT NULL REFERENCES courses(course_id) ON DELETE CASCADE,
    chapter_number INTEGER NOT NULL,
    chapter_title VARCHAR(255) NOT NULL,
    description TEXT,
    duration_hours DECIMAL(5,2),
    order_sequence INTEGER NOT NULL DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT unique_course_chapter_number UNIQUE (course_id, chapter_number),
    CONSTRAINT unique_course_chapter_order UNIQUE (course_id, order_sequence)
);

-- Indexes for faster lookups
CREATE INDEX IF NOT EXISTS idx_course_chapters_course_id ON course_chapters(course_id);
CREATE INDEX IF NOT EXISTS idx_course_chapters_order ON course_chapters(course_id, order_sequence);
CREATE INDEX IF NOT EXISTS idx_course_chapters_active ON course_chapters(course_id, is_active) WHERE is_active = TRUE;

COMMENT ON TABLE course_chapters IS 'Stores chapters/modules for courses';
COMMENT ON COLUMN course_chapters.chapter_number IS 'Chapter number within the course';
COMMENT ON COLUMN course_chapters.order_sequence IS 'Display order of chapters';
COMMENT ON COLUMN course_chapters.duration_hours IS 'Estimated duration in hours';

