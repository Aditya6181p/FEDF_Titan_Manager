const mysql = require("mysql2");

const db = mysql.createConnection({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});

function ensureTable(createSql, tableName, expectedColumns) {
  db.query(createSql, (err) => {
    if (err) {
      console.error(`Failed to ensure ${tableName} table:`, err);
      return;
    }

    db.query(`SHOW COLUMNS FROM ${tableName}`, (columnErr, results) => {
      if (columnErr) {
        console.error(`Failed to inspect ${tableName} columns:`, columnErr);
        return;
      }

      const existingColumns = new Set(results.map((column) => column.Field));
      const missing = expectedColumns.filter(
        (column) => !existingColumns.has(column.name)
      );

      const applyNext = (index) => {
        if (index >= missing.length) {
          const modifyNext = (mIndex) => {
            if (mIndex >= expectedColumns.length) {
              console.log(`${tableName} schema verified or updated.`);
              return;
            }

            const col = expectedColumns[mIndex];
            const alterSql = `ALTER TABLE ${tableName} MODIFY COLUMN ${col.name} ${col.definition}`;
            db.query(alterSql, (modErr) => {
              if (modErr) {
                console.warn(`Modify column ${col.name} on ${tableName} error:`, modErr.message || modErr);
              }
              modifyNext(mIndex + 1);
            });
          };

          modifyNext(0);
          return;
        }

        const column = missing[index];
        const sql = `ALTER TABLE ${tableName} ADD COLUMN ${column.name} ${column.definition}`;
        db.query(sql, (alterErr) => {
          if (alterErr) {
            console.error(`Failed to add ${column.name} to ${tableName}:`, alterErr);
            return;
          }
          applyNext(index + 1);
        });
      };

      applyNext(0);
    });
  });
}

function initializeDatabase() {
  ensureTable(
    `CREATE TABLE IF NOT EXISTS tournaments (
      tournamentId VARCHAR(50) PRIMARY KEY,
      sportId VARCHAR(30) NULL,
      sportName VARCHAR(100) NULL,
      createdBy VARCHAR(100) NULL,
      tournamentName VARCHAR(255) NULL,
      visibility VARCHAR(50) NULL DEFAULT 'private',
      maxTeams INT NULL,
      fixtureType VARCHAR(50) NULL,
      tournamentDate VARCHAR(20) NULL,
      venue VARCHAR(255) NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`,
    "tournaments",
    [
      { name: "sportId", definition: "VARCHAR(30) NULL" },
      { name: "sportName", definition: "VARCHAR(100) NULL" },
      { name: "createdBy", definition: "VARCHAR(100) NULL" },
      { name: "tournamentName", definition: "VARCHAR(255) NULL" },
      { name: "visibility", definition: "VARCHAR(50) NULL DEFAULT 'private'" },
      { name: "maxTeams", definition: "INT NULL" },
      { name: "fixtureType", definition: "VARCHAR(50) NULL" },
      { name: "tournamentDate", definition: "VARCHAR(20) NULL" },
      { name: "venue", definition: "VARCHAR(255) NULL" },
    ]
  );

  ensureTable(
    `CREATE TABLE IF NOT EXISTS tournament_players (
      id INT AUTO_INCREMENT PRIMARY KEY,
      tournamentId VARCHAR(50) NULL,
      teamId VARCHAR(50) NULL,
      teamName VARCHAR(255) NULL,
      playerId VARCHAR(50) NULL,
      playerName VARCHAR(255) NULL,
      playerRole VARCHAR(100) NULL,
      isCaptain BOOLEAN NULL DEFAULT FALSE,
      isViceCaptain BOOLEAN NULL DEFAULT FALSE,
      isExtra BOOLEAN NULL DEFAULT FALSE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`,
    "tournament_players",
    [
      { name: "tournamentId", definition: "VARCHAR(50) NULL" },
      { name: "teamId", definition: "VARCHAR(50) NULL" },
      { name: "teamName", definition: "VARCHAR(255) NULL" },
      { name: "playerId", definition: "VARCHAR(50) NULL" },
      { name: "playerName", definition: "VARCHAR(255) NULL" },
      { name: "playerRole", definition: "VARCHAR(100) NULL" },
      { name: "isCaptain", definition: "BOOLEAN NULL DEFAULT FALSE" },
      { name: "isViceCaptain", definition: "BOOLEAN NULL DEFAULT FALSE" },
      { name: "isExtra", definition: "BOOLEAN NULL DEFAULT FALSE" },
    ]
  );

  ensureTable(
    `CREATE TABLE IF NOT EXISTS matches (
      matchId VARCHAR(50) PRIMARY KEY,
      tournamentId VARCHAR(50) NULL,
      teamA VARCHAR(50) NULL,
      teamB VARCHAR(50) NULL,
      teamAScore INT NULL DEFAULT 0,
      teamBScore INT NULL DEFAULT 0,
      winner VARCHAR(50) NULL,
      roundNumber INT NULL,
      nextMatchId VARCHAR(50) NULL,
      matchIndex INT NULL,
      matchName VARCHAR(255) NULL,
      sportId VARCHAR(30) NULL,
      sportName VARCHAR(100) NULL,
      matchDate VARCHAR(20) NULL,
      venue VARCHAR(255) NULL,
      status VARCHAR(50) NULL DEFAULT 'Scheduled',
      description TEXT NULL,
      createdBy VARCHAR(100) NULL,
      createdByName VARCHAR(100) NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`,
    "matches",
    [
      { name: "tournamentId", definition: "VARCHAR(50) NULL" },
      { name: "teamA", definition: "VARCHAR(50) NULL" },
      { name: "teamB", definition: "VARCHAR(50) NULL" },
      { name: "teamAScore", definition: "INT NULL DEFAULT 0" },
      { name: "teamBScore", definition: "INT NULL DEFAULT 0" },
      { name: "winner", definition: "VARCHAR(50) NULL" },
      { name: "roundNumber", definition: "INT NULL" },
      { name: "nextMatchId", definition: "VARCHAR(50) NULL" },
      { name: "matchIndex", definition: "INT NULL" },
      { name: "matchName", definition: "VARCHAR(255) NULL" },
      { name: "sportId", definition: "VARCHAR(30) NULL" },
      { name: "sportName", definition: "VARCHAR(100) NULL" },
      { name: "matchDate", definition: "VARCHAR(20) NULL" },
      { name: "venue", definition: "VARCHAR(255) NULL" },
      { name: "status", definition: "VARCHAR(50) NULL DEFAULT 'Scheduled'" },
      { name: "description", definition: "TEXT NULL" },
      { name: "createdBy", definition: "VARCHAR(100) NULL" },
      { name: "createdByName", definition: "VARCHAR(100) NULL" },
    ]
  );
}

db.connect((err) => {
  if (err) {
    console.error("DB Connection Error", err);
    return;
  }

  console.log("MySQL Connected");
  initializeDatabase();
});

module.exports = db;
