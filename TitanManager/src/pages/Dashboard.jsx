import { Link } from "react-router-dom";
import Layout from "../components/Layout";
import {
  getStoredUser,
  getUserId,
  getUserName,
} from "../utils/session";
import "../styles/dashboard.css";

const sports = [

  {
    name: "Basketball",
    route: "basketball",
    sportId: "SP001",
  },

  {
    name: "Football",
    route: "football",
    sportId: "SP002",
  },

  {
    name: "Volleyball",
    route: "volleyball",
    sportId: "SP003",
  },

  {
    name: "Badminton",
    route: "badminton",
    sportId: "SP004",
  },

  {
    name: "Cricket",
    route: "cricket",
    sportId: "SP005",
  },

  {
    name: "Hockey",
    route: "hockey",
    sportId: "SP006",
  },

];

function Dashboard() {
  const currentUser = getStoredUser();
  const playerId = getUserId(currentUser) || "Unknown";
  const userName = getUserName(currentUser);
  const userStatus = currentUser?.status || "Active";
  const userRole = currentUser?.role || "Player";

  return (

    <Layout>

      {/* WELCOME */}

      <div className="top-section">

        <h1
          style={{
            color: "#0f172a",
            marginBottom: "10px",
          }}
        >
          Welcome {userName}
        </h1>

        <p
          style={{
            color: "#475569",
          }}
        >
          Role: {userRole} • Status: {userStatus} • User ID: {playerId}
        </p>

      </div>

      {/* QUICK ACTIONS */}

      <h2 className="section-title">
        Quick Actions
      </h2>

      <div className="sports-grid">

        <Link
          to="/sports"
          className="sport-card"
        >
          <h2>Sports</h2>

          <p>
            Register for events
          </p>
        </Link>

        <Link
          to="/tournaments"
          className="sport-card"
        >
          <h2>Tournaments</h2>

          <p>
            Create tournaments
          </p>
        </Link>

        <Link
          to="/matches"
          className="sport-card"
        >
          <h2>Matches</h2>

          <p>
            View fixtures
          </p>
        </Link>

        <Link
          to="/profile"
          className="sport-card"
        >
          <h2>Profile</h2>

          <p>
            Player information
          </p>
        </Link>

      </div>


      {/* UPCOMING MATCHES */}

      <h2 className="section-title">
        Upcoming Matches
      </h2>

      <div className="matches">

        <div className="match-card">

          <h3>
            Basketball Finals
          </h3>

          <p>
            Team Alpha vs Team Beta
          </p>

          <p>
            Today - 6:00 PM
          </p>

        </div>

        <div className="match-card">

          <h3>
            Cricket League
          </h3>

          <p>
            Titans vs Warriors
          </p>

          <p>
            Tomorrow
          </p>

        </div>

        <div className="match-card">

          <h3>
            Football Championship
          </h3>

          <p>
            Red Hawks vs Falcons
          </p>

          <p>
            Sunday
          </p>

        </div>

      </div>

      {/* REGISTERED SPORTS */}

      <h2 className="section-title">
        Your Registered Sports
      </h2>

      <div className="matches">

        <div className="match-card">

          <h3>
            Basketball
          </h3>

          <p>
            Sport ID: SP001
          </p>

        </div>

        <div className="match-card">

          <h3>
            Cricket
          </h3>

          <p>
            Sport ID: SP005
          </p>

        </div>

      </div>

    </Layout>
  );
}

export default Dashboard;