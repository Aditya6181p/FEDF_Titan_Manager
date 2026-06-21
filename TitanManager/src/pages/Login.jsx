import { useState } from "react";
import { useEffect } from "react";

import axios from "axios";

import {
  Link,
  useNavigate,
} from "react-router-dom";
import {
  isAuthenticated,
  persistSession,
} from "../utils/session";

function Login() {

  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  useEffect(() => {
    if (isAuthenticated()) {
      navigate("/dashboard");
    }
  }, [navigate]);

  const handleChange = (e) => {

    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {

    e.preventDefault();

    try {

      const res = await axios.post(
        "http://localhost:5000/api/auth/login",
        formData
      );
      const responseUser = res.data?.user || {};

      const sanitizedUser = {
        id: responseUser.id || responseUser.email,
        firstname: responseUser.firstname || "",
        lastname: responseUser.lastname || "",
        email: responseUser.email || formData.email,
        status: responseUser.status || "Active",
        role: responseUser.role || "user",
      };

      persistSession({
        token: res.data?.token,
        user: sanitizedUser,
      });

      alert("Login Successful");

      navigate("/dashboard");

    } catch (error) {

      console.log(error);

      alert("Login Failed");
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-hero">
        <p className="auth-badge">TITAN MANAGER</p>
        <h1>Welcome back to your sports event hub.</h1>
        <p className="auth-copy">
          Organize tournaments, manage registrations, and track fixtures in one sleek dashboard.
        </p>

        <ul className="auth-highlights">
          <li>Fast team registration</li>
          <li>Live event updates</li>
          <li>Simple fixtures and results tracking</li>
        </ul>
      </section>

      <section className="auth-panel">
        <div className="form-card auth-card">
          <p className="eyebrow">Login</p>
          <h2>Access your account</h2>
          <p className="muted-text">Use your email and password to continue.</p>

          <form className="form" onSubmit={handleSubmit}>
            <label className="field-label" htmlFor="email">Email address</label>
            <input
              id="email"
              type="email"
              name="email"
              placeholder="Enter Email"
              value={formData.email}
              onChange={handleChange}
              required
            />

            <label className="field-label" htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              name="password"
              placeholder="Enter Password"
              value={formData.password}
              onChange={handleChange}
              required
            />

            <button type="submit">Login</button>

            <p className="auth-link-row">
              Don’t have an account?
              <Link to="/signup">Create one</Link>
            </p>
          </form>
        </div>
      </section>
    </main>
  );
}

export default Login; 