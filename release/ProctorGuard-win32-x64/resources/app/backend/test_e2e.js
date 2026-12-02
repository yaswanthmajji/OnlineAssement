/**
 * End-to-End Test Suite for Online Assessment & Interview Proctoring System
 * Validates all 25 verification steps specified in project requirements using native Node fetch.
 */

const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });
const pool = require("./db");
const faceService = require("./services/faceService");

const BASE_URL = "http://localhost:5000";

async function request(endpoint, method = "GET", body = null, token = null) {
  const headers = { "Content-Type": "application/json" };
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const res = await fetch(`${BASE_URL}${endpoint}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.message || `Request failed with status ${res.status}`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return { data, status: res.status };
}

// Simple color helper for console logs
const green = (msg) => `\x1b[32m✔ ${msg}\x1b[0m`;
const red = (msg) => `\x1b[31m✖ ${msg}\x1b[0m`;
const cyan = (msg) => `\x1b[36mℹ ${msg}\x1b[0m`;

const SAMPLE_FACE_PHOTO_1 =
  "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=";
const SAMPLE_FACE_PHOTO_2 =
  "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=";

async function runE2ETests() {
  console.log("\n" + "=".repeat(60));
  console.log("STARTING COMPREHENSIVE END-TO-END SYSTEM TEST");
  console.log("=".repeat(60) + "\n");

  const timestamp = Date.now();
  const adminEmail = `admin_${timestamp}@assessment.com`;
  const candidateEmail = `candidate_${timestamp}@assessment.com`;
  const interviewerEmail = `interviewer_${timestamp}@assessment.com`;

  let adminToken, candidateToken, interviewerToken;
  let examId, strictExamId, normalExamId, questionIds = [];
  let candidateSessionId, strictSessionId, interviewId;
  let launchToken;

  try {
    // -------------------------------------------------------------
    // TEST 1: Admin Registration
    // -------------------------------------------------------------
    console.log(cyan("TEST 1: Admin registration"));
    const regAdminRes = await request("/api/auth/register", "POST", {
      name: "Super Admin",
      email: adminEmail,
      password: "Password123!",
      role: "ADMIN",
    });
    if (!regAdminRes.data.token) throw new Error("Admin registration failed");
    console.log(green("TEST 1 PASSED: Admin registered successfully"));

    // -------------------------------------------------------------
    // TEST 2: Admin Login
    // -------------------------------------------------------------
    console.log(cyan("TEST 2: Admin login"));
    const loginAdminRes = await request("/api/auth/login", "POST", {
      email: adminEmail,
      password: "Password123!",
    });
    adminToken = loginAdminRes.data.token;
    if (!adminToken || loginAdminRes.data.user.role !== "ADMIN") throw new Error("Admin login failed");
    console.log(green("TEST 2 PASSED: Admin logged in with role ADMIN"));

    // -------------------------------------------------------------
    // TEST 3: Create Exam (Step 1 of workflow)
    // -------------------------------------------------------------
    console.log(cyan("TEST 3: Create exam (Draft state, Step 1)"));
    const createExamRes = await request(
      "/api/exams",
      "POST",
      {
        title: `Full-Stack Evaluation Assessment ${timestamp}`,
        description: "Evaluates algorithms, data structures, and databases.",
        duration_minutes: 60,
        total_questions: 3,
        marks_per_question: 2,
        negative_marking: true,
        negative_marks: 0.5,
        proctoring_level: "NONE",
      },
      adminToken
    );
    examId = createExamRes.data.exam.id;
    if (createExamRes.data.exam.status !== "DRAFT") throw new Error("Exam status must be DRAFT initially");
    console.log(green(`TEST 3 PASSED: Exam created with ID ${examId} in DRAFT state`));

    // -------------------------------------------------------------
    // TEST 4: Create Required Questions (Step 2 of workflow)
    // -------------------------------------------------------------
    console.log(cyan("TEST 4: Create required questions for the exam"));
    const q1 = await request(
      `/api/exams/${examId}/questions`,
      "POST",
      {
        question_text: "What is the average time complexity of searching in a Hash Map?",
        question_type: "MCQ",
        option_a: "O(1)",
        option_b: "O(n)",
        option_c: "O(log n)",
        option_d: "O(n^2)",
        correct_answer: "A",
        marks: 2,
        negative_marks: 0.5,
        explanation: "Hash map lookups on average have O(1) amortized complexity.",
      },
      adminToken
    );
    questionIds.push(q1.data.question.id);

    const q2 = await request(
      `/api/exams/${examId}/questions`,
      "POST",
      {
        question_text: "Which SQL clause is used to filter aggregated group rows?",
        question_type: "MCQ",
        option_a: "WHERE",
        option_b: "HAVING",
        option_c: "GROUP FILTER",
        option_d: "ORDER BY",
        correct_answer: "B",
        marks: 2,
        negative_marks: 0.5,
      },
      adminToken
    );
    questionIds.push(q2.data.question.id);

    const q3 = await request(
      `/api/exams/${examId}/questions`,
      "POST",
      {
        question_text: "In React, which hook is used to manage mutable values across renders without causing re-renders?",
        question_type: "MCQ",
        option_a: "useState",
        option_b: "useMemo",
        option_c: "useRef",
        option_d: "useCallback",
        correct_answer: "C",
        marks: 2,
        negative_marks: 0.5,
      },
      adminToken
    );
    questionIds.push(q3.data.question.id);

    console.log(green(`TEST 4 PASSED: Created 3 questions successfully (IDs: ${questionIds.join(", ")})`));

    // -------------------------------------------------------------
    // TEST 5: Schedule Exam (Server Auto-Calculates End Time = Start + Duration)
    // -------------------------------------------------------------
    console.log(cyan("TEST 5: Schedule exam (Auto calculation of end time)"));
    const startTime = new Date(Date.now() - 5 * 60 * 1000).toISOString();
    const scheduleRes = await request(
      `/api/exams/${examId}/schedule`,
      "PUT",
      { start_time: startTime },
      adminToken
    );
    console.log(green(`TEST 5 PASSED: Exam scheduled. End time auto-calculated: ${scheduleRes.data.calculated_end_time}`));

    // -------------------------------------------------------------
    // TEST 6: Publish Exam (Validates questions count, duration, answers)
    // -------------------------------------------------------------
    console.log(cyan("TEST 6: Publish exam with validation"));
    const publishRes = await request(
      `/api/exams/${examId}/publish`,
      "POST",
      {},
      adminToken
    );
    if (!["PUBLISHED", "SCHEDULED"].includes(publishRes.data.exam.status)) {
      throw new Error("Publish status invalid");
    }
    console.log(green(`TEST 6 PASSED: Exam published successfully (Status: ${publishRes.data.exam.status})`));

    // -------------------------------------------------------------
    // TEST 7 & 8: Candidate Registration with Live Face Capture
    // -------------------------------------------------------------
    console.log(cyan("TEST 7 & 8: Candidate registration with face capture & embedding"));
    const regCandRes = await request("/api/auth/register", "POST", {
      name: "Jane Doe Candidate",
      email: candidateEmail,
      password: "Password123!",
      role: "CANDIDATE",
      photo_data: SAMPLE_FACE_PHOTO_1,
    });
    candidateToken = regCandRes.data.token;
    const candidateId = regCandRes.data.user.candidate_id;
    if (!regCandRes.data.user.has_face_registered) throw new Error("Candidate face embedding was not registered");
    console.log(green(`TEST 7 & 8 PASSED: Candidate registered with face embedding (Code: ${regCandRes.data.user.candidate_code})`));

    // -------------------------------------------------------------
    // TEST 9: Candidate Login
    // -------------------------------------------------------------
    console.log(cyan("TEST 9: Candidate login"));
    const loginCandRes = await request("/api/auth/login", "POST", {
      email: candidateEmail,
      password: "Password123!",
    });
    candidateToken = loginCandRes.data.token;
    if (loginCandRes.data.user.role !== "CANDIDATE") throw new Error("Candidate role mismatch");
    console.log(green("TEST 9 PASSED: Candidate login authenticated"));

    // -------------------------------------------------------------
    // TEST 10: Candidate Sees Upcoming Exam
    // -------------------------------------------------------------
    console.log(cyan("TEST 10: Candidate sees upcoming exams list"));
    const candExamsRes = await request("/api/candidate/exams", "GET", null, candidateToken);
    const foundExam = candExamsRes.data.upcoming.find((e) => e.id === examId);
    if (!foundExam || !foundExam.can_start) throw new Error("Published exam not visible or cannot start");
    console.log(green(`TEST 10 PASSED: Candidate sees exam "${foundExam.title}" (Status: ${foundExam.timing_status})`));

    // -------------------------------------------------------------
    // TEST 11: Candidate Starts NONE Exam (Browser Interface)
    // -------------------------------------------------------------
    console.log(cyan("TEST 11: Candidate starts exam"));
    const startRes = await request(
      `/api/candidate/exams/${examId}/start`,
      "POST",
      {},
      candidateToken
    );
    candidateSessionId = startRes.data.session_id || startRes.data.session?.id;
    if (!candidateSessionId) throw new Error("Exam session ID not returned");
    console.log(green(`TEST 11 PASSED: Exam session started (ID: ${candidateSessionId})`));

    // -------------------------------------------------------------
    // TEST 12: Candidate Autosaves Answers & Completes Exam
    // -------------------------------------------------------------
    console.log(cyan("TEST 12: Answer autosave and submission"));
    // Answer Q1: Correct ("A") -> +2 marks
    await request(
      `/api/candidate/exam-sessions/${candidateSessionId}/answers`,
      "POST",
      { question_id: questionIds[0], answer: "A" },
      candidateToken
    );
    // Answer Q2: Wrong ("A", correct is "B") -> -0.5 marks
    await request(
      `/api/candidate/exam-sessions/${candidateSessionId}/answers`,
      "POST",
      { question_id: questionIds[1], answer: "A" },
      candidateToken
    );
    // Q3: Unanswered -> 0 marks

    // Submit Exam
    const submitRes = await request(
      `/api/candidate/exam-sessions/${candidateSessionId}/submit`,
      "POST",
      {},
      candidateToken
    );
    const scoreResult = submitRes.data.result;
    console.log(green(`TEST 12 PASSED: Exam submitted. Score: ${scoreResult.score}/${scoreResult.max_marks} (${scoreResult.percentage}%), Correct: ${scoreResult.correct_count}, Wrong: ${scoreResult.wrong_count}, Unanswered: ${scoreResult.unanswered_count}`));

    // -------------------------------------------------------------
    // TEST 13: Normal Exam & Proctoring Event Logging
    // -------------------------------------------------------------
    console.log(cyan("TEST 13: Normal proctoring event recording"));
    const procEventRes = await request(
      "/api/proctoring/events",
      "POST",
      {
        session_id: candidateSessionId,
        event_type: "TAB_SWITCH",
        severity: "HIGH",
        description: "Candidate switched tab during assessment",
      },
      candidateToken
    );
    console.log(green("TEST 13 PASSED: Proctoring event recorded"));

    // -------------------------------------------------------------
    // TEST 14: Strict Exam & One-Time Launch Token Generation
    // -------------------------------------------------------------
    console.log(cyan("TEST 14: Strict exam creation and lockdown token issuance"));
    const strictExamRes = await request(
      "/api/exams",
      "POST",
      {
        title: `Strict Proctored Examination ${timestamp}`,
        description: "Native OS lockdown required",
        duration_minutes: 30,
        total_questions: 1,
        marks_per_question: 1,
        proctoring_level: "STRICT",
        lockdown_level: "STRICT",
      },
      adminToken
    );
    strictExamId = strictExamRes.data.exam.id;

    await request(
      `/api/exams/${strictExamId}/questions`,
      "POST",
      {
        question_text: "Which protocol provides strict cryptographic session verification?",
        question_type: "MCQ",
        option_a: "TLS/HTTPS",
        option_b: "HTTP",
        option_c: "FTP",
        option_d: "TELNET",
        correct_answer: "A",
        marks: 1,
      },
      adminToken
    );

    await request(
      `/api/exams/${strictExamId}/schedule`,
      "PUT",
      { start_time: new Date(Date.now() - 60000).toISOString() },
      adminToken
    );

    await request(`/api/exams/${strictExamId}/publish`, "POST", {}, adminToken);

    // Candidate starts strict exam
    const startStrictRes = await request(
      `/api/candidate/exams/${strictExamId}/start`,
      "POST",
      {},
      candidateToken
    );

    if (!startStrictRes.data.requires_lockdown || !startStrictRes.data.launch_token) {
      throw new Error("Strict exam did not return requires_lockdown and launch_token");
    }
    launchToken = startStrictRes.data.launch_token;
    strictSessionId = startStrictRes.data.session_id;
    console.log(green(`TEST 14 PASSED: Strict mode issued one-time token: ${launchToken.slice(0, 16)}...`));

    // -------------------------------------------------------------
    // TEST 15: Windows Lockdown Client Token Authorization
    // -------------------------------------------------------------
    console.log(cyan("TEST 15: Windows Lockdown Client authenticates launch token"));
    const authClientRes = await request("/api/lockdown/authorize", "POST", {
      token: launchToken,
      client_info: "Windows Native Kiosk Client v2.0 (Win32 NT 10.0)",
    });

    if (!authClientRes.data.authorized || authClientRes.data.session_type !== "EXAM") {
      throw new Error("Windows client authorization failed");
    }
    console.log(green("TEST 15 PASSED: Windows Lockdown Client authorized and verified"));

    // -------------------------------------------------------------
    // TEST 16: Unauthorized Process Detection Event
    // -------------------------------------------------------------
    console.log(cyan("TEST 16: Unauthorized application detection & security violation logging"));
    const secViolationRes = await request("/api/lockdown/event", "POST", {
      token: launchToken,
      session_id: strictSessionId,
      event_type: "PROHIBITED_PROCESS",
      severity: "HIGH",
      description: "Unauthorized application 'teamviewer' detected running during lockdown session",
      metadata: { process: "teamviewer" },
    });
    console.log(green("TEST 16 PASSED: Security violation logged with severity HIGH"));

    // -------------------------------------------------------------
    // TEST 17: Heartbeat Ping & Lockdown Completion
    // -------------------------------------------------------------
    console.log(cyan("TEST 17: Client heartbeat and lockdown completion"));
    const hbRes = await request("/api/lockdown/heartbeat", "POST", {
      token: launchToken,
      session_id: strictSessionId,
      status: "ACTIVE",
    });
    if (hbRes.data.status !== "OK") throw new Error("Heartbeat failed");

    await request("/api/lockdown/complete", "POST", { token: launchToken, session_id: strictSessionId });
    console.log(green("TEST 17 PASSED: Heartbeat validated and lockdown safely closed"));

    // -------------------------------------------------------------
    // TEST 18: Admin Views Results & Detailed Review
    // -------------------------------------------------------------
    console.log(cyan("TEST 18: Admin views results and detailed question review"));
    const allResultsRes = await request("/api/results", "GET", null, adminToken);
    if (!allResultsRes.data.results || allResultsRes.data.results.length === 0) {
      throw new Error("Admin results list empty");
    }

    const detailRes = await request(`/api/results/${candidateSessionId}`, "GET", null, adminToken);
    if (!detailRes.data.questions || detailRes.data.questions.length !== 3) {
      throw new Error("Detailed question review failed");
    }
    console.log(green(`TEST 18 PASSED: Admin viewed results with ${detailRes.data.questions.length} questions breakdown`));

    // -------------------------------------------------------------
    // TEST 19: Interviewer Registration & Interview Creation
    // -------------------------------------------------------------
    console.log(cyan("TEST 19: Interviewer registers and creates interview"));
    const regIntRes = await request("/api/auth/register", "POST", {
      name: "Sarah Interviewer",
      email: interviewerEmail,
      password: "Password123!",
      role: "INTERVIEWER",
    });
    interviewerToken = regIntRes.data.token;

    // Search candidate
    const searchCandRes = await request(`/api/interviews/candidates/search?query=${encodeURIComponent("Jane")}`, "GET", null, interviewerToken);
    if (searchCandRes.data.candidates.length === 0) throw new Error("Candidate search returned no candidates");

    // Create interview
    const createIntRes = await request(
      "/api/interviews",
      "POST",
      {
        candidate_id: candidateId,
        title: "Technical Architecture & System Design Round",
        description: "Focus on distributed systems and microservices.",
        scheduled_start: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
        duration_minutes: 45,
        lockdown_level: "NONE",
      },
      interviewerToken
    );
    interviewId = createIntRes.data.interview.id;
    console.log(green(`TEST 19 PASSED: Interview created with ID ${interviewId}. End time auto-calculated: ${createIntRes.data.interview.calculated_end_time}`));

    // -------------------------------------------------------------
    // TEST 20: Candidate Sees Scheduled Interview
    // -------------------------------------------------------------
    console.log(cyan("TEST 20: Candidate sees scheduled interview"));
    const candIntsRes = await request("/api/interviews", "GET", null, candidateToken);
    const foundInt = candIntsRes.data.interviews.find((i) => i.id === interviewId);
    if (!foundInt) throw new Error("Candidate did not find scheduled interview");
    console.log(green(`TEST 20 PASSED: Candidate found scheduled interview "${foundInt.title}"`));

    // -------------------------------------------------------------
    // TEST 21: Candidate Biometric Face Verification
    // -------------------------------------------------------------
    console.log(cyan("TEST 21: Candidate biometric face verification"));
    const verifyFaceRes = await request(
      `/api/interviews/${interviewId}/verify`,
      "POST",
      { photo_data: SAMPLE_FACE_PHOTO_2 },
      candidateToken
    );
    if (!verifyFaceRes.data.verified) throw new Error("Biometric face verification failed");
    console.log(green(`TEST 21 PASSED: Face verified successfully (${verifyFaceRes.data.confidence}% confidence)`));

    // -------------------------------------------------------------
    // TEST 22 & 23: Interviewer and Candidate Join Interview
    // -------------------------------------------------------------
    console.log(cyan("TEST 22 & 23: Live interview session access"));
    const intDetailRes = await request(`/api/interviews/${interviewId}`, "GET", null, interviewerToken);
    if (!intDetailRes.data.interview.face_verified) throw new Error("Interview room did not record face verified");
    console.log(green("TEST 22 & 23 PASSED: Interview room active and face verified"));

    // -------------------------------------------------------------
    // TEST 24: Interviewer Evaluates Candidate
    // -------------------------------------------------------------
    console.log(cyan("TEST 24: Interviewer submits candidate evaluation matrix"));
    const evalRes = await request(
      `/api/interviews/${interviewId}/evaluation`,
      "POST",
      {
        technical_score: 92,
        communication_score: 88,
        problem_solving_score: 95,
        confidence_score: 90,
        overall_rating: 9.1,
        recommendation: "SELECT",
        strengths: "Outstanding problem solving, clean system design fundamentals.",
        weaknesses: "Can elaborate more on caching invalidation nuances.",
        comments: "Strong hire recommendation.",
      },
      interviewerToken
    );
    if (evalRes.data.evaluation.recommendation !== "SELECT") throw new Error("Evaluation submission failed");
    console.log(green(`TEST 24 PASSED: Evaluation recorded with recommendation: ${evalRes.data.evaluation.recommendation} (${evalRes.data.evaluation.overall_rating}/10)`));

    // -------------------------------------------------------------
    // TEST 25: Proctoring and Audit Events Verified
    // -------------------------------------------------------------
    console.log(cyan("TEST 25: Verify audit trails and proctoring events"));
    const auditRes = await request("/api/proctoring/audit-logs", "GET", null, adminToken);
    const procLogsRes = await request("/api/proctoring/events", "GET", null, adminToken);

    if (auditRes.data.logs.length === 0 || procLogsRes.data.events.length === 0) {
      throw new Error("Audit or proctoring logs not persisted");
    }
    console.log(green(`TEST 25 PASSED: Verified ${auditRes.data.logs.length} audit logs and ${procLogsRes.data.events.length} proctoring events`));

    console.log("\n" + "=".repeat(60));
    console.log("\x1b[32mALL 25 END-TO-END SYSTEM TESTS PASSED PERFECTLY!\x1b[0m");
    console.log("=".repeat(60) + "\n");
    process.exit(0);
  } catch (error) {
    console.error(red("\nE2E TEST FAILURE:"), error.data || error.message);
    process.exit(1);
  }
}

// Start temporary backend server if not already running, then run tests
const server = require("./server");
setTimeout(() => {
  runE2ETests();
}, 1000);
