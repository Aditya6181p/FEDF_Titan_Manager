(async ()=>{
  try{
    const mysql = require('./server/node_modules/mysql2/promise');
    const conn = await mysql.createConnection({ host: 'localhost', user: 'root', password: 'zaqwsx', database: 'titanmanagerdb' });
    const [rows] = await conn.execute('SELECT matchId, matchName, status, createdBy, createdByName FROM matches WHERE tournamentId = ?', ['TN1780592122040']);
    console.log(rows);
    await conn.end();
  }catch(e){ console.error('ERR', e); process.exit(1); }
})();
