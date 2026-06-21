import "../styles/sports.css";
import { useState } from "react";
import axios from "axios";
import { getUserId } from "../utils/session";

function RegistrationForm({
  sportName,
  sportId,
}) {

  const [teamName, setTeamName] =
    useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();

    const playerId = getUserId();

    if (!playerId) {
      alert("Please login first to register a team.");
      return;
    }

    try {

      await axios.post(
  "http://localhost:5000/api/teams/register",
        {
          playerId,
          sportId,
          teamName,
        }
      );

      alert(
        `${sportName} Registered Successfully`
      );

    } catch (error) {

      console.log(error);

      alert("Registration Failed");
    }
  };

  return (

    <div className="sport-container">

      <div className="sport-card">

        <h1>{sportName}</h1>

        <p>Sport ID: {sportId}</p>

        <form onSubmit={handleSubmit}>

          <input
            type="text"
            placeholder="Team Name"
            value={teamName}
            onChange={(e) =>
              setTeamName(e.target.value)
            }
            required
          />

          <button type="submit">
            Register
          </button>

        </form>

      </div>

    </div>
  );
}

export default RegistrationForm;