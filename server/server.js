require("dotenv").config();

const express =
  require("express");

const cors =
  require("cors");

const authRoutes =
  require("./routes/authRoutes");

const teamRoutes =
  require("./routes/teamRoutes");
const matchRoutes =
  require("./routes/matchRoutes");
const tournamentRoutes =
  require("./routes/tournamentRoutes");

const app = express();

/* MIDDLEWARE */

app.use(cors());

app.use(express.json());

/* ROUTES */

app.use(
  "/api/auth",
  authRoutes
);

app.use(
  "/api/teams",
  teamRoutes
);

app.use(
  "/api/matches",
  matchRoutes
);

app.use(
  "/api/tournaments",
  tournamentRoutes
);

app.get("/", (req, res) => {

  res.send(
    "Titan Manager API Running"
  );
});

const PORT =
  process.env.PORT || 5000;

app.listen(PORT, () => {

  console.log(
    `Server running on port ${PORT}`
  );
});