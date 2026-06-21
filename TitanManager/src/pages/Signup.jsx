import { useState } from "react";
import axios from "axios";
import { Link, useNavigate } from "react-router-dom";

function Signup() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    firstname: "",
    lastname: "",
    email: "",
    mobile: "",
    password: "",
  });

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
        "http://localhost:5000/api/auth/signup",
        formData
      );

      alert(res.data.message);

      navigate("/");
    } catch (error) {
      console.log(error);
      alert("Signup Failed");
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-hero">
        <p className="auth-badge">TITAN MANAGER</p>
        <h1>Start your team and tournament journey.</h1>
        <p className="auth-copy">
          Create your account to register squads, manage sports events, and see your fixtures in one place.
        </p>

        <ul className="auth-highlights">
          <li>Quick sign-up in under a minute</li>
          <li>Built for team and sports management</li>
          <li>Real-time event visibility</li>
        </ul>
      </section>

      <section className="auth-panel">
        <div className="form-card auth-card">
          <p className="eyebrow">Create account</p>
          <h2>Sign up</h2>
          <p className="muted-text">Join the Titan Manager community.</p>

          <form className="form" onSubmit={handleSubmit}>
            <label className="field-label" htmlFor="firstname">First Name</label>
            <input id="firstname" type="text" name="firstname" placeholder="First Name" onChange={handleChange} required />

            <label className="field-label" htmlFor="lastname">Last Name</label>
            <input id="lastname" type="text" name="lastname" placeholder="Last Name" onChange={handleChange} required />

            <label className="field-label" htmlFor="email">Email</label>
            <input id="email" type="email" name="email" placeholder="Email" onChange={handleChange} required />

            <label className="field-label" htmlFor="mobile">Mobile Number</label>
            <input id="mobile" type="text" name="mobile" placeholder="Mobile Number" onChange={handleChange} required />

            <label className="field-label" htmlFor="password">Password</label>
            <input id="password" type="password" name="password" placeholder="Password" onChange={handleChange} required />

            <button type="submit">Create account</button>

            <p className="auth-link-row">
              Already have an account?
              <Link to="/">Login</Link>
            </p>
          </form>
        </div>
      </section>
    </main>
  );
}

export default Signup;