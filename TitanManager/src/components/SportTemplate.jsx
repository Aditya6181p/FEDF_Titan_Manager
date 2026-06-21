import { useState } from "react";

import Layout from "./Layout";

import "../styles/sportDetails.css";

function SportTemplate({

  sportName,
  sportId,
  playersRequired,
  rules,
  tournamentDate,

}) {

  const [teamName, setTeamName] =
    useState("");

  const [players, setPlayers] =
    useState(
      Array(playersRequired).fill("")
    );

  const [captain, setCaptain] =
    useState("");

  const [viceCaptain,
    setViceCaptain] =
    useState("");

  const [wicketKeeper,
    setWicketKeeper] =
    useState("");

  const handlePlayerChange = (
    index,
    value
  ) => {

    const updated = [...players];

    updated[index] = value;

    setPlayers(updated);
  };

  const handleSubmit = (e) => {

    e.preventDefault();

    const data = {

      sportName,
      sportId,
      teamName,
      players,
      captain,
      viceCaptain,
      wicketKeeper,

    };

    console.log(data);

    alert(
      `${sportName} Team Registered`
    );
  };

  return (

    <Layout>

      <div className="sport-page">

        {/* HEADER */}

        <div className="sport-header">

          <h1>{sportName}</h1>

          <p>
            Sport ID: {sportId}
          </p>

        </div>

        {/* INFO CARDS */}

        <div className="info-grid">

          <div className="info-card">

            <h3>
              Players Required
            </h3>

            <p>
              {playersRequired}
            </p>

          </div>

          <div className="info-card">

            <h3>
              Tournament Date
            </h3>

            <p>
              {tournamentDate}
            </p>

          </div>

          <div className="info-card">

            <h3>
              Teams Registered
            </h3>

            <p>12</p>

          </div>

        </div>

        {/* RULES */}

        <div className="rules-card">

          <h2>Rules</h2>

          <ul>

            {rules.map((rule, index) => (

              <li key={index}>
                {rule}
              </li>

            ))}

          </ul>

        </div>

        {/* TEAM FORM */}

        <div className="team-form">

          <h2>Create Team</h2>

          <form onSubmit={handleSubmit}>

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

            {/* PLAYERS */}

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

            {/* CAPTAIN */}

            <input
              type="text"
              placeholder="Captain"
              value={captain}
              onChange={(e) =>
                setCaptain(
                  e.target.value
                )
              }
              required
            />

            {/* VC */}

            <input
              type="text"
              placeholder="Vice Captain"
              value={viceCaptain}
              onChange={(e) =>
                setViceCaptain(
                  e.target.value
                )
              }
            />

            {/* WK */}

            {sportName === "Cricket" && (

              <input
                type="text"
                placeholder="Wicket Keeper"
                value={wicketKeeper}
                onChange={(e) =>
                  setWicketKeeper(
                    e.target.value
                  )
                }
                required
              />

            )}

            <button type="submit">
              Register Team
            </button>

          </form>

        </div>

        {/* FIXTURES */}

        <div className="fixture-card">

          <h2>Fixtures</h2>

          <table>

            <thead>

              <tr>

                <th>Match</th>
                <th>Date</th>
                <th>Status</th>

              </tr>

            </thead>

            <tbody>

              <tr>

                <td>
                  Team A vs Team B
                </td>

                <td>
                  12 June
                </td>

                <td>
                  Upcoming
                </td>

              </tr>

              <tr>

                <td>
                  Team C vs Team D
                </td>

                <td>
                  13 June
                </td>

                <td>
                  Upcoming
                </td>

              </tr>

            </tbody>

          </table>

        </div>

        {/* POINTS TABLE */}

        <div className="fixture-card">

          <h2>Points Table</h2>

          <table>

            <thead>

              <tr>

                <th>Team</th>
                <th>Points</th>
                <th>Wins</th>

              </tr>

            </thead>

            <tbody>

              <tr>

                <td>Team Alpha</td>
                <td>6</td>
                <td>3</td>

              </tr>

              <tr>

                <td>Team Beta</td>
                <td>4</td>
                <td>2</td>

              </tr>

            </tbody>

          </table>

        </div>

      </div>

    </Layout>
  );
}

export default SportTemplate;