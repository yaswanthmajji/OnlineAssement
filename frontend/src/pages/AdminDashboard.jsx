import ExamList from "./ExamList";
import CreateExam from "./CreateExam";
import CreateQuestion from "./CreateQuestion";

function AdminDashboard() {
  return (
    <div>
      <h1>Admin Dashboard</h1>

      <p>Welcome, Administrator</p>

      <hr />

      <h2>Assessment Management</h2>

      <CreateExam />

      <hr />

      <ExamList />

      <hr />

      <CreateQuestion />

      <hr />

      <h2>Other Admin Functions</h2>

      <button>Manage Questions</button>

      <button>Manage Candidates</button>

      <hr />

      <h2>Interview Management</h2>

      <button>Manage Interviews</button>

      <button>View Interview Results</button>

      <hr />

      <h2>Reports</h2>

      <button>View Exam Results</button>

      <button>View Reports</button>
    </div>
  );
}

export default AdminDashboard;
