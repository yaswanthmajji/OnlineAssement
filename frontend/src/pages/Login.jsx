import { useState } from "react";
import API from "../api/api";
import AdminDashboard from "./AdminDashboard";

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [user, setUser] = useState(null);
  const [message, setMessage] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();

    try {
      const response = await API.post("/api/auth/login", {
        email,
        password,
      });

      console.log("Login response:", response.data);

      localStorage.setItem("token", response.data.token);

      setUser(response.data.user);
      setMessage("Login successful!");
    } catch (error) {
      console.error(error);

      setMessage(error.response?.data?.message || "Login failed");
    }
  };

  // Show Admin Dashboard after ADMIN login
  if (user && user.role === "ADMIN") {
    return <AdminDashboard />;
  }

  return (
    <div>
      <h1>Online Assessment System</h1>

      <h2>Login</h2>

      <form onSubmit={handleLogin}>
        <div>
          <label>Email</label>
          <br />

          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter your email"
            required
          />
        </div>

        <br />

        <div>
          <label>Password</label>
          <br />

          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
            required
          />
        </div>

        <br />

        <button type="submit">Login</button>
      </form>

      <p>{message}</p>
    </div>
  );
}

export default Login;
