import { useEffect, useMemo, useState } from "react";
import Layout from "../components/Layout";
import { Link } from "react-router-dom";
import API from "../services/api";
import TournamentCreator from "../components/TournamentCreator";
import {
  getStoredUser,
  getUserId,
  getUserName,
} from "../utils/session";

import "../styles/tournamentsPage.css";

const TOURNAMENTS_STORAGE_KEY =
  "titan_tournaments";

const defaultPublicTournaments = [
  {
    tournamentId: "TN1001",
    tournamentName:
      "City Basketball Cup",
    sportId: "SP001",
    visibility: "public",
    createdBy: "SYSTEM",
    fixtureType: "Round Robin",
  },
  {
    tournamentId: "TN1002",
    tournamentName:
      "State Football League",
    sportId: "SP002",
    visibility: "public",
    createdBy: "SYSTEM",
    fixtureType: "Knockout",
  },
  {
    tournamentId: "TN1003",
    tournamentName:
      "Inter College Cricket",
    sportId: "SP005",
    visibility: "public",
    createdBy: "SYSTEM",
    fixtureType: "Round Robin",
  },
];

function createPersonalTournament(userId) {
  return {
    tournamentId: `TNU${userId}`,
    tournamentName:
      "My Private Tournament",
    sportId: "SP005",
    visibility: "private",
    createdBy: String(userId),
    fixtureType: "Round Robin",
  };
}

function readStoredTournaments() {
  const rawValue = localStorage.getItem(
    TOURNAMENTS_STORAGE_KEY
  );

  if (!rawValue) {
    return [];
  }

  try {
    const parsed = JSON.parse(rawValue);
    return Array.isArray(parsed)
      ? parsed
      : [];
  } catch (error) {
    console.error(
      "Failed to read tournaments:",
      error
    );
    return [];
  }
}

function initializeTournaments(userId) {
  const storedTournaments =
    readStoredTournaments();

  let initialTournaments =
    storedTournaments.length > 0
      ? storedTournaments
      : defaultPublicTournaments;

  if (userId && userId !== "guest") {
    const personalTournament =
      createPersonalTournament(userId);

    const personalExists =
      initialTournaments.some(
        (tournament) =>
          String(tournament.tournamentId) ===
          String(personalTournament.tournamentId)
      );

    if (!personalExists) {
      initialTournaments = [
        personalTournament,
        ...initialTournaments,
      ];
    }
  }

  localStorage.setItem(
    TOURNAMENTS_STORAGE_KEY,
    JSON.stringify(initialTournaments)
  );

  return initialTournaments;
}

function Tournaments() {
  const currentUser = getStoredUser();
  const currentUserId =
    getUserId(currentUser) || "guest";

  const [allTournaments, setAllTournaments] =
    useState([]);
  const [searchId, setSearchId] =
    useState("");
  const [searchResults, setSearchResults] =
    useState([]);
  const [searchAttempted, setSearchAttempted] =
    useState(false);

  useEffect(() => {
    async function fetchTournaments() {
      try {
        const response = await API.get("/tournaments");
        const fetched = Array.isArray(response.data)
          ? response.data
          : defaultPublicTournaments;
        const withPersonal = initializeTournaments(
          currentUserId
        ).map((tournament) => tournament);

        setAllTournaments(
          fetched.length > 0 ? fetched : withPersonal
        );
      } catch (error) {
        console.error("Failed to load tournaments:", error);
        setAllTournaments(
          initializeTournaments(currentUserId)
        );
      }
    }

    fetchTournaments();
  }, [currentUserId]);

  const visibleTournaments =
    useMemo(
      () =>
        allTournaments.filter(
          (tournament) =>
            tournament.visibility ===
              "public" ||
            String(tournament.createdBy) ===
              String(currentUserId)
        ),
      [allTournaments, currentUserId]
    );

  const handleSearch = (event) => {
    event.preventDefault();

    const normalizedId =
      searchId.trim().toUpperCase();

    setSearchAttempted(true);

    if (!normalizedId) {
      setSearchResults([]);
      return;
    }

    const matched = visibleTournaments.filter(
      (tournament) =>
        String(tournament.tournamentId)
          .toUpperCase() ===
        normalizedId
    );

    setSearchResults(matched);
  };

  return (
    <Layout>
      <div className="tournament-page">
        <h1 className="tournament-title">
          Tournaments
        </h1>

        <p className="tournament-subtitle">
          Enter Tournament ID to view tournament details. The list below
          includes tournaments visible to your logged-in account.
        </p>

        <p className="tournament-subtitle">
          Viewing as: {getUserName(currentUser)} (ID: {currentUserId})
        </p>

        <TournamentCreator organizerId={currentUserId} />

        <form
          className="tournament-search-form"
          onSubmit={handleSearch}
        >
          <input
            type="text"
            placeholder="Enter Tournament ID (e.g. TN1001)"
            value={searchId}
            onChange={(event) =>
              setSearchId(event.target.value)
            }
          />

          <button type="submit">
            Find Tournament
          </button>
        </form>

        <div className="tournament-id-list">
          <h3>
            Available Tournament IDs
          </h3>

          {visibleTournaments.length === 0 ? (
            <p>
              No tournaments available for this account yet.
            </p>
          ) : (
            <ul>
              {visibleTournaments.map((tournament) => (
                <li key={tournament.tournamentId}>
                  <Link to={`/tournaments/${tournament.tournamentId}`}>
                    <strong>{tournament.tournamentId}</strong> - {tournament.tournamentName}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        {searchAttempted && (
          <div className="tournament-results">
            <h2>Search Result</h2>

            {searchResults.length === 0 ? (
              <p>
                No tournament matched that ID for your account.
              </p>
            ) : (
              <div className="tournament-card-grid">
                {searchResults.map(
                  (tournament) => (
                    <div
                      className="tournament-result-card"
                      key={tournament.tournamentId}
                    >
                      <h3>
                        {tournament.tournamentName}
                      </h3>
                      <p>
                        Tournament ID: {tournament.tournamentId}
                      </p>
                      <p>
                        Sport ID: {tournament.sportId}
                      </p>
                      <p>
                        Visibility: {tournament.visibility}
                      </p>
                      <p>
                        Fixture Type: {tournament.fixtureType}
                      </p>
                    </div>
                  )
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </Layout>
  );
}

export default Tournaments;
