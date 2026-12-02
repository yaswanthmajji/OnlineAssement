import { useEffect, useState } from "react";
import API from "../api/api";

function ExamList() {
  const [exams, setExams] = useState([]);
  const [message, setMessage] = useState("");

  const fetchExams = async () => {
    try {
      const token = localStorage.getItem("token");

      const response = await API.get("/api/exams", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      setExams(response.data.exams);
    } catch (error) {
      console.error(error);

      setMessage(error.response?.data?.message || "Failed to fetch exams");
    }
  };

  useEffect(() => {
    fetchExams();
  }, []);

  return (
    <div>
      <h2>Created Exams</h2>

      {message && <p>{message}</p>}

      {exams.length === 0 ? (
        <p>No exams created yet.</p>
      ) : (
        exams.map((exam) => (
          <div key={exam.id}>
            <h3>{exam.title}</h3>

            <p>{exam.description}</p>

            <p>Duration: {exam.duration_minutes} minutes</p>

            <p>Total Marks: {exam.total_marks}</p>

            <p>Status: {exam.status}</p>

            <button>Manage Questions</button>

            <hr />
          </div>
        ))
      )}
    </div>
  );
}

export default ExamList;
