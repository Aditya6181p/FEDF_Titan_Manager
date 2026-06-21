const express = require("express");
const router = express.Router();
const db = require("../db");

function generateTournamentId() {
  return `TN${Date.now()}`;
}

router.get("/", (req, res) => {
  const sql = `SELECT * FROM tournaments ORDER BY tournamentId DESC`;
  db.query(sql, (err, results) => {
    if (err) {
      console.error("Failed to fetch tournaments:", err);
      return res.status(500).json({
        success: false,
        message: "Could not retrieve tournaments",
      });
    }

    res.json(results || []);
  });
});

router.get("/:tournamentId", async (req, res) => {
  try {
    const tournamentId = req.params.tournamentId;
    const dbp = db.promise();

    const [[tournament]] = await dbp.query(
      'SELECT * FROM tournaments WHERE tournamentId = ?',
      [tournamentId]
    );

    if (!tournament) {
      return res.status(404).json({ success: false, message: 'Tournament not found' });
    }

    res.json(tournament);
  } catch (error) {
    console.error('Error fetching tournament:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch tournament' });
  }
});

router.delete("/:tournamentId", async (req, res) => {
  try {
    const tournamentId = req.params.tournamentId;
    const userId = req.query.userId || req.body?.userId || req.headers["x-user-id"] || req.headers["x-userid"];
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Missing userId for authorization' });
    }

    const dbp = db.promise();
    const [[tournament]] = await dbp.query('SELECT * FROM tournaments WHERE tournamentId = ?', [tournamentId]);
    if (!tournament) {
      return res.status(404).json({ success: false, message: 'Tournament not found' });
    }

    if (String(userId) !== String(tournament.createdBy) && String(userId).toLowerCase() !== 'system') {
      return res.status(403).json({ success: false, message: 'Only the tournament creator may delete this tournament' });
    }

    await dbp.query('DELETE FROM matches WHERE tournamentId = ?', [tournamentId]);
    await dbp.query('DELETE FROM tournament_players WHERE tournamentId = ?', [tournamentId]);
    await dbp.query('DELETE FROM tournaments WHERE tournamentId = ?', [tournamentId]);

    res.json({ success: true, message: 'Tournament and related fixtures deleted successfully' });
  } catch (error) {
    console.error('Error deleting tournament:', error);
    res.status(500).json({ success: false, message: 'Failed to delete tournament' });
  }
});

router.post("/", (req, res) => {
  try {
    const {
      tournamentName,
      sportId,
      sportName,
      tournamentDate,
      venue,
      organizerId,
      fixtureType,
      maxTeams,
      visibility = "private",
    } = req.body || {};

    if (!tournamentName || !sportId || !sportName || !fixtureType || !maxTeams) {
      return res.status(400).json({
        success: false,
        message: "Missing required tournament fields",
      });
    }

    const tournamentId = generateTournamentId();
    const sql = `
      INSERT INTO tournaments
      (
        tournamentId,
        sportId,
        sportName,
        createdBy,
        tournamentName,
        visibility,
        maxTeams,
        fixtureType,
        tournamentDate,
        venue
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    db.query(
      sql,
      [
        tournamentId,
        sportId,
        sportName,
        organizerId || "ORG001",
        tournamentName,
        visibility,
        maxTeams,
        fixtureType,
        tournamentDate || null,
        venue || null,
      ],
      (err) => {
        if (err) {
          console.error("Tournament insert error:", err);
          return res.status(500).json({
            success: false,
            message: "Failed to create tournament",
          });
        }

        res.json({
          success: true,
          message: "Tournament created successfully",
          tournamentId,
        });
      }
    );
  } catch (error) {
    console.error("Server error creating tournament:", error);
    res.status(500).json({
      success: false,
      message: "Tournament creation failed",
    });
  }
});

module.exports = router;
