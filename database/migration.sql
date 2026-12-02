-- Migration script to update schema for Online Assessment System
BEGIN;

-- 1. Ensure organizations has default row if empty
INSERT INTO organizations (name, email)
SELECT 'Global Assessment Center', 'admin@assessment.com'
WHERE NOT EXISTS (SELECT 1 FROM organizations);

-- 2. Add face_embedding and photo fields to users and candidates
ALTER TABLE users ADD COLUMN IF NOT EXISTS face_embedding TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS photo_data TEXT;

ALTER TABLE candidates ADD COLUMN IF NOT EXISTS face_embedding TEXT;
ALTER TABLE candidates ADD COLUMN IF NOT EXISTS photo_data TEXT;
ALTER TABLE candidates ADD COLUMN IF NOT EXISTS organization_id INTEGER REFERENCES organizations(id) ON DELETE CASCADE;

-- 3. Update exams table with required fields
ALTER TABLE exams ADD COLUMN IF NOT EXISTS total_questions INTEGER DEFAULT 0;
ALTER TABLE exams ADD COLUMN IF NOT EXISTS marks_per_question DECIMAL(10,2) DEFAULT 1;
ALTER TABLE exams ADD COLUMN IF NOT EXISTS created_by INTEGER REFERENCES users(id) ON DELETE SET NULL;

-- Update status constraint on exams if needed
ALTER TABLE exams DROP CONSTRAINT IF EXISTS exams_status_check;
ALTER TABLE exams ADD CONSTRAINT exams_status_check CHECK (
    status IN ('DRAFT', 'PUBLISHED', 'SCHEDULED', 'ACTIVE', 'COMPLETED', 'CANCELLED')
);

-- Update lockdown_level and proctoring_level constraints
ALTER TABLE exams DROP CONSTRAINT IF EXISTS exams_lockdown_level_check;
ALTER TABLE exams ADD CONSTRAINT exams_lockdown_level_check CHECK (
    lockdown_level IN ('NONE', 'NORMAL', 'BASIC', 'STRICT')
);

ALTER TABLE exams DROP CONSTRAINT IF EXISTS exams_proctoring_level_check;
ALTER TABLE exams ADD CONSTRAINT exams_proctoring_level_check CHECK (
    proctoring_level IN ('NONE', 'NORMAL', 'BASIC', 'STRICT')
);

-- 4. Update questions and exam_questions
ALTER TABLE questions ADD COLUMN IF NOT EXISTS explanation TEXT;
ALTER TABLE exam_questions ADD COLUMN IF NOT EXISTS marks DECIMAL(10,2) DEFAULT 1;
ALTER TABLE exam_questions ADD COLUMN IF NOT EXISTS negative_marks DECIMAL(10,2) DEFAULT 0;

-- 5. Update exam_sessions table
ALTER TABLE exam_sessions ADD COLUMN IF NOT EXISTS submitted_at TIMESTAMP;
ALTER TABLE exam_sessions ADD COLUMN IF NOT EXISTS expected_end_at TIMESTAMP;
ALTER TABLE exam_sessions ADD COLUMN IF NOT EXISTS total_questions INTEGER DEFAULT 0;
ALTER TABLE exam_sessions ADD COLUMN IF NOT EXISTS correct_count INTEGER DEFAULT 0;
ALTER TABLE exam_sessions ADD COLUMN IF NOT EXISTS wrong_count INTEGER DEFAULT 0;
ALTER TABLE exam_sessions ADD COLUMN IF NOT EXISTS unanswered_count INTEGER DEFAULT 0;
ALTER TABLE exam_sessions ADD COLUMN IF NOT EXISTS percentage DECIMAL(5,2) DEFAULT 0;
ALTER TABLE exam_sessions ADD COLUMN IF NOT EXISTS proctoring_level VARCHAR(20) DEFAULT 'NONE';
ALTER TABLE exam_sessions ADD COLUMN IF NOT EXISTS lockdown_required BOOLEAN DEFAULT FALSE;
ALTER TABLE exam_sessions ADD COLUMN IF NOT EXISTS lockdown_verified BOOLEAN DEFAULT FALSE;
ALTER TABLE exam_sessions ADD COLUMN IF NOT EXISTS security_status VARCHAR(50) DEFAULT 'SECURE';
ALTER TABLE exam_sessions ADD COLUMN IF NOT EXISTS launch_token VARCHAR(255);
ALTER TABLE exam_sessions ADD COLUMN IF NOT EXISTS last_heartbeat TIMESTAMP;
ALTER TABLE exam_sessions DROP CONSTRAINT IF EXISTS exam_sessions_status_check;
ALTER TABLE exam_sessions ADD CONSTRAINT exam_sessions_status_check CHECK (
    status IN ('NOT_STARTED', 'IN_PROGRESS', 'SUBMITTED', 'EXPIRED', 'COMPLETED', 'TERMINATED', 'ABORTED')
);

-- 6. Update interviews table
ALTER TABLE interviews ADD COLUMN IF NOT EXISTS duration_minutes INTEGER DEFAULT 30;
ALTER TABLE interviews DROP CONSTRAINT IF EXISTS interviews_lockdown_level_check;
ALTER TABLE interviews ADD CONSTRAINT interviews_lockdown_level_check CHECK (
    lockdown_level IN ('NONE', 'NORMAL', 'BASIC', 'STRICT')
);
ALTER TABLE interviews DROP CONSTRAINT IF EXISTS interviews_status_check;
ALTER TABLE interviews ADD CONSTRAINT interviews_status_check CHECK (
    status IN ('DRAFT', 'SCHEDULED', 'ACTIVE', 'LIVE', 'COMPLETED', 'CANCELLED')
);

-- 7. Update interview_sessions table
ALTER TABLE interview_sessions ADD COLUMN IF NOT EXISTS candidate_id INTEGER REFERENCES candidates(id) ON DELETE CASCADE;
ALTER TABLE interview_sessions ADD COLUMN IF NOT EXISTS interviewer_id INTEGER REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE interview_sessions ADD COLUMN IF NOT EXISTS face_verified BOOLEAN DEFAULT FALSE;
ALTER TABLE interview_sessions ADD COLUMN IF NOT EXISTS lockdown_verified BOOLEAN DEFAULT FALSE;
ALTER TABLE interview_sessions ADD COLUMN IF NOT EXISTS launch_token VARCHAR(255);
ALTER TABLE interview_sessions ADD COLUMN IF NOT EXISTS last_heartbeat TIMESTAMP;
ALTER TABLE interview_sessions ADD COLUMN IF NOT EXISTS security_status VARCHAR(50) DEFAULT 'SECURE';

-- 8. Update interview_evaluations table
ALTER TABLE interview_evaluations ADD COLUMN IF NOT EXISTS overall_rating DECIMAL(5,2);
ALTER TABLE interview_evaluations ADD COLUMN IF NOT EXISTS strengths TEXT;
ALTER TABLE interview_evaluations ADD COLUMN IF NOT EXISTS weaknesses TEXT;

-- 9. Update proctoring_events table
ALTER TABLE proctoring_events ADD COLUMN IF NOT EXISTS metadata JSONB;
ALTER TABLE proctoring_events DROP CONSTRAINT IF EXISTS proctoring_events_severity_check;
ALTER TABLE proctoring_events ADD CONSTRAINT proctoring_events_severity_check CHECK (
    severity IN ('INFO', 'LOW', 'MEDIUM', 'HIGH', 'CRITICAL')
);

COMMIT;
