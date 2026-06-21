(function(){
  try {
    // require mysql2 from server's node_modules
    module.exports = require('./server/node_modules/mysql2/promise');
  } catch (e) {
    // fallback
    module.exports = null;
  }
})();
const mysql = module.exports || require('mysql2/promise');
(async ()=>{
  try{
    const conn = await mysql.createConnection({
      host: 'localhost',
      user: 'root',
      password: 'zaqwsx',
      database: 'titanmanagerdb',
    });
    const [rows] = await conn.execute('SELECT COUNT(DISTINCT teamId) AS teamCount FROM tournament_players WHERE tournamentId = ?', ['TN1780592122040']);
    console.log(rows);
    await conn.end();
  }catch(e){
    console.error('ERR', e);
    process.exit(1);
  }
})();
