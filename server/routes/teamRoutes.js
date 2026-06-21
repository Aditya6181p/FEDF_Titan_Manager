
const express = require("express");
const router = express.Router();
const db = require("../db");

function generateTeamId() {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  let code = "TM";

  for (let i = 0; i < 2; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }

  code += Math.floor(1000 + Math.random() * 9000);
  return code;
}

function generateMatchId() {
  return `MCH${Date.now()}${Math.floor(Math.random() * 1000)}`;
}

function generateRoundRobinPairings(teams) {
  const pairings = [];
  for (let i = 0; i < teams.length - 1; i++) {
    for (let j = i + 1; j < teams.length; j++) {
      pairings.push({ home: teams[i], away: teams[j] });
    }
  }
  return pairings;
}

function getBracketSize(teamCount) {
  return 2 ** Math.ceil(Math.log2(teamCount));
}

function createKnockoutBracket(teams, tournament, sportId, organizerId) {
  const teamCount = teams.length;
  const bracketSize = getBracketSize(teamCount);
  const totalRounds = Math.log2(bracketSize);
  const matchIdsByRound = [];
  const rows = [];

  for (let round = 1; round <= totalRounds; round++) {
    const matchesInRound = bracketSize / (2 ** round);
    matchIdsByRound[round] = Array.from({ length: matchesInRound }, () => generateMatchId());
  }

  for (let round = 1; round <= totalRounds; round++) {
    const matchesInRound = bracketSize / (2 ** round);
    for (let idx = 0; idx < matchesInRound; idx++) {
      const matchId = matchIdsByRound[round][idx];
      const nextMatchId = round < totalRounds ? matchIdsByRound[round + 1][Math.floor(idx / 2)] : null;
      let teamA = null;
      let teamB = null;
      let status = 'Scheduled';
      let winner = null;
      let matchName = 'TBD vs TBD';

      if (round === 1) {
        const home = teams[2 * idx] || null;
        const away = teams[2 * idx + 1] || null;
        teamA = home?.teamId || null;
        teamB = away?.teamId || null;
        matchName = `${home?.teamName || 'TBD'} vs ${away?.teamName || 'TBD'}`;
        if (teamA && !teamB) {
          status = 'Completed';
          winner = teamA;
        }
      }

      rows.push([
        matchId,
        tournament.tournamentId,
        matchName,
        sportId,
        tournament.sportName || "",
        tournament.tournamentDate || null,
        tournament.venue || null,
        status,
        `Playoff match for ${tournament.tournamentName}`,
        organizerId || tournament.createdBy || 'SYSTEM',
        'System',
        teamA,
        teamB,
        winner,
        round,
        nextMatchId,
        idx,
      ]);
    }
  }

  return rows;
}

router.post("/register", async (req, res) => {
  try {
    const body = req.body || {};
    const {
      tournamentId,
      teamName,
      sportId,
      sportName,
      players = [],
      extras = [],
      organizerId,
    } = body;

    if (!tournamentId || !teamName || !sportId || players.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Missing required fields",
      });
    }

    const dbPromise = db.promise();
    const [tournamentRows] = await dbPromise.query(
      "SELECT * FROM tournaments WHERE tournamentId = ?",
      [tournamentId]
    );

    if (!tournamentRows || tournamentRows.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Tournament not found. Please select a valid tournament.",
      });
    }

    const tournament = tournamentRows[0];
    if (String(tournament.sportId) !== String(sportId)) {
      return res.status(400).json({
        success: false,
        message: "The selected tournament does not match the chosen sport.",
      });
    }

    const [countRows] = await dbPromise.query(
      "SELECT COUNT(DISTINCT teamId) AS teamCount FROM tournament_players WHERE tournamentId = ?",
      [tournamentId]
    );

    const currentTeamCount = Number(countRows[0]?.teamCount || 0);
    if (currentTeamCount >= Number(tournament.maxTeams)) {
      return res.status(400).json({
        success: false,
        message: "Tournament is already full.",
      });
    }

    const teamId = generateTeamId();
    const insertPlayers = [];

    players.forEach((playerName, index) => {
      if (!playerName || !playerName.trim()) return;
      insertPlayers.push([
        tournamentId,
        `PL${Date.now()}${index}`,
        teamId,
        teamName,
        playerName.trim(),
        "Player",
        false,
        false,
        false,
      ]);
    });

    extras.forEach((playerName, index) => {
      if (!playerName || !playerName.trim()) return;
      insertPlayers.push([
        tournamentId,
        `EX${Date.now()}${index}`,
        teamId,
        teamName,
        playerName.trim(),
        "Extra",
        false,
        false,
        true,
      ]);
    });

    if (insertPlayers.length === 0) {
      return res.status(400).json({
        success: false,
        message: "At least one player must be provided.",
      });
    }

    const sql = `
      INSERT INTO tournament_players
      (
        tournamentId,
        playerId,
        teamId,
        teamName,
        playerName,
        playerRole,
        isCaptain,
        isViceCaptain,
        isExtra
      )
      VALUES ?
    `;

    await dbPromise.query(sql, [insertPlayers]);

    const [newCountRows] = await dbPromise.query(
      "SELECT COUNT(DISTINCT teamId) AS teamCount FROM tournament_players WHERE tournamentId = ?",
      [tournamentId]
    );

    const newTeamCount = Number(newCountRows[0]?.teamCount || 0);
    let scheduleMessage = "";

    if (newTeamCount >= Number(tournament.maxTeams) && String(tournament.fixtureType).toLowerCase().includes('round')) {
      const [teams] = await dbPromise.query(
        "SELECT DISTINCT teamId, teamName FROM tournament_players WHERE tournamentId = ?",
        [tournamentId]
      );

      const pairings = generateRoundRobinPairings(teams);
      const matchRows = pairings.map((pair) => [
        generateMatchId(),
        tournamentId,
        `${pair.home.teamName} vs ${pair.away.teamName}`,
        sportId,
        tournament.sportName || sportName || "",
        tournament.tournamentDate || null,
        tournament.venue || null,
        "Scheduled",
        `Round Robin fixture for ${tournament.tournamentName}`,
        organizerId || tournament.createdBy || "SYSTEM",
        "System",
        pair.home.teamId,
        pair.away.teamId,
        1,
        0,
      ]);

      if (matchRows.length > 0) {
        await dbPromise.query(
          `INSERT INTO matches (matchId, tournamentId, matchName, sportId, sportName, matchDate, venue, status, description, createdBy, createdByName, teamA, teamB, roundNumber, matchIndex) VALUES ?`,
          [matchRows]
        );
      }

      scheduleMessage = " Tournament is now full. Round robin matches have been generated.";
    }

    // If tournament is knockout style, generate initial bracket
    if (newTeamCount >= Number(tournament.maxTeams) && String(tournament.fixtureType).toLowerCase().includes('knock')) {
      const [teams] = await dbPromise.query(
        "SELECT DISTINCT teamId, teamName FROM tournament_players WHERE tournamentId = ?",
        [tournamentId]
      );

      const shuffled = teams.sort(() => Math.random() - 0.5);
      const bracketRows = createKnockoutBracket(shuffled, tournament, sportId, organizerId);

      if (bracketRows.length > 0) {
        await dbPromise.query(
          `INSERT INTO matches (matchId, tournamentId, matchName, sportId, sportName, matchDate, venue, status, description, createdBy, createdByName, teamA, teamB, winner, roundNumber, nextMatchId, matchIndex) VALUES ?`,
          [bracketRows]
        );

        try {
          const [byeMatches] = await dbPromise.query(
            'SELECT * FROM matches WHERE tournamentId = ? AND roundNumber = 1 AND teamB IS NULL AND teamA IS NOT NULL',
            [tournamentId]
          );

          for (const bm of byeMatches) {
            if (!bm.teamA || !bm.nextMatchId) continue;
            const [[nextMatch]] = await dbPromise.query('SELECT * FROM matches WHERE matchId = ?', [bm.nextMatchId]);
            if (!nextMatch) continue;
            if (!nextMatch.teamA) {
              await dbPromise.query('UPDATE matches SET teamA = ?, matchName = ? WHERE matchId = ?', [bm.teamA, `${bm.teamA} vs ${nextMatch.teamB || 'TBD'}`, nextMatch.matchId]);
            } else if (!nextMatch.teamB) {
              await dbPromise.query('UPDATE matches SET teamB = ?, matchName = ? WHERE matchId = ?', [bm.teamA, `${nextMatch.teamA || 'TBD'} vs ${bm.teamA}`, nextMatch.matchId]);
            }
          }
        } catch (byeErr) {
          console.warn('Error auto-advancing byes:', byeErr);
        }
      }
    }

    res.json({
      success: true,
      message: `Team registered successfully.${scheduleMessage}`,
      teamId,
      tournamentId,
      sportId,
    });
  } catch (err) {
    console.error("Server Error registering team:", err);
    res.status(500).json({
      success: false,
      message: "Registration Failed",
    });
  }
});

module.exports = router;

