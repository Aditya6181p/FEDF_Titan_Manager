const mysql = require('mysql2');
const cfg = {
  host: 'localhost',
  user: 'root',
  password: 'zaqwsx',
  database: 'titanmanagerdb',
};
const conn = mysql.createConnection(cfg);
conn.query('SELECT email, firstname, lastname, password FROM users LIMIT 5', (err, rows) => {
  if (err) {
    console.error('DB ERR', err.message);
    process.exit(1);
  }
  console.log(JSON.stringify(rows, null, 2));
  conn.end();
});
