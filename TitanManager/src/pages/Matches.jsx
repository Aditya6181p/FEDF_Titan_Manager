import { useEffect, useState } from "react";
import Layout from "../components/Layout";
import sportsData from "../data/sportsData";
import API from "../services/api";
import { getStoredUser, getUserId, getUserName } from "../utils/session";

const DEFAULT_SPORT_KEY = Object.keys(sportsData)[0] || "";

function Matches() {
  const currentUser = getStoredUser();
  const currentUserId = getUserId(currentUser) || "guest";
  const currentUserName = getUserName(currentUser) || "Guest";
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [tournamentIdFilter, setTournamentIdFilter] = useState("");
  const [scores, setScores] = useState({});
  const [matchForm, setMatchForm] = useState({
    matchName: "",
    sportKey: DEFAULT_SPORT_KEY,
    matchDate: "",
    venue: "",
    status: "Scheduled",
    description: "",
  });

  const fetchMatches = async (tournamentId = "") => {
    setLoading(true);
    try {
      const url = tournamentId
        ? `/matches?tournamentId=${encodeURIComponent(tournamentId)}`
        : "/matches";
      const response = await API.get(url);
      const rawMatches = Array.isArray(response.data) ? response.data : [];
      setMatches(rawMatches);
      setMessage(
        tournamentId
          ? `Loaded fixtures for tournament ${tournamentId}`
          : "Loaded fixtures from the database"
      );
    } catch (error) {
      console.error("Failed to load fixtures from database:", error);
      setMatches([]);
      setMessage(
        error.response?.data?.message ||
          error.message ||
          "Unable to load fixtures from database."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMatches();
  }, []);

  const handleTournamentFilterChange = (event) => {
    setTournamentIdFilter(event.target.value);
  };

  const handleLoadTournamentMatches = async (event) => {
    event.preventDefault();
    await fetchMatches(tournamentIdFilter.trim());
  };

  const handleMatchChange = (event) => {
    setMatchForm({
      ...matchForm,
      [event.target.name]: event.target.value,
    });
  };

  const handleMatchSubmit = async (event) => {
    event.preventDefault();

    const selectedSport = sportsData[matchForm.sportKey];
    if (!selectedSport) {
      setMessage("Please select a valid sport for the fixture.");
      return;
    }

    const payload = {
      matchName: matchForm.matchName,
      sportId: selectedSport.sportId,
      sportName: selectedSport.sportName,
      matchDate: matchForm.matchDate,
      venue: matchForm.venue,
      status: matchForm.status,
      description: matchForm.description,
      createdBy: currentUserId,
      createdByName: currentUserName,
    };

    try {
      const response = await API.post("/matches", payload);
      setMessage(response.data.message || "Fixture registered successfully.");
      setMatchForm({
        matchName: "",
        sportKey: DEFAULT_SPORT_KEY,
        matchDate: "",
        venue: "",
        status: "Scheduled",
        description: "",
      });
      await fetchMatches();
    } catch (error) {
      console.error("Match registration failed:", error);
      const responseMessage =
        error.response?.data?.error ||
        error.response?.data?.message ||
        error.message ||
        "Failed to register the fixture. Check the database connection.";
      setMessage(responseMessage);
    }
  };

  return (
    <Layout>
      <div className="matches-page">
        <h1>Match Fixtures</h1>
        <p className="matches-subtitle">
          View upcoming fixtures stored in the database. Register new matches below and they will be retrieved automatically.
        </p>

        <div className="match-registration-panel">
          <h2>Register New Match</h2>
          <form className="match-form" onSubmit={handleMatchSubmit}>
            <input
              type="text"
              name="matchName"
              placeholder="Match Name"
              value={matchForm.matchName}
              onChange={handleMatchChange}
              required
            />

            <select
              name="sportKey"
              value={matchForm.sportKey}
              onChange={handleMatchChange}
              required
            >
              {Object.entries(sportsData).map(([key, sport]) => (
                <option key={key} value={key}>
                  {sport.sportName} ({sport.sportId})
                </option>
              ))}
            </select>

            <input
              type="date"
              name="matchDate"
              value={matchForm.matchDate}
              onChange={handleMatchChange}
              required
            />

            <input
              type="text"
              name="venue"
              placeholder="Venue"
              value={matchForm.venue}
              onChange={handleMatchChange}
              required
            />

            <select
              name="status"
              value={matchForm.status}
              onChange={handleMatchChange}
              required
            >
              <option value="Scheduled">Scheduled</option>
              <option value="Open">Open</option>
              <option value="Completed">Completed</option>
            </select>

            <textarea
              name="description"
              placeholder="Match description"
              value={matchForm.description}
              onChange={handleMatchChange}
            />

            <button type="submit">Register Match</button>
          </form>
          {message && <p className="match-message">{message}</p>}
        </div>

        <div className="match-filter-panel" style={{ marginBottom: 20 }}>
          <form onSubmit={handleLoadTournamentMatches} style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <input
              type="text"
              placeholder="Filter by Tournament ID"
              value={tournamentIdFilter}
              onChange={handleTournamentFilterChange}
              style={{ minWidth: 220 }}
            />
            <button type="submit">Load Tournament Matches</button>
            <button type="button" onClick={() => { setTournamentIdFilter(""); fetchMatches(); }}>
              Load All Matches
            </button>
          </form>
        </div>

        {loading ? (
          <div className="matches-empty">Loading fixtures…</div>
        ) : matches.length === 0 ? (
          <div className="matches-empty">
            No upcoming matches found. Register a new match above to store fixtures in the database.
          </div>
        ) : (
          <div className="matches-grid">
            {matches.map((event) => (
              <div key={event.matchId || event.eventId} className="match-card">
                <h2>{event.matchName || event.eventName}</h2>
                <p>
                  <strong>Tournament ID:</strong> {event.tournamentId || "N/A"}
                </p>
                <p>
                  <strong>Sport:</strong> {event.sportName}
                </p>
                <p>
                  <strong>Date:</strong> {event.matchDate || event.matchDate || "-"}
                </p>
                <p>
                  <strong>Venue:</strong> {event.venue}
                </p>
                <p>
                  <strong>Status:</strong> {event.status}
                </p>
                <p>
                  <strong>Teams:</strong> {event.teamA || "TBD"} vs {event.teamB || "TBD"}
                </p>
                {event.teamAScore !== null && event.teamBScore !== null ? (
                  <p>
                    <strong>Score:</strong> {event.teamAScore} - {event.teamBScore}
                  </p>
                ) : null}
                {event.winner ? (
                  <p>
                    <strong>Winner:</strong> {event.winner}
                  </p>
                ) : null}
                <p>
                  <strong>Created by:</strong> {event.createdByName}
                </p>
                {event.description && (
                  <p className="match-description">{event.description}</p>
                )}
                {event.status !== "Completed" && event.tournamentId ? (
                  <div style={{ marginTop: 12, display: 'grid', gap: 8 }}>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <input
                        type="number"
                        placeholder="Team A"
                        value={(scores[event.matchId] && scores[event.matchId].teamAScore) || ''}
                        onChange={(e) =>
                          setScores({
                            ...scores,
                            [event.matchId]: {
                              ...(scores[event.matchId] || {}),
                              teamAScore: Number(e.target.value),
                            },
                          })
                        }
                        style={{ width: 100 }}
                      />
                      <input
                        type="number"
                        placeholder="Team B"
                        value={(scores[event.matchId] && scores[event.matchId].teamBScore) || ''}
                        onChange={(e) =>
                          setScores({
                            ...scores,
                            [event.matchId]: {
                              ...(scores[event.matchId] || {}),
                              teamBScore: Number(e.target.value),
                            },
                          })
                        }
                        style={{ width: 100 }}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        const payload = {
                          matchId: event.matchId,
                          teamAScore: Number(scores[event.matchId]?.teamAScore) || 0,
                          teamBScore: Number(scores[event.matchId]?.teamBScore) || 0,
                          updatedBy: currentUserId,
                        };
                        try {
                          const response = await API.put('/matches/score', payload);
                          const winner = response?.data?.winner;
                          setMessage(
                            winner
                              ? `Score updated. Winner: ${winner}`
                              : 'Score updated successfully.'
                          );
                          await fetchMatches(tournamentIdFilter.trim());
                        } catch (error) {
                          console.error('Failed to update scores', error);
                          setMessage(
                            error.response?.data?.message ||
                              error.message ||
                              'Failed to update scores.'
                          );
                        }
                      }}
                    >
                      Update Scores
                    </button>
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}

export default Matches;
