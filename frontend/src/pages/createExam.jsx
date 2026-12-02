import { useState } from "react";
import API from "../api/api";

function CreateExam() {
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    duration_minutes: "",
    total_marks: "",
    negative_marking: false,
    negative_marks: "",
    randomize_questions: false,
    randomize_options: false,
    lockdown_level: "NONE",
    proctoring_level: "NONE",
    status: "DRAFT",
  });

  const [message, setMessage] = useState("");

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setFormData({
      ...formData,
      [name]: type === "checkbox" ? checked : value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const token = localStorage.getItem("token");

      const response = await API.post(
        "/api/exams",
        {
          ...formData,
          duration_minutes: Number(formData.duration_minutes),
          total_marks: Number(formData.total_marks),
          negative_marks: Number(formData.negative_marks || 0),
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      setMessage(response.data.message);

      // Clear form after successful creation
      setFormData({
        title: "",
        description: "",
        duration_minutes: "",
        total_marks: "",
        negative_marking: false,
        negative_marks: "",
        randomize_questions: false,
        randomize_options: false,
        lockdown_level: "NONE",
        proctoring_level: "NONE",
        status: "DRAFT",
      });
    } catch (error) {
      console.error(error);

      setMessage(error.response?.data?.message || "Failed to create exam");
    }
  };

  return (
    <div>
      <h1>Create Exam</h1>

      <form onSubmit={handleSubmit}>
        <div>
          <label>Exam Title</label>
          <br />

          <input
            type="text"
            name="title"
            value={formData.title}
            onChange={handleChange}
            placeholder="Enter exam title"
            required
          />
        </div>

        <br />

        <div>
          <label>Description</label>
          <br />

          <textarea
            name="description"
            value={formData.description}
            onChange={handleChange}
            placeholder="Enter exam description"
          />
        </div>

        <br />

        <div>
          <label>Duration (minutes)</label>
          <br />

          <input
            type="number"
            name="duration_minutes"
            value={formData.duration_minutes}
            onChange={handleChange}
            placeholder="60"
            min="1"
            required
          />
        </div>

        <br />

        <div>
          <label>Total Marks</label>
          <br />

          <input
            type="number"
            name="total_marks"
            value={formData.total_marks}
            onChange={handleChange}
            placeholder="100"
            min="0"
            required
          />
        </div>

        <br />

        <div>
          <label>
            <input
              type="checkbox"
              name="negative_marking"
              checked={formData.negative_marking}
              onChange={handleChange}
            />
            Enable Negative Marking
          </label>
        </div>

        <br />

        <div>
          <label>Negative Marks</label>
          <br />

          <input
            type="number"
            name="negative_marks"
            value={formData.negative_marks}
            onChange={handleChange}
            placeholder="0"
            min="0"
            step="0.01"
          />
        </div>

        <br />

        <div>
          <label>
            <input
              type="checkbox"
              name="randomize_questions"
              checked={formData.randomize_questions}
              onChange={handleChange}
            />
            Randomize Questions
          </label>
        </div>

        <br />

        <div>
          <label>
            <input
              type="checkbox"
              name="randomize_options"
              checked={formData.randomize_options}
              onChange={handleChange}
            />
            Randomize Options
          </label>
        </div>

        <br />

        <div>
          <label>Lockdown Level</label>
          <br />

          <select
            name="lockdown_level"
            value={formData.lockdown_level}
            onChange={handleChange}
          >
            <option value="NONE">None</option>
            <option value="BASIC">Basic</option>
            <option value="STRICT">Strict</option>
          </select>
        </div>

        <br />

        <div>
          <label>Proctoring Level</label>
          <br />

          <select
            name="proctoring_level"
            value={formData.proctoring_level}
            onChange={handleChange}
          >
            <option value="NONE">None</option>
            <option value="BASIC">Basic</option>
            <option value="STRICT">Strict</option>
          </select>
        </div>

        <br />

        <div>
          <label>Exam Status</label>
          <br />

          <select name="status" value={formData.status} onChange={handleChange}>
            <option value="DRAFT">Draft</option>
            <option value="SCHEDULED">Scheduled</option>
            <option value="ACTIVE">Active</option>
            <option value="COMPLETED">Completed</option>
          </select>
        </div>

        <br />

        <button type="submit">Create Exam</button>
      </form>

      <p>{message}</p>
    </div>
  );
}

export default CreateExam;
