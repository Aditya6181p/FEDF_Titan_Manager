import { useEffect, useState, useCallback } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import Layout from "../components/Layout";
import API from "../services/api";
import { getUserId } from "../utils/session";
import "../styles/tournamentsPage.css";

function TournamentDetails() {
  const { id } = useParams();
  const [tournament, setTournament] = useState(null);
  const [matches, setMatches] = useState([]);
  const [scores, setScores] = useState({});
  const [deleting, setDeleting] = useState(false);
  const [loading, setLoading] = useState(true);

  const userId = getUserId();
  const navigate = useNavigate();

  const tournamentWinner = (() => {
    const completedMatches = matches.filter((match) =>
      String(match.status || '').toLowerCase() === 'completed' || Boolean(match.winner)
    );

    if (completedMatches.length === 0) return null;

    const finalRound = completedMatches.reduce(
      (highest, match) => Math.max(highest, Number(match.roundNumber || 1)),
      0
    );

    return (
      completedMatches
        .filter((match) => Number(match.roundNumber || 1) === finalRound)
        .sort((a, b) => (Number(b.matchIndex || 0) - Number(a.matchIndex || 0)))
        .find((match) => match.winner)?.winner || null
    );
  })();

  const isTournamentCompleted =
    matches.length > 0 &&
    matches.every((match) => String(match.status || '').toLowerCase() === 'completed');

  const refreshMatches = useCallback(async () => {
    try {
      const m = await API.get(`/matches?tournamentId=${encodeURIComponent(id)}`);
      setMatches(Array.isArray(m.data) ? m.data : []);
    } catch (err) {
      console.error('Failed to refresh matches:', err);
    }
  }, [id]);

  useEffect(() => {
    async function load() {
      try {
        const res = await API.get(`/tournaments/${id}`);
        setTournament(res.data || null);
        await refreshMatches();
      } catch (err) {
        console.error("Failed to load tournament details:", err);
      } finally {
        setLoading(false);
      }
    }

    load();
  }, [id, refreshMatches]);

  const deleteTournament = async () => {
    if (!window.confirm('Delete this tournament and all related fixtures?')) {
      return;
    }

    setDeleting(true);
    try {
      await API.delete(`/tournaments/${id}`, {
        params: { userId },
        data: { userId },
        headers: { "X-User-Id": userId },
      });
      navigate('/tournaments');
    } catch (err) {
      console.error('Failed to delete tournament:', err);
      alert(err?.response?.data?.message || 'Unable to delete tournament');
    } finally {
      setDeleting(false);
    }
  };

  useEffect(() => {
    const handler = (e) => {
      try {
        const tid = e?.detail?.tournamentId;
        if (String(tid) === String(id)) {
          refreshMatches();
        }
      } catch (err) {
        console.warn('teamRegistered handler error', err);
      }
    };

    window.addEventListener('teamRegistered', handler);
    return () => window.removeEventListener('teamRegistered', handler);
  }, [id, refreshMatches]);

  const handleScoreChange = (matchId, field, value) => {
    setScores((s) => ({ ...s, [matchId]: { ...(s[matchId] || {}), [field]: value } }));
  };

  const submitScore = async (match) => {
    try {
      const s = scores[match.matchId] || {};
      const teamAScore = Number(s.teamAScore);
      const teamBScore = Number(s.teamBScore);

      if (isNaN(teamAScore) || isNaN(teamBScore)) {
        alert('Please enter valid numeric scores for both teams.');
        return;
      }

      await API.put('/matches/score', { matchId: match.matchId, teamAScore, teamBScore, updatedBy: userId });
      await refreshMatches();
      alert('Score updated');
    } catch (err) {
      console.error('Failed to update score:', err);
      alert(err?.response?.data?.message || 'Failed to update score');
    }
  };

  if (loading) return (
    <Layout>
      <div className="tournament-page"><p>Loading...</p></div>
    </Layout>
  );

  if (!tournament) return (
    <Layout>
      <div className="tournament-page">
        <p>Tournament not found: {id}</p>
        <p><Link to="/tournaments">Back to tournaments</Link></p>
      </div>
    </Layout>
  );

  return (
    <Layout>
      <div className="tournament-page">
        <h1>{tournament.tournamentName}</h1>
        <p>Tournament ID: {tournament.tournamentId}</p>
        <p>Sport: {tournament.sportName} ({tournament.sportId})</p>
        <p>Visibility: {tournament.visibility}</p>
        <p>Fixture Type: {tournament.fixtureType}</p>
        <p>Max Teams: {tournament.maxTeams}</p>
        <p>Date: {tournament.tournamentDate || "-"}</p>
        <p>Venue: {tournament.venue || "-"}</p>

        {tournamentWinner ? (
          <p style={{ fontWeight: 700, color: '#7ef29a' }}>
            Tournament Winner: {tournamentWinner}
          </p>
        ) : isTournamentCompleted ? (
          <p style={{ color: '#f4c542' }}>Tournament completed. The champion will appear once the final result is confirmed.</p>
        ) : null}

        <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 12 }}>
          <h2 style={{ margin: 0 }}>Matches</h2>
          <button onClick={refreshMatches} style={{ padding: '6px 10px' }}>Refresh Matches</button>
          {String(userId) === String(tournament.createdBy) && (
            <button
              onClick={deleteTournament}
              disabled={deleting}
              style={{ padding: '6px 10px', backgroundColor: '#c62828', color: '#fff' }}
            >
              {deleting ? 'Deleting...' : 'Delete Tournament'}
            </button>
          )}
        </div>
        {matches.length === 0 ? (
  <p>No matches scheduled yet.</p>
) : (
  <>
    {/* Bracket view for knockout-style tournaments */}
    {String(tournament.fixtureType).toLowerCase().includes('knock') && (
      <div className="bracket-view" style={{ display: 'flex', gap: 20, marginBottom: 20 }}>
        {(() => {
          const rounds = {};
          matches.forEach((mm) => {
            const r = Number(mm.roundNumber || 1);
            rounds[r] = rounds[r] || [];
            rounds[r].push(mm);
          });
          const keys = Object.keys(rounds).map(Number).sort((a, b) => a - b);
          return keys.map((rk) => (
            <div key={rk} style={{ minWidth: 180 }}>
              <h3>Round {rk}</h3>
              <ul style={{ listStyle: 'none', padding: 0 }}>
                {rounds[rk].map((gm) => (
                  <li key={gm.matchId} style={{ padding: 8, background: '#0b1220', marginBottom: 8, borderRadius: 6 }}>
                    <div style={{ fontWeight: 700 }}>{gm.matchName}</div>
                    <div style={{ fontSize: 13, color: '#9aa' }}>{gm.teamA || 'TBD'} vs {gm.teamB || 'TBD'}</div>
                    <div style={{ fontSize: 12, color: '#9aa' }}>Status: {gm.status}{gm.winner ? ` — Winner: ${gm.winner}` : ''}</div>
                  </li>
                ))}
              </ul>
            </div>
          ));
        })()}
      </div>
    )}

    <table className="fixture-table">
      <thead>
        <tr>
          <th>Match</th>
          <th>Date</th>
          <th>Status</th>
        </tr>
      </thead>
      <tbody>
        {matches.map((m) => (
          <tr key={m.matchId}>
            <td>
              {m.matchName}
              {m.teamA || m.teamB ? (
                <div style={{ fontSize: '0.9rem', color: '#9aa' }}>
                  <div>Teams: {m.teamA || 'TBD'} vs {m.teamB || 'TBD'}</div>
                </div>
              ) : null}
            </td>
            <td>{m.matchDate || "-"}</td>
            <td>
              <div>{m.status}</div>
              {m.teamAScore !== null && m.teamBScore !== null ? (
                <div style={{ fontSize: '0.9rem', color: '#c9d2e0' }}>
                  Score: {m.teamAScore} - {m.teamBScore}
                </div>
              ) : null}
              {m.winner ? (
                <div style={{ fontSize: '0.9rem', color: '#7ef29a', fontWeight: 600 }}>
                  Winner: {m.winner}
                </div>
              ) : null}
              {m.status !== 'Completed' && (
                <div style={{ marginTop: 8 }}>
                  {/* score inputs + button */}
                  {String(userId) === String(tournament.createdBy) && m.teamA && m.teamB ? (
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      <input
                        type="number"
                        placeholder={m.teamA}
                        value={(scores[m.matchId] && scores[m.matchId].teamAScore) || ''}
                        onChange={(e) => handleScoreChange(m.matchId, 'teamAScore', e.target.value)}
                        style={{ width: 70 }}
                      />
                      <span>:</span>
                      <input
                        type="number"
                        placeholder={m.teamB}
                        value={(scores[m.matchId] && scores[m.matchId].teamBScore) || ''}
                        onChange={(e) => handleScoreChange(m.matchId, 'teamBScore', e.target.value)}
                        style={{ width: 70 }}
                      />
                      <button onClick={() => submitScore(m)}>Submit Score</button>
                    </div>
                  ) : null}
                </div>
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </>
)}


        <p><Link to="/tournaments">Back to tournaments</Link></p>
      </div>
    </Layout>
  );
}

export default TournamentDetails;
