-- =========================================
-- ONLINE ASSESSMENT SYSTEM DATABASE
-- =========================================

-- 1. Organizations
CREATE TABLE organizations (
    id SERIAL PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    email VARCHAR(150) UNIQUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);


-- 2. Users
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    organization_id INTEGER REFERENCES organizations(id) ON DELETE CASCADE,
    name VARCHAR(150) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role VARCHAR(30) NOT NULL CHECK (
        role IN ('ADMIN', 'CANDIDATE', 'INTERVIEWER')
    ),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);


-- 3. Candidates
CREATE TABLE candidates (
    id SERIAL PRIMARY KEY,
    user_id INTEGER UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    candidate_code VARCHAR(50) UNIQUE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);


-- 4. Exams
CREATE TABLE exams (
    id SERIAL PRIMARY KEY,
    organization_id INTEGER REFERENCES organizations(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    duration_minutes INTEGER NOT NULL,
    total_marks DECIMAL(10,2) DEFAULT 0,
    negative_marking BOOLEAN DEFAULT FALSE,
    negative_marks DECIMAL(10,2) DEFAULT 0,
    randomize_questions BOOLEAN DEFAULT FALSE,
    randomize_options BOOLEAN DEFAULT FALSE,
    lockdown_level VARCHAR(20) DEFAULT 'NONE' CHECK (
        lockdown_level IN ('NONE', 'BASIC', 'STRICT')
    ),
    proctoring_level VARCHAR(20) DEFAULT 'NONE' CHECK (
        proctoring_level IN ('NONE', 'BASIC', 'STRICT')
    ),
    start_time TIMESTAMP,
    end_time TIMESTAMP,
    status VARCHAR(20) DEFAULT 'DRAFT' CHECK (
        status IN ('DRAFT', 'SCHEDULED', 'ACTIVE', 'COMPLETED')
    ),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);


-- 5. Questions
CREATE TABLE questions (
    id SERIAL PRIMARY KEY,
    organization_id INTEGER REFERENCES organizations(id) ON DELETE CASCADE,
    question_text TEXT NOT NULL,
    question_type VARCHAR(30) DEFAULT 'MCQ' CHECK (
        question_type IN ('MCQ', 'TRUE_FALSE', 'DESCRIPTIVE')
    ),
    option_a TEXT,
    option_b TEXT,
    option_c TEXT,
    option_d TEXT,
    correct_answer VARCHAR(10),
    marks DECIMAL(10,2) DEFAULT 1,
    negative_marks DECIMAL(10,2) DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);


-- 6. Exam Questions
CREATE TABLE exam_questions (
    id SERIAL PRIMARY KEY,
    exam_id INTEGER REFERENCES exams(id) ON DELETE CASCADE,
    question_id INTEGER REFERENCES questions(id) ON DELETE CASCADE,
    question_order INTEGER,
    UNIQUE(exam_id, question_id)
);


-- 7. Exam Sessions
CREATE TABLE exam_sessions (
    id SERIAL PRIMARY KEY,
    exam_id INTEGER REFERENCES exams(id) ON DELETE CASCADE,
    candidate_id INTEGER REFERENCES candidates(id) ON DELETE CASCADE,
    start_time TIMESTAMP,
    end_time TIMESTAMP,
    status VARCHAR(30) DEFAULT 'NOT_STARTED' CHECK (
        status IN ('NOT_STARTED', 'IN_PROGRESS', 'SUBMITTED', 'EXPIRED')
    ),
    score DECIMAL(10,2),
    risk_score DECIMAL(10,2) DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);


-- 8. Answers
CREATE TABLE answers (
    id SERIAL PRIMARY KEY,
    exam_session_id INTEGER REFERENCES exam_sessions(id) ON DELETE CASCADE,
    question_id INTEGER REFERENCES questions(id) ON DELETE CASCADE,
    answer TEXT,
    is_correct BOOLEAN,
    marks_awarded DECIMAL(10,2),
    answered_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(exam_session_id, question_id)
);


-- 9. Interviews
CREATE TABLE interviews (
    id SERIAL PRIMARY KEY,
    organization_id INTEGER REFERENCES organizations(id) ON DELETE CASCADE,
    candidate_id INTEGER REFERENCES candidates(id) ON DELETE CASCADE,
    interviewer_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    scheduled_start TIMESTAMP NOT NULL,
    scheduled_end TIMESTAMP NOT NULL,
    mode VARCHAR(20) DEFAULT 'INTERVIEW' CHECK (
        mode IN ('INTERVIEW')
    ),
    lockdown_level VARCHAR(20) DEFAULT 'NONE' CHECK (
        lockdown_level IN ('NONE', 'BASIC', 'STRICT')
    ),
    status VARCHAR(30) DEFAULT 'SCHEDULED' CHECK (
        status IN ('SCHEDULED', 'LIVE', 'COMPLETED', 'CANCELLED')
    ),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);


-- 10. Interview Sessions
CREATE TABLE interview_sessions (
    id SERIAL PRIMARY KEY,
    interview_id INTEGER UNIQUE REFERENCES interviews(id) ON DELETE CASCADE,
    started_at TIMESTAMP,
    ended_at TIMESTAMP,
    status VARCHAR(30) DEFAULT 'NOT_STARTED' CHECK (
        status IN ('NOT_STARTED', 'LIVE', 'COMPLETED', 'FAILED')
    ),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);


-- 11. Interview Evaluations
CREATE TABLE interview_evaluations (
    id SERIAL PRIMARY KEY,
    interview_session_id INTEGER UNIQUE REFERENCES interview_sessions(id) ON DELETE CASCADE,
    technical_score DECIMAL(5,2),
    communication_score DECIMAL(5,2),
    problem_solving_score DECIMAL(5,2),
    confidence_score DECIMAL(5,2),
    recommendation VARCHAR(20) CHECK (
        recommendation IN ('SELECT', 'HOLD', 'REJECT')
    ),
    comments TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);


-- 12. Proctoring Events
CREATE TABLE proctoring_events (
    id SERIAL PRIMARY KEY,
    exam_session_id INTEGER REFERENCES exam_sessions(id) ON DELETE CASCADE,
    interview_session_id INTEGER REFERENCES interview_sessions(id) ON DELETE CASCADE,
    event_type VARCHAR(100) NOT NULL,
    severity VARCHAR(20) DEFAULT 'LOW' CHECK (
        severity IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')
    ),
    description TEXT,
    event_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);


-- 13. Audit Logs
CREATE TABLE audit_logs (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    action VARCHAR(100) NOT NULL,
    description TEXT,
    ip_address VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);