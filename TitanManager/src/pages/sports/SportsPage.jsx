import { useParams } from "react-router-dom";
import RegistrationForm from "../../components/RegistrationForm";
import sportsData from "../../data/sportsData";

function SportsPage() {

  const { sportName } = useParams();

  const sport =
    sportsData[sportName];

  if (!sport) {

    return (
      <h1 style={{ color: "white" }}>
        Sport Not Found
      </h1>
    );
  }

  return (

    <RegistrationForm
      sportName={sport.sportName}
      sportId={sport.sportId}
    />

  );
}

export default SportsPage;