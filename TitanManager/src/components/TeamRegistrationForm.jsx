import { useEffect, useState } from "react";
import API from "../services/api";
import sportsData from "../data/sportsData";

import "../styles/form.css";

function generateRoundRobinFixtures(teams) {
  const shuffled = [...teams].sort(() => Math.random() - 0.5);
  const fixtures = [];

  for (let index = 0; index < shuffled.length; index += 2) {
    const home = shuffled[index];
    const away = shuffled[index + 1] || null;

    fixtures.push({
      id: `FIX${Date.now()}${index}`,
      home: home?.teamName || "TBD",
      away: away ? away.teamName : "BYE",
      homeScore: away ? null : 0,
      awayScore: away ? null : 0,
      winner: away ? null : home?.teamName || null,
      status: away ? "Scheduled" : "Completed",
    });
  }

  return fixtures;
}

function TeamRegistrationForm({

  sport,
  event,
  onTeamRegistered,

}) {

  const [selectedSportKey, setSelectedSportKey] = useState(Object.keys(sportsData)[0] || "");
  const [teamName, setTeamName] =
    useState("");

  useEffect(() => {
    if (!event || !sport?.sportId) {
      return;
    }

    const matchingKey = Object.keys(sportsData).find(
      (key) => sportsData[key].sportId === sport.sportId
    );

    if (matchingKey && matchingKey !== selectedSportKey) {
      setSelectedSportKey(matchingKey);
    }
  }, [event, sport, selectedSportKey]);

  const currentSport = event
    ? (sport && sport.sportId ? sport : sportsData[selectedSportKey] || Object.values(sportsData)[0])
    : sport;

  const isSportLocked = Boolean(event && currentSport?.sportId);

  const [players, setPlayers] =
    useState(() =>
      Array(currentSport?.playersRequired || 0).fill("")
    );

  const [extras, setExtras] =
    useState(() =>
      Array(currentSport?.extraPlayers || 0).fill("")
    );

  const [tournaments, setTournaments] = useState([]);
  const [selectedTournamentId, setSelectedTournamentId] = useState("");

  useEffect(() => {
    if (!currentSport) {
      return;
    }

    async function loadTournaments() {
      try {
        const response = await API.get("/tournaments");
        const found = Array.isArray(response.data) ? response.data : [];
        const filtered = found.filter(
          (tournament) => tournament.sportId === currentSport.sportId
        );
        setTournaments(filtered);
      } catch (error) {
        console.error("Failed to load tournaments:", error);
        setTournaments([]);
      }
    }

    loadTournaments();
  }, [currentSport]);

  useEffect(() => {
    if (!currentSport) {
      return;
    }

    setPlayers(Array(currentSport.playersRequired || 0).fill(""));
    setExtras(Array(currentSport.extraPlayers || 0).fill(""));
  }, [currentSport]);

  const handlePlayerChange = (
    index,
    value
  ) => {

    const updated = [...players];

    updated[index] = value;

    setPlayers(updated);
  };

  const handleExtraChange = (
    index,
    value
  ) => {

    const updated = [...extras];

    updated[index] = value;

    setExtras(updated);
  };

const handleSubmit = async (e) => {

  e.preventDefault();

  if (event) {
    const trimmedTeamName = teamName.trim();
    const selectedSport = currentSport;

    if (!selectedSport) {
      alert("Please select a valid sport for this team.");
      return;
    }

    if (!trimmedTeamName) {
      alert("Please enter a team name.");
      return;
    }

    const existingTeams = Array.isArray(event.registeredTeams) ? event.registeredTeams : [];
    const duplicate = existingTeams.some(
      (registeredTeam) =>
        String(registeredTeam.teamName || "").toLowerCase() === trimmedTeamName.toLowerCase() &&
        String(registeredTeam.sportId || "").toLowerCase() === String(selectedSport.sportId).toLowerCase()
    );

    if (duplicate) {
      alert("This team is already registered for this sport in this event.");
      return;
    }

    const teamEntry = {
      teamId: `TM${Date.now()}`,
      teamName: trimmedTeamName,
      sportId: selectedSport.sportId,
      sportName: selectedSport.sportName,
      players: players.filter(Boolean),
      extras: extras.filter(Boolean),
    };

    const nextTeams = [...existingTeams, teamEntry];
    const maxTeams = Number(event.maxTeams || 2);
    const sportGroups = event.teamsBySport && typeof event.teamsBySport === "object"
      ? { ...event.teamsBySport }
      : {};

    const currentGroup = sportGroups[selectedSport.sportId] || {
      sportId: selectedSport.sportId,
      sportName: selectedSport.sportName,
      registeredTeams: [],
      fixtures: [],
    };

    const nextSportTeams = [...(currentGroup.registeredTeams || []), teamEntry];
    let nextFixtures = Array.isArray(currentGroup.fixtures) ? [...currentGroup.fixtures] : [];

    if (nextSportTeams.length >= maxTeams && nextFixtures.length === 0) {
      nextFixtures = generateRoundRobinFixtures(nextSportTeams);
    }

    sportGroups[selectedSport.sportId] = {
      ...currentGroup,
      registeredTeams: nextSportTeams,
      fixtures: nextFixtures,
    };

    const updatedEvent = {
      ...event,
      registeredTeams: nextTeams,
      teamsBySport: sportGroups,
      fixtures: [
        ...(Array.isArray(event.fixtures) ? event.fixtures : []),
        ...nextFixtures.filter(
          (fixture) => !(Array.isArray(event.fixtures) ? event.fixtures : []).some((existing) => existing.id === fixture.id)
        ),
      ],
      status: nextSportTeams.length >= maxTeams ? "In Progress" : "Open",
    };

    if (typeof onTeamRegistered === "function") {
      onTeamRegistered(updatedEvent);
    }

    alert(`Team ${trimmedTeamName} registered for ${selectedSport.sportName} in ${event.eventName}.`);
    setTeamName("");
    setPlayers(Array(selectedSport.playersRequired || 0).fill(""));
    setExtras(Array(selectedSport.extraPlayers || 0).fill(""));
    return;
  }

  try {

    const payload = {
      tournamentId: selectedTournamentId,
      teamName,
      sportId: currentSport?.sportId,
      sportName: currentSport?.sportName,
      players,
      extras,
    };

    console.log(
      "SENDING:"
    );

    console.log(payload);

    const res =
      await API.post(

        "/teams/register",

        payload

      );

    console.log(
      res.data
    );

    alert(

      `
      ${res.data.message}

      Team ID:
      ${res.data.teamId}

      Sport ID:
      ${res.data.sportId}
      `

    );

    // notify other parts of the app (TournamentDetails) to refresh fixtures
    try {
      window.dispatchEvent(new CustomEvent('teamRegistered', { detail: { tournamentId: selectedTournamentId, teamId: res.data.teamId } }));
    } catch (e) {
      console.warn('Could not dispatch teamRegistered event', e);
    }

  } catch (err) {

  console.log("FULL ERROR:", err);

  console.log(
    "SERVER RESPONSE:",
    err?.response?.data
  );

  alert(
    err?.response?.data?.message ||
    err.message ||
    "Registration Failed"
  );
}
};

  return (

    <div className="form-card">

      <h2>
        Register Team
      </h2>

      <form onSubmit={handleSubmit}>

        {/* TEAM */}

        <input
          type="text"
          placeholder="Team Name"
          value={teamName}
          onChange={(e) =>
            setTeamName(
              e.target.value
            )
          }
          required
        />

        {event ? (
          isSportLocked ? (
            <div style={{
              padding: '10px 12px',
              borderRadius: 12,
              border: '1px solid rgba(148, 163, 184, 0.25)',
              background: 'rgba(255, 255, 255, 0.92)',
              color: '#0f172a',
              fontSize: 13,
              fontWeight: 600,
            }}>
              Registering for: {currentSport?.sportName || 'Selected sport'}
            </div>
          ) : (
            <select
              value={selectedSportKey}
              onChange={(e) => setSelectedSportKey(e.target.value)}
              required
            >
              {Object.entries(sportsData).map(([key, sport]) => (
                <option key={key} value={key}>
                  {sport.sportName} ({sport.sportId})
                </option>
              ))}
            </select>
          )
        ) : (
          <select
            value={selectedTournamentId}
            onChange={(e) => setSelectedTournamentId(e.target.value)}
            required
          >
            <option value="">Select Tournament</option>
            {tournaments.map((tournament) => (
              <option
                key={tournament.tournamentId}
                value={tournament.tournamentId}
              >
                {tournament.tournamentName} ({tournament.tournamentId})
              </option>
            ))}
          </select>
        )}

        {event ? (
          <p className="form-note">
            Register teams for {event.eventName}. The event will generate fixtures once the max team limit is reached.
          </p>
        ) : null}

        {/* MAIN PLAYERS */}

        <h3>
          Main Players
        </h3>

        {players.map(
          (player, index) => (

            <input
              key={index}
              type="text"
              placeholder={`Player ${index + 1}`}
              value={player}
              onChange={(e) =>
                handlePlayerChange(
                  index,
                  e.target.value
                )
              }
              required
            />

          )
        )}

        {/* EXTRA PLAYERS */}

        <h3>
          Extra Players
        </h3>

        {extras.map(
          (player, index) => (

            <input
              key={index}
              type="text"
              placeholder={`Extra Player ${index + 1}`}
              value={player}
              onChange={(e) =>
                handleExtraChange(
                  index,
                  e.target.value
                )
              }
            />

          )
        )}

        <button type="submit">

          Register Team

        </button>

      </form>

    </div>
  );
}

export default TeamRegistrationForm;