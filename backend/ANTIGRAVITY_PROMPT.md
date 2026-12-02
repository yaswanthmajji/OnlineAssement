You are working on my existing project: **Online Assessment / Interview / Proctoring System**.

IMPORTANT:

- Do NOT create a completely new project from scratch.
- First inspect the entire existing project, including backend, frontend, database schema, authentication, exam APIs, question APIs, and existing UI.
- Preserve working functionality.
- Fix existing errors before adding new functionality.
- Extend the current architecture cleanly.
- Do not remove existing working features unless they are being replaced by a better implementation.
- I want the final system to be fully functional, not just a UI prototype.
- The application should be accessible through a website for normal operations.
- The main special requirement is a **Windows Exam/Interview Lockdown Client** for strict-proctored exams and interviews.

==================================================

1. # CURRENT PROJECT

My existing project is an Online Assessment System using approximately:

Frontend:

- React
- Vite
- JavaScript/TypeScript as already used in the project
- Attractive modern UI
- Tailwind CSS or the existing CSS architecture

Backend:

- Node.js
- Express.js
- PostgreSQL
- JWT authentication
- Role-based authorization

Existing roles:

- ADMIN
- CANDIDATE
- INTERVIEWER

Existing database entities include concepts such as:

- organizations
- users
- candidates
- exams
- questions
- exam_questions
- exam_sessions
- answers
- interviews
- interview_sessions
- interview_evaluations
- proctoring_events
- audit_logs

First inspect the existing schema and code and reuse it wherever possible.

================================================== 2. FINAL SYSTEM GOAL
====================

The final application should provide three complete role-based workflows:

1. ADMIN
2. CANDIDATE
3. INTERVIEWER

The user opens the website and sees an attractive landing page.

The landing page should allow the user to select:

- Admin
- Candidate
- Interviewer

Each role should have registration and login.

Authentication must use:

- Email
- Password

Passwords must NEVER be stored as plaintext.

Use secure password hashing such as bcrypt/argon2.

After successful login, redirect the user to the correct dashboard according to the authenticated role.

The backend must NEVER trust the role supplied by the frontend.

The role must be verified from the authenticated JWT/database user record.

================================================== 3. IMPORTANT ARCHITECTURE REQUIREMENT
=====================================

There are TWO components:

A. Web Application
B. Windows Lockdown Client

The web application handles:

- Registration
- Login
- Admin dashboard
- Candidate dashboard
- Interviewer dashboard
- Exam creation
- Question creation
- Exam scheduling
- Exam attempting
- Interview creation
- Interview scheduling
- Interview evaluation
- Results
- Proctoring events
- Authentication
- Database operations

The Windows Lockdown Client handles STRICT mode.

IMPORTANT:

A normal browser website CANNOT reliably lock Windows so that every other application is prevented from running.

Therefore DO NOT implement fake "OS lockdown" using only JavaScript/browser APIs.

For STRICT mode create/use a dedicated Windows Exam/Interview Client.

The intended flow is:

Website
↓
Candidate schedules/opens exam
↓
System determines proctoring level
↓
If NORMAL/NONE:
→ Browser exam interface

If STRICT:
→ Launch/hand off to Windows Lockdown Client
→ Lockdown environment
→ Launch only the authorized exam/interview experience
→ Prevent access to unauthorized applications
→ Conduct exam/interview
→ Submit session
→ Exit lockdown safely

The same lockdown mechanism must work for:

- Strict exams
- Interviews

================================================== 4. LANDING PAGE
===============

Create a professional landing page.

It should contain:

- Application name
- Short description
- Exam and Interview Assessment Platform
- Admin Login/Register
- Candidate Login/Register
- Interviewer Login/Register

Use a modern unique design.

UI requirements:

- Tailwind CSS
- Smooth transitions
- Hover effects
- Glass/modern cards where appropriate
- Responsive layout
- Clean typography
- Professional colors
- Subtle animations
- Loading states
- Error states
- Toast notifications
- Proper empty states
- Mobile-friendly where applicable

Do not make the UI look like a generic template.

================================================== 5. AUTHENTICATION
=================

Implement complete authentication.

Registration:

Admin:

- Name
- Email
- Password
- Confirm Password

Candidate:

- Name
- Email
- Password
- Confirm Password
- Live photo capture during candidate registration

Interviewer:

- Name
- Email
- Password
- Confirm Password

Candidate registration must capture a live photo using the browser camera.

Store the registration face/photo securely.

Do NOT store unnecessary raw image data if a face embedding/secure representation can be used.

If face recognition infrastructure already exists, integrate with it.

If not, create a clean service boundary such as:

faceService.js

with functions such as:

- captureRegistrationFace()
- generateFaceEmbedding()
- verifyFace()
- compareFaces()

Do not fake successful face verification.

Authentication:

- JWT access token
- Secure password hashing
- Role-based middleware
- Protected routes
- Proper token expiration
- Logout
- Unauthorized handling
- Forbidden handling

================================================== 6. ADMIN DASHBOARD
==================

Create a complete Admin Dashboard.

Sections:

- Dashboard Overview
- Create Exam
- Manage Exams
- Questions
- Scheduled Exams
- Results
- Candidate Results
- Proctoring Events
- Interview Overview
- Audit Logs
- Profile
- Logout

Dashboard statistics can include:

- Total Exams
- Upcoming Exams
- Completed Exams
- Candidates
- Interviews
- Active Sessions

================================================== 7. ADMIN – CREATE EXAM
======================

Admin should be able to create an exam.

Fields:

- Exam Title
- Description
- Number of Questions
- Exam Duration
- Marks Per Question
- Negative Marks Per Question
- Proctoring Level

Proctoring options:

NONE
NORMAL
STRICT

Meaning:

NONE:

- No lockdown
- Basic exam interface

NORMAL:

- Browser-based proctoring
- Camera/microphone permissions if configured
- Basic tab/focus monitoring
- Proctoring event logging

STRICT:

- Windows Lockdown Client required
- OS lockdown
- Unauthorized applications restricted
- Exam runs inside the authorized environment

Exam creation and question creation MUST NOT happen as one parallel operation.

Workflow:

Step 1:
Admin creates exam.

Step 2:
Exam is saved.

Step 3:
Admin enters question-management page.

Step 4:
Admin creates questions for that exam.

================================================== 8. ADMIN – QUESTION CREATION
============================

After creating an exam, allow admin to create questions.

Each question should contain:

- Question text
- Option A
- Option B
- Option C
- Option D
- Correct option
- Marks
- Negative marks
- Question order

The system should validate:

- Correct option must be one of the available options.
- Required fields cannot be empty.
- Number of questions should match the configured exam requirement before publishing the exam.

Support:

- Create question
- Edit question
- Delete question
- Reorder questions
- Preview question

Do NOT expose the correct answer to candidates.

================================================== 9. EXAM SCHEDULING
==================

Admin should be able to schedule an exam.

Admin enters:

- Exam Start Date
- Exam Start Time

Exam End Date/Time must automatically be calculated from:

Start Time + Exam Duration

Example:

Duration = 60 minutes

Start = 10:00 AM

End = 11:00 AM

Admin should NOT need to manually calculate the end time.

Display:

Start Time
End Time
Duration

Use the server/database as the source of truth for timing.

Never trust client-side time.

================================================== 10. EXAM PUBLISHING
===================

An exam should have states such as:

DRAFT
PUBLISHED
SCHEDULED
ACTIVE
COMPLETED
CANCELLED

Admin should not be able to publish an exam unless:

- Required number of questions exists
- Questions are valid
- Correct answers exist
- Duration is valid
- Scheduling information is valid

================================================== 11. ADMIN – RESULTS DASHBOARD
=============================

After candidates complete exams, admin should see results.

Result table:

- Candidate Name
- Candidate Email
- Exam
- Started At
- Submitted At
- Score
- Correct Answers
- Wrong Answers
- Unanswered
- Total Questions
- Percentage
- Proctoring Status

Clicking a candidate should open detailed result.

Detailed result should show:

- Question
- Candidate answer
- Correct answer
- Marks obtained
- Negative marks
- Final score

Admin should also be able to view proctoring events.

================================================== 12. CANDIDATE LANDING DASHBOARD
===============================

Candidate dashboard should contain two major options:

1. EXAMS
2. INTERVIEWS

Candidate should have:

- Profile
- Upcoming Exams
- Attempted Exams
- Upcoming Interviews
- Completed Interviews
- Results
- Proctoring status
- Logout

================================================== 13. CANDIDATE – EXAMS
=====================

Divide exams into:

UPCOMING / NOT ATTEMPTED

and

ATTEMPTED / COMPLETED

Upcoming exam card should show:

- Exam Title
- Description
- Number of Questions
- Duration
- Marks
- Negative Marks
- Proctoring Level
- Start Time
- End Time
- Status

Before the exam start time:

- "Scheduled"

At the valid start time:

- "Start Exam"

After exam expiry:

- "Expired"

Candidate must not be able to start an exam outside the allowed time.

The backend must enforce this.

================================================== 14. EXAM INTERFACE
==================

When candidate starts an exam:

Show:

- Question
- Options
- Next
- Previous
- Question navigation
- Submit
- Timer
- Attempted count
- Unanswered count
- Not viewed count
- Remaining time

Question palette should visually differentiate:

- Answered
- Not Answered
- Not Visited
- Current Question

Example:

1 2 3 4 5
Green = Answered
Red/Orange = Not Answered
Gray = Not Visited
Highlighted = Current

The candidate should be able to navigate between questions.

Autosave answers to the backend.

Do NOT rely only on React state.

If browser crashes/reloads and the session is still valid, recover the saved session.

================================================== 15. EXAM TIMER
==============

Timer must be server-authoritative.

Do not rely only on:

setInterval()

The backend should store:

- session start time
- session end time

Frontend calculates display time from server timestamps.

When time reaches zero:

- Automatically submit the exam.

Candidate should receive a warning near the end.

Example:

- 10 minutes remaining
- 5 minutes remaining
- 1 minute remaining

================================================== 16. STRICT EXAM LOCKDOWN
========================

THIS IS THE MOST IMPORTANT REQUIREMENT.

When admin selects:

Proctoring Level = STRICT

the candidate must NOT simply take the exam inside a normal browser.

The system must use a Windows Lockdown Client.

Create a dedicated Windows application.

Recommended implementation:

- .NET 8
- C#
- Windows desktop application

The Windows client should:

1. Authenticate the candidate/session.
2. Verify that the exam is authorized.
3. Verify exam timing.
4. Retrieve the authorized exam session.
5. Enter lockdown mode.
6. Launch/display the authorized exam interface.
7. Prevent unauthorized application access.
8. Prevent normal desktop access as far as the Windows security model allows.
9. Detect prohibited applications/processes.
10. Log security violations.
11. Maintain session heartbeat.
12. Submit/close the session safely.
13. Exit lockdown only after authorized completion.

IMPORTANT:

Do not claim that a normal React website can enforce full Windows OS lockdown.

The lockdown enforcement must happen in the native Windows client / Windows kiosk mechanisms.

================================================== 17. WINDOWS LOCKDOWN REQUIREMENTS
=================================

Implement a secure kiosk-style approach rather than manually blocking hundreds of applications.

The preferred architecture is:

Windows Lockdown Client

- Windows Assigned Access / Kiosk-style restrictions where appropriate
- Dedicated exam application
- Backend session authorization

The lockdown client should run the exam experience in a controlled environment.

Unauthorized actions to consider:

- Switching to other applications
- Task switching
- Unauthorized browser access
- File explorer access
- Command prompt
- PowerShell
- Remote desktop applications
- Remote-control applications
- Screen sharing applications
- Virtual machine applications
- Known remote-access tools

Do not rely only on process-name blacklisting.

Use Windows kiosk/security mechanisms where possible.

Process monitoring should be an additional security layer, not the only lockdown mechanism.

================================================== 18. IMPORTANT SECURITY LIMITATION
=================================

Do not implement dangerous kernel-level hacks.

Do not modify Windows system files.

Do not disable security software.

Do not bypass Windows security.

Do not implement malicious persistence.

Use supported Windows APIs and kiosk/Assigned Access mechanisms.

The application should clearly handle cases where Windows policy/permissions prevent strict lockdown.

If strict lockdown cannot be safely established:

- Do NOT start the exam.
- Show:
  "Strict lockdown could not be established. Please contact the administrator."

================================================== 19. LOCKDOWN SESSION FLOW
=========================

Candidate clicks:

START EXAM

Backend checks:

- Candidate authenticated
- Exam exists
- Exam is published
- Exam is scheduled
- Current time is inside allowed window
- Candidate has not already submitted
- Proctoring level

If NONE:
→ Browser exam

If NORMAL:
→ Browser exam + normal proctoring

If STRICT:
→ Generate secure one-time launch/session token
→ Launch Windows Lockdown Client
→ Client validates token with backend
→ Client enters lockdown
→ Client opens exam experience
→ Exam starts
→ Heartbeat continues
→ Proctoring/security events are logged
→ Exam submitted
→ Session closed
→ Lockdown exits

Never put database credentials inside the Windows client.

Never trust candidate-supplied exam IDs without backend validation.

================================================== 20. INTERVIEWER DASHBOARD
=========================

Interviewer dashboard should contain:

- Dashboard
- Create Interview
- Scheduled Interviews
- Upcoming Interviews
- Active Interviews
- Completed Interviews
- Candidate Search
- Interview Evaluation
- Profile
- Logout

================================================== 21. INTERVIEW CREATION
======================

Interviewer should create an interview.

Fields:

- Candidate
- Interview Title
- Description
- Date
- Start Time
- Duration

End time should automatically calculate from:

Start Time + Duration

Before creating the interview, interviewer must select/search the candidate.

Candidate must be validated.

If candidate does not exist:

- Do not create interview.

If candidate exists:

- Continue.

Interview status:

DRAFT
SCHEDULED
ACTIVE
COMPLETED
CANCELLED

================================================== 22. CANDIDATE INTERVIEW REGISTRATION
====================================

Candidate interview registration should include:

- Name
- Email
- Password
- Live photo capture

The photo captured during registration becomes the reference identity.

Store it securely.

Prefer face embeddings rather than repeatedly storing unnecessary raw images.

================================================== 23. INTERVIEW FACE VERIFICATION
===============================

When candidate is about to enter an interview:

1. Candidate logs in.
2. Candidate selects scheduled interview.
3. System checks interview timing.
4. Camera opens.
5. Candidate's live face is captured.
6. Face is compared with registration face/embedding.
7. If verified:
   → allow interview
8. If verification fails:
   → do not allow entry
   → record verification failure
   → show appropriate error

Do not simply compare image filenames or metadata.

Actual face verification must happen.

================================================== 24. INTERVIEW LOCKDOWN
======================

When the interview begins:

If interview requires strict lockdown:

→ Launch Windows Lockdown Client
→ Validate interview session
→ Establish lockdown
→ Open interview interface
→ Prevent unauthorized application usage
→ Maintain heartbeat
→ Log security events

Candidate should then wait for interviewer.

Candidate must not be able to open other applications during the locked session.

================================================== 25. INTERVIEWER – JOIN INTERVIEW
================================

Interviewer sees:

Upcoming interviews.

At scheduled time:

JOIN INTERVIEW

Before entering:

- Verify interview exists.
- Verify candidate exists.
- Verify schedule.
- Verify interviewer is authorized.

Then allow interviewer to enter interview room.

Interviewer should be able to:

- View candidate details
- Start interview
- Conduct interview
- Add interview questions/notes
- Record evaluation
- Submit evaluation

================================================== 26. INTERVIEW EVALUATION
========================

After interview:

Interviewer should be able to enter:

- Technical skills
- Communication
- Problem solving
- Confidence
- Overall rating
- Strengths
- Weaknesses
- Comments
- Recommendation

Recommendation options:

- SELECT
- REJECT
- HOLD

Store evaluation in PostgreSQL.

Candidate should be able to see the appropriate interview status/result if configured by admin.

================================================== 27. DATABASE
============

Inspect the existing PostgreSQL schema first.

Modify it only when required.

Ensure relationships exist between:

Users
Candidates
Exams
Questions
Exam Questions
Exam Sessions
Answers
Interviews
Interview Sessions
Interview Evaluations
Proctoring Events
Audit Logs

Add missing fields/tables such as:

exam:

- title
- description
- duration
- total_questions
- marks_per_question
- negative_marks
- proctoring_level
- start_time
- end_time
- status
- created_by

exam_session:

- candidate_id
- exam_id
- started_at
- expected_end_at
- submitted_at
- status
- lockdown_required
- lockdown_verified
- security_status

proctoring_events:

- session_id
- event_type
- timestamp
- severity
- metadata

interview:

- candidate_id
- interviewer_id
- title
- description
- scheduled_start
- duration
- scheduled_end
- status

interview_session:

- interview_id
- candidate_id
- interviewer_id
- started_at
- ended_at
- face_verified
- lockdown_verified

Do not duplicate existing fields if they already exist.

Use migrations.

================================================== 28. BACKEND API
===============

Create clean REST APIs.

Authentication:

POST /api/auth/register
POST /api/auth/login
POST /api/auth/logout
GET /api/auth/me

Admin:

POST /api/admin/exams
GET /api/admin/exams
GET /api/admin/exams/:id
PUT /api/admin/exams/:id
DELETE /api/admin/exams/:id

Questions:

POST /api/admin/exams/:examId/questions
GET /api/admin/exams/:examId/questions
PUT /api/admin/questions/:id
DELETE /api/admin/questions/:id

Scheduling:

PUT /api/admin/exams/:id/schedule
POST /api/admin/exams/:id/publish

Results:

GET /api/admin/results
GET /api/admin/results/:sessionId

Candidate:

GET /api/candidate/exams/upcoming
GET /api/candidate/exams/attempted
POST /api/candidate/exams/:id/start
GET /api/candidate/exam-sessions/:id
POST /api/candidate/exam-sessions/:id/answers
POST /api/candidate/exam-sessions/:id/submit

Interviews:

POST /api/interviews
GET /api/interviews
GET /api/interviews/:id
POST /api/interviews/:id/join
POST /api/interviews/:id/evaluation

Face:

POST /api/candidate/face/register
POST /api/candidate/face/verify

Lockdown:

POST /api/lockdown/authorize
POST /api/lockdown/heartbeat
POST /api/lockdown/event
POST /api/lockdown/complete

Adapt these routes to the existing architecture instead of blindly duplicating existing endpoints.

================================================== 29. PROCTORING EVENTS
=====================

Create a standard event system.

Examples:

TAB_SWITCH
WINDOW_BLUR
MULTIPLE_FACE
NO_FACE
FACE_MISMATCH
PROHIBITED_PROCESS
REMOTE_ACCESS_DETECTED
LOCKDOWN_FAILURE
LOCKDOWN_EXIT
CAMERA_DISABLED
MICROPHONE_DISABLED
SCREEN_CHANGE
SESSION_TIMEOUT

Each event should contain:

- session ID
- event type
- timestamp
- severity
- metadata

Severity:

INFO
WARNING
HIGH
CRITICAL

================================================== 30. FRONTEND STRUCTURE
======================

Organize the React frontend cleanly.

Suggested structure:

src/
components/
pages/
auth/
admin/
candidate/
interviewer/
exam/
interview/
layouts/
services/
hooks/
context/
routes/
utils/

Create:

AdminLayout
CandidateLayout
InterviewerLayout

ProtectedRoute

RoleProtectedRoute

AuthContext

API service layer

Do not put API calls randomly inside every component.

================================================== 31. UI REQUIREMENTS
===================

Make the UI attractive and unique.

Use Tailwind CSS.

Add:

- Smooth page transitions
- Card hover effects
- Button animations
- Loading skeletons
- Toast notifications
- Modal transitions
- Animated dashboard statistics
- Modern navigation
- Responsive tables
- Responsive cards
- Dark/light visual consistency
- Clean empty states
- Confirmation dialogs for destructive actions

Exam interface must prioritize usability over decoration.

The timer must always remain clearly visible.

================================================== 32. SECURITY
============

Implement:

- Password hashing
- JWT authentication
- Role-based authorization
- Input validation
- SQL injection protection
- Parameterized PostgreSQL queries
- CORS configuration
- Secure environment variables
- Rate limiting for authentication
- Session validation
- Server-side timing validation
- Server-side exam authorization
- Audit logging

Never expose:

- Passwords
- Password hashes
- Correct answers to candidates before submission
- Database credentials
- JWT signing secret
- Internal security configuration

================================================== 33. ERROR HANDLING
==================

Implement proper errors.

Frontend:

- Friendly messages
- Retry where appropriate
- Loading states
- Error states

Backend:

- Centralized error middleware
- HTTP status codes
- Structured errors
- Server logging

Never expose stack traces to normal users.

================================================== 34. TESTING
===========

After implementation, test the complete flow.

TEST 1:
Admin registration

TEST 2:
Admin login

TEST 3:
Create exam

TEST 4:
Create required questions

TEST 5:
Schedule exam

TEST 6:
Publish exam

TEST 7:
Candidate registration

TEST 8:
Candidate face registration

TEST 9:
Candidate login

TEST 10:
Candidate sees upcoming exam

TEST 11:
Candidate starts NONE exam

TEST 12:
Candidate completes exam

TEST 13:
Candidate starts NORMAL exam

TEST 14:
Candidate starts STRICT exam

TEST 15:
Windows lockdown authorization

TEST 16:
Unauthorized application detection

TEST 17:
Exam auto-submission

TEST 18:
Admin views result

TEST 19:
Interviewer creates interview

TEST 20:
Candidate sees interview

TEST 21:
Candidate face verification

TEST 22:
Candidate enters strict interview lockdown

TEST 23:
Interviewer joins interview

TEST 24:
Interviewer evaluates candidate

TEST 25:
Audit/proctoring events are recorded

================================================== 35. IMPORTANT IMPLEMENTATION ORDER
==================================

Do NOT attempt to implement everything randomly.

Follow this order:

PHASE 1
Inspect existing project.

PHASE 2
Fix existing backend/frontend/database errors.

PHASE 3
Complete authentication and role-based routing.

PHASE 4
Complete Admin dashboard.

PHASE 5
Complete Exam creation.

PHASE 6
Complete Question creation.

PHASE 7
Complete Exam scheduling and publishing.

PHASE 8
Complete Candidate dashboard.

PHASE 9
Complete Exam session engine.

PHASE 10
Complete result calculation.

PHASE 11
Complete Normal proctoring.

PHASE 12
Create Windows Lockdown Client architecture.

PHASE 13
Implement secure strict lockdown.

PHASE 14
Integrate Windows Lockdown Client with backend.

PHASE 15
Complete Candidate interview workflow.

PHASE 16
Implement candidate face registration.

PHASE 17
Implement face verification.

PHASE 18
Complete Interviewer dashboard.

PHASE 19
Complete interview scheduling.

PHASE 20
Complete interview room and evaluation.

PHASE 21
Integrate strict lockdown into interviews.

PHASE 22
Complete proctoring/audit logging.

PHASE 23
UI polish and animations.

PHASE 24
End-to-end testing.

================================================== 36. VERY IMPORTANT – DO NOT FAKE FUNCTIONALITY
==============================================

Do not create buttons that only display alerts.

Do not create fake API responses.

Do not hardcode exam results.

Do not hardcode candidates.

Do not fake face verification.

Do not fake lockdown status.

Do not claim Windows is locked if it is not actually locked.

Every major UI operation must communicate with the backend.

Every important security decision must be validated server-side.

================================================== 37. WINDOWS LOCKDOWN DEVELOPMENT MODE
=====================================

Because development is being done on a normal Windows machine, provide two modes:

DEVELOPMENT MODE:

- Allows easier testing.
- Shows lockdown status.
- Can simulate the lockdown client connection only where necessary.
- Does NOT falsely claim that OS lockdown is active.

PRODUCTION STRICT MODE:

- Requires actual Windows lockdown capability.
- Refuses to start strict exam/interview if lockdown cannot be established.

Clearly separate these modes using environment/configuration.

================================================== 38. LAUNCHER FLOW
=================

When strict mode is selected:

Candidate website:

"Start Exam"

↓

Backend creates secure session

↓

Website/launcher invokes Windows Lockdown Client

↓

Windows Client receives one-time session token

↓

Client authenticates with backend

↓

Backend verifies:

- Candidate
- Exam
- Session
- Time
- Proctoring level

↓

Client establishes lockdown

↓

Client reports:

LOCKDOWN_READY

↓

Backend marks:

lockdown_verified = true

↓

Exam starts

Do NOT allow strict exam start before lockdown_verified is true.

Use the same architecture for interviews.

================================================== 39. REMOTE APPLICATION DETECTION
================================

The system should additionally detect known remote-access/remote-control software.

Examples may include applications providing:

- Remote desktop
- Screen sharing
- Remote control
- Virtual machine access

Do NOT rely only on hardcoded process names.

Create a configurable prohibited-process policy.

Store detection events.

If a critical prohibited process is detected:

- Record event
- Apply configured response
- Notify backend
- Potentially terminate/lock the session according to policy

Do not terminate arbitrary processes.

Only act on explicitly configured/authorized security policies.

================================================== 40. SESSION HEARTBEAT
=====================

Strict sessions must send periodic heartbeat:

Windows Client
→ Backend

The backend should know:

- Client connected
- Lockdown active
- Candidate session active
- Last heartbeat
- Security status

If heartbeat stops unexpectedly:

- Mark session suspicious/disconnected
- Record event
- Apply configured policy

================================================== 41. FINAL EXPECTED USER EXPERIENCE
==================================

Admin:

Open website
→ Admin
→ Register/Login
→ Admin Dashboard
→ Create Exam
→ Add Questions
→ Schedule Exam
→ Select NONE/NORMAL/STRICT
→ Publish
→ Candidates attempt exam
→ Admin views results/proctoring

Candidate:

Open website
→ Candidate
→ Register/Login
→ Candidate Dashboard
→ Upcoming Exams
→ Start Exam

For NONE:
→ Browser exam

For NORMAL:
→ Browser + proctoring

For STRICT:
→ Windows Lockdown Client
→ OS lockdown
→ Exam
→ Submit
→ Exit lockdown

Candidate Interview:

Candidate
→ Register
→ Capture live face
→ Login
→ Upcoming Interview
→ Scheduled time
→ Live face verification
→ Windows lockdown
→ Wait for interviewer
→ Interview
→ End session

Interviewer:

Open website
→ Interviewer
→ Register/Login
→ Dashboard
→ Create Interview
→ Select Candidate
→ Schedule
→ Join at scheduled time
→ Conduct interview
→ Evaluate candidate
→ Submit evaluation

================================================== 42. DEVELOPMENT RULES
=====================

Before modifying code:

1. Inspect project structure.
2. Inspect package.json files.
3. Inspect backend entry point.
4. Inspect routes.
5. Inspect controllers.
6. Inspect middleware.
7. Inspect database schema.
8. Inspect frontend routes.
9. Inspect existing dashboards.
10. Identify what is already implemented.

Then create an implementation checklist.

After each major phase:

- Run the application.
- Run tests.
- Fix errors.
- Do not continue while fundamental errors remain.

Do not duplicate existing functionality.

Reuse existing APIs/components where appropriate.

================================================== 43. OUTPUT REQUIRED FROM YOU
============================

When you begin, first provide:

1. Current project structure discovered.
2. Existing functionality that is already complete.
3. Existing functionality that is incomplete.
4. Existing bugs/errors.
5. Database changes required.
6. Frontend changes required.
7. Backend changes required.
8. Windows Lockdown Client changes required.
9. Exact implementation phases.

Then start implementing Phase 1 onward.

Do not stop after generating a plan.

Actually modify the project files and implement the functionality.

After implementation, provide:

- Files created
- Files modified
- Database migrations
- API endpoints
- Frontend pages
- Windows client components
- How to run backend
- How to run frontend
- How to build/run Windows Lockdown Client
- Environment variables required
- Testing procedure
- Known limitations

================================================== 44. MOST IMPORTANT REQUIREMENT
==============================

The final system should NOT merely be an "exam website".

It must become a complete:

ONLINE ASSESSMENT + INTERVIEW + PROCTORING + WINDOWS LOCKDOWN SYSTEM.

The core requirement is:

NORMAL WEB ACCESS

- ROLE-BASED SYSTEM
- EXAMS
- INTERVIEWS
- FACE VERIFICATION
- PROCTORING
- STRICT WINDOWS LOCKDOWN
- RESULTS
- INTERVIEW EVALUATION
- AUDIT LOGGING

The strict lockdown requirement must be implemented using a proper Windows native/kiosk approach.

Do not pretend browser JavaScript can provide full OS lockdown.

Start by inspecting the existing project and then implement the system phase by phase.
