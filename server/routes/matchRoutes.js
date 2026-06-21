const express = require("express");
const router = express.Router();
const db = require("../db");

function generateMatchId() {
  return `MCH${Date.now()}`;
}

router.get("/", (req, res) => {
  const tournamentId = req.query.tournamentId;
  let sql = `SELECT * FROM matches`;
  const params = [];

  if (tournamentId) {
    sql += ` WHERE tournamentId = ?`;
    params.push(tournamentId);
  }

  sql += ` ORDER BY tournamentId ASC, COALESCE(roundNumber, 1) ASC, COALESCE(matchIndex, 0) ASC, matchDate ASC`;
  db.query(sql, params, (err, results) => {
    if (err) {
      console.error("Failed to fetch matches:", err);
      return res.status(500).json({
        success: false,
        message: "Could not retrieve match fixtures",
      });
    }

    res.json(results || []);
  });
});

router.post("/", (req, res) => {
  try {
    const {
      matchName,
      sportId,
      sportName,
      matchDate,
      venue,
      status,
      description,
      createdBy,
      createdByName,
    } = req.body || {};

    if (!matchName || !sportId || !sportName || !matchDate || !venue) {
      return res.status(400).json({
        success: false,
        message: "Missing required match fields",
      });
    }

    const matchId = generateMatchId();
    const sql = `
      INSERT INTO matches
      (
        matchId,
        matchName,
        sportId,
        sportName,
        matchDate,
        venue,
        status,
        description,
        createdBy,
        createdByName
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    console.log("Match POST body:", req.body);
    db.query(
      sql,
      [
        matchId,
        matchName,
        sportId,
        sportName,
        matchDate,
        venue,
        status || "Scheduled",
        description || "",
        // ensure values fit into DB columns
        (String(createdBy || "SYSTEM")).slice(0, 100),
        (String(createdByName || "System")).slice(0, 100),
      ],
      (err) => {
        if (err) {
          console.error("Failed to insert match:", err);
          return res.status(500).json({
            success: false,
            message: "Failed to save match fixture",
            error: err.message,
          });
        }

        res.json({
          success: true,
          message: "Match fixture created successfully",
          matchId,
        });
      }
    );
  } catch (error) {
    console.error("Server error creating match:", error);
    res.status(500).json({
      success: false,
      message: "Match registration failed",
    });
  }
});

// Update scores for a match, determine winner and advance in knockout brackets
router.put("/score", async (req, res) => {
  try {
    const { matchId, teamAScore, teamBScore, updatedBy } = req.body || {};

    if (!matchId || typeof teamAScore === 'undefined' || typeof teamBScore === 'undefined') {
      return res.status(400).json({ success: false, message: 'Missing matchId or scores' });
    }

    if (!updatedBy) {
      return res.status(401).json({ success: false, message: 'Missing updatedBy (user id) for authorization' });
    }

    const dbp = db.promise();
    const [[matchRow]] = await dbp.query('SELECT * FROM matches WHERE matchId = ?', [matchId]);
    if (!matchRow) {
      return res.status(404).json({ success: false, message: 'Match not found' });
    }

    // Authorization: only tournament creator (organizer) or system can update scores
    const [[tournament]] = await dbp.query('SELECT * FROM tournaments WHERE tournamentId = ?', [matchRow.tournamentId]);
    const tournamentCreator = String(tournament?.createdBy || '');
    if (String(updatedBy) !== tournamentCreator && String(updatedBy).toLowerCase() !== 'system') {
      return res.status(403).json({ success: false, message: 'Not authorized to update this match score' });
    }

    // Prevent updating scores for already completed matches to avoid double-advancing
    if (String(matchRow.status || '').toLowerCase() === 'completed') {
      return res.status(400).json({ success: false, message: 'Match is already completed' });
    }

    const fixtureType = tournament?.fixtureType || '';
    if (fixtureType.toLowerCase().includes('knock') && teamAScore === teamBScore) {
      return res.status(400).json({ success: false, message: 'Knockout matches cannot end in a draw' });
    }

    const winner = teamAScore > teamBScore ? matchRow.teamA : matchRow.teamB;
    const status = winner ? 'Completed' : 'Draw';

    await dbp.query(
      'UPDATE matches SET teamAScore = ?, teamBScore = ?, winner = ?, status = ? WHERE matchId = ?',
      [teamAScore, teamBScore, winner, status, matchId]
    );

    const currentRound = Number(matchRow.roundNumber || 1);

    // If round robin completes, schedule the final between the top two teams.
    if (fixtureType.toLowerCase().includes('round') && currentRound === 1) {
      const [[existingFinal]] = await dbp.query(
        'SELECT COUNT(*) AS count FROM matches WHERE tournamentId = ? AND roundNumber = 2',
        [matchRow.tournamentId]
      );

      const [roundOneMatches] = await dbp.query(
        'SELECT * FROM matches WHERE tournamentId = ? AND roundNumber = 1',
        [matchRow.tournamentId]
      );

      const allCompleted = Array.isArray(roundOneMatches) && roundOneMatches.length > 0 && roundOneMatches.every((m) => String(m.status || '').toLowerCase() === 'completed');
      if (allCompleted && existingFinal.count === 0) {
        const teamStats = {};
        const [teamRows] = await dbp.query(
          'SELECT DISTINCT teamId, teamName FROM tournament_players WHERE tournamentId = ?',
          [matchRow.tournamentId]
        );
        const teamNames = teamRows.reduce((map, row) => ({ ...map, [row.teamId]: row.teamName }), {});

        for (const m of roundOneMatches) {
          if (!m.teamA || !m.teamB) continue;
          if (!teamStats[m.teamA]) teamStats[m.teamA] = { teamId: m.teamA, wins: 0, diff: 0, scored: 0 };
          if (!teamStats[m.teamB]) teamStats[m.teamB] = { teamId: m.teamB, wins: 0, diff: 0, scored: 0 };
          teamStats[m.teamA].diff += (m.teamAScore || 0) - (m.teamBScore || 0);
          teamStats[m.teamB].diff += (m.teamBScore || 0) - (m.teamAScore || 0);
          teamStats[m.teamA].scored += m.teamAScore || 0;
          teamStats[m.teamB].scored += m.teamBScore || 0;
          if (m.winner === m.teamA) teamStats[m.teamA].wins += 1;
          if (m.winner === m.teamB) teamStats[m.teamB].wins += 1;
        }

        const sortedTeams = Object.values(teamStats).sort((a, b) => {
          if (b.wins !== a.wins) return b.wins - a.wins;
          if (b.diff !== a.diff) return b.diff - a.diff;
          if (b.scored !== a.scored) return b.scored - a.scored;
          return a.teamId.localeCompare(b.teamId);
        });

        if (sortedTeams.length >= 2) {
          const finalMatchId = generateMatchId();
          const teamA = sortedTeams[0];
          const teamB = sortedTeams[1];
          const matchName = `${teamNames[teamA.teamId] || teamA.teamId} vs ${teamNames[teamB.teamId] || teamB.teamId}`;
          await dbp.query(
            `INSERT INTO matches (matchId, tournamentId, matchName, sportId, sportName, matchDate, venue, status, description, createdBy, createdByName, teamA, teamB, roundNumber, matchIndex) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              finalMatchId,
              matchRow.tournamentId,
              matchName,
              matchRow.sportId,
              matchRow.sportName,
              null,
              matchRow.venue,
              'Scheduled',
              `Final playoff between the top two round robin teams for ${tournament.tournamentName}`,
              updatedBy || matchRow.createdBy || 'SYSTEM',
              updatedBy || matchRow.createdByName || 'System',
              teamA.teamId,
              teamB.teamId,
              2,
              0,
            ]
          );
        }
      }
    }

    // If knockout, advance winner into next match slot (create next match if needed)
    if (fixtureType && fixtureType.toLowerCase().includes('knock') && winner) {
      const nextMatchId = matchRow.nextMatchId;
      let assigned = false;

      if (nextMatchId) {
        const [[nextMatch]] = await dbp.query('SELECT * FROM matches WHERE matchId = ?', [nextMatchId]);
        if (nextMatch) {
          if (!nextMatch.teamA) {
            await dbp.query('UPDATE matches SET teamA = ?, matchName = ? WHERE matchId = ?', [winner, `${winner} vs ${nextMatch.teamB || 'TBD'}`, nextMatchId]);
            assigned = true;
          } else if (!nextMatch.teamB) {
            await dbp.query('UPDATE matches SET teamB = ?, matchName = ? WHERE matchId = ?', [winner, `${nextMatch.teamA || 'TBD'} vs ${winner}`, nextMatchId]);
            assigned = true;
          }
        }
      }

      if (!assigned) {
        const nextRound = currentRound + 1;
        const [candidates] = await dbp.query(
          'SELECT * FROM matches WHERE tournamentId = ? AND roundNumber = ? ORDER BY matchIndex ASC',
          [matchRow.tournamentId, nextRound]
        );

        if (Array.isArray(candidates) && candidates.length > 0) {
          for (const cand of candidates) {
            if (!cand.teamA) {
              await dbp.query('UPDATE matches SET teamA = ?, matchName = ? WHERE matchId = ?', [winner, `${winner} vs ${cand.teamB || 'TBD'}`, cand.matchId]);
              assigned = true;
              break;
            }
            if (!cand.teamB) {
              await dbp.query('UPDATE matches SET teamB = ?, matchName = ? WHERE matchId = ?', [winner, `${cand.teamA || 'TBD'} vs ${winner}`, cand.matchId]);
              assigned = true;
              break;
            }
          }
        }

        if (!assigned) {
          const nextMatchIndex = Array.isArray(candidates) ? candidates.length : 0;
          const newMatchId = `${generateMatchId()}${Math.floor(Math.random() * 1000)}`;
          const insertSql = `INSERT INTO matches (matchId, tournamentId, matchName, sportId, sportName, matchDate, venue, status, description, createdBy, createdByName, teamA, roundNumber, matchIndex) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
          await dbp.query(insertSql, [
            newMatchId,
            matchRow.tournamentId,
            `${winner} vs TBD`,
            matchRow.sportId,
            matchRow.sportName,
            null,
            matchRow.venue,
            'Scheduled',
            `Auto-created playoff match for ${tournament.tournamentName}`,
            updatedBy || matchRow.createdBy || 'SYSTEM',
            updatedBy || matchRow.createdByName || 'System',
            winner,
            nextRound,
            nextMatchIndex,
          ]);
          await dbp.query('UPDATE matches SET nextMatchId = ? WHERE matchId = ?', [newMatchId, matchId]);
        }
      }
    }

    res.json({ success: true, message: 'Scores updated', winner });
  } catch (err) {
    console.error('Error updating scores:', err);
    res.status(500).json({ success: false, message: 'Failed to update scores' });
  }
});

module.exports = router;
