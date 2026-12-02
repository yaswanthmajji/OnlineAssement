import { useState } from "react";
import API from "../api/api";

function CreateQuestion() {
  const [formData, setFormData] = useState({
    question_text: "",
    question_type: "MCQ",
    option_a: "",
    option_b: "",
    option_c: "",
    option_d: "",
    correct_answer: "",
    marks: "",
    negative_marks: "",
  });

  const [message, setMessage] = useState("");

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData({
      ...formData,
      [name]: value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const token = localStorage.getItem("token");

      const response = await API.post(
        "/api/questions",
        {
          ...formData,
          marks: Number(formData.marks),
          negative_marks: Number(formData.negative_marks || 0),
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      setMessage(response.data.message);

      setFormData({
        question_text: "",
        question_type: "MCQ",
        option_a: "",
        option_b: "",
        option_c: "",
        option_d: "",
        correct_answer: "",
        marks: "",
        negative_marks: "",
      });
    } catch (error) {
      console.error(error);

      setMessage(error.response?.data?.message || "Failed to create question");
    }
  };

  return (
    <div>
      <h1>Create Question</h1>

      <form onSubmit={handleSubmit}>
        <div>
          <label>Question</label>
          <br />
          <textarea
            name="question_text"
            value={formData.question_text}
            onChange={handleChange}
            placeholder="Enter question"
            required
          />
        </div>

        <br />

        <div>
          <label>Question Type</label>
          <br />

          <select
            name="question_type"
            value={formData.question_type}
            onChange={handleChange}
          >
            <option value="MCQ">MCQ</option>
            <option value="TRUE_FALSE">True / False</option>
            <option value="DESCRIPTIVE">Descriptive</option>
          </select>
        </div>

        <br />

        <div>
          <label>Option A</label>
          <br />
          <input
            type="text"
            name="option_a"
            value={formData.option_a}
            onChange={handleChange}
            placeholder="Option A"
          />
        </div>

        <br />

        <div>
          <label>Option B</label>
          <br />
          <input
            type="text"
            name="option_b"
            value={formData.option_b}
            onChange={handleChange}
            placeholder="Option B"
          />
        </div>

        <br />

        <div>
          <label>Option C</label>
          <br />
          <input
            type="text"
            name="option_c"
            value={formData.option_c}
            onChange={handleChange}
            placeholder="Option C"
          />
        </div>

        <br />

        <div>
          <label>Option D</label>
          <br />
          <input
            type="text"
            name="option_d"
            value={formData.option_d}
            onChange={handleChange}
            placeholder="Option D"
          />
        </div>

        <br />

        <div>
          <label>Correct Answer</label>
          <br />

          <select
            name="correct_answer"
            value={formData.correct_answer}
            onChange={handleChange}
          >
            <option value="">Select Correct Answer</option>
            <option value="A">A</option>
            <option value="B">B</option>
            <option value="C">C</option>
            <option value="D">D</option>
          </select>
        </div>

        <br />

        <div>
          <label>Marks</label>
          <br />

          <input
            type="number"
            name="marks"
            value={formData.marks}
            onChange={handleChange}
            min="0"
            step="0.01"
            placeholder="2"
            required
          />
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
            min="0"
            step="0.01"
            placeholder="0"
          />
        </div>

        <br />

        <button type="submit">Create Question</button>
      </form>

      <p>{message}</p>
    </div>
  );
}

export default CreateQuestion;
