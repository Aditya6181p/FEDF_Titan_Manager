const db = require('./server/db');
const tournamentId = 'TN1780592122040';

db.promise().query('SELECT COUNT(DISTINCT teamId) as teamCount FROM tournament_players WHERE tournamentId = ?', [tournamentId])
  .then(([rows]) => {
    console.log('teamCount result:', rows);
    process.exit(0);
  })
  .catch((err) => {
    console.error('ERR', err);
    process.exit(1);
  });
