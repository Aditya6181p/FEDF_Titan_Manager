import { useState } from "react";
import API from "../services/api";
import sportsData from "../data/sportsData";

import "../styles/tournament.css";

function TournamentCreator({ organizerId, initialSportId }) {
  const sportKeys = Object.keys(sportsData);
  const defaultSportKey = initialSportId
    ? sportKeys.find((key) => sportsData[key].sportId === initialSportId) || sportKeys[0]
    : sportKeys[0];

  const [selectedSportKey, setSelectedSportKey] = useState(defaultSportKey);
  const [tournamentName, setTournamentName] = useState("");
  const [maxTeams, setMaxTeams] = useState(2);
  const [fixtureType, setFixtureType] = useState("Round Robin");
  const [tournamentDate, setTournamentDate] = useState("");
  const [venue, setVenue] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const selectedSport = sportsData[selectedSportKey];

  const handleCreateTournament = async (event) => {
    event.preventDefault();

    if (!tournamentName.trim()) {
      setMessage("Tournament name is required.");
      return;
    }

    if (maxTeams < 2) {
      setMessage("Please specify at least 2 teams for the tournament.");
      return;
    }

    try {
      setLoading(true);
      const response = await API.post("/tournaments", {
        tournamentName: tournamentName.trim(),
        sportId: selectedSport.sportId,
        sportName: selectedSport.sportName,
        tournamentDate: tournamentDate || null,
        venue: venue || null,
        organizerId: organizerId || "ORG001",
        fixtureType,
        maxTeams,
        visibility: "private",
      });

      setMessage(response.data.message || "Tournament created successfully.");
      setTournamentName("");
      setMaxTeams(2);
      setFixtureType("Round Robin");
      setTournamentDate("");
      setVenue("");
    } catch (error) {
      console.error("Tournament creation failed:", error);
      setMessage("Failed to create tournament. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="tournament-container">
      <div className="tournament-card">
        <h1>Create Tournament</h1>

        <form className="tournament-form" onSubmit={handleCreateTournament}>
          <select
            value={selectedSportKey}
            onChange={(e) => setSelectedSportKey(e.target.value)}
          >
            {sportKeys.map((key) => (
              <option key={key} value={key}>
                {sportsData[key].sportName} ({sportsData[key].sportId})
              </option>
            ))}
          </select>

          <input
            type="text"
            placeholder="Tournament Name"
            value={tournamentName}
            onChange={(e) => setTournamentName(e.target.value)}
            required
          />

          <input
            type="number"
            min="2"
            value={maxTeams}
            onChange={(e) => setMaxTeams(Number(e.target.value) || 2)}
            placeholder="Number of Teams"
            required
          />

          <input
            type="date"
            value={tournamentDate}
            onChange={(e) => setTournamentDate(e.target.value)}
          />

          <input
            type="text"
            placeholder="Venue"
            value={venue}
            onChange={(e) => setVenue(e.target.value)}
          />

          <select
            value={fixtureType}
            onChange={(e) => setFixtureType(e.target.value)}
          >
            <option value="Round Robin">Round Robin</option>
            <option value="Knockout">Knockout</option>
          </select>

          <button type="submit" disabled={loading}>
            {loading ? "Creating Tournament..." : "Create Tournament"}
          </button>
        </form>

        {message && <p className="tournament-message">{message}</p>}
      </div>
    </div>
  );
}

export default TournamentCreator;
