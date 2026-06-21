import { Link } from "react-router-dom";

import "../styles/cards.css";

function SportCard({ sport }) {

  return (

    <Link
      to={`/sports/${sport.key}`}
      className="sport-card"
    >

      <h2>
        {sport.sportName}
      </h2>

      <p>
        Sport ID:
        {sport.sportId}
      </p>

      <p>
        Players Required:
        {sport.playersRequired}
      </p>

    </Link>
  );
}

export default SportCard;