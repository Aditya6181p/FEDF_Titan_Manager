import { useState } from "react";
import Layout from "../components/Layout";
import TeamRegistrationForm from "../components/TeamRegistrationForm";
import sportsData from "../data/sportsData";
import {
  canEditEvent,
  getStoredUser,
  getUserId,
  getUserName,
} from "../utils/session";

import "../styles/sports.css";

const EVENTS_STORAGE_KEY = "titan_sport_events";
const DEFAULT_SPORT_KEY = Object.keys(sportsData)[0] || "";

function generateRoundRobinFixtures(teams) {
  const shuffled = [...teams].sort(() => Math.random() - 0.5);
  const fixtures = [];

  for (let index = 0; index < shuffled.length; index += 2) {
    const home = shuffled[index];
    const away = shuffled[index + 1] || null;

    fixtures.push({
      id: `FIX${Date.now()}${index}`,
      home: home?.teamName || "TBD",
      away: away ? away.teamName : "BYE",
      homeScore: away ? null : 0,
      awayScore: away ? null : 0,
      winner: away ? null : home?.teamName || null,
      status: away ? "Scheduled" : "Completed",
    });
  }

  return fixtures;
}

function getSportGroups(eventItem) {
  if (eventItem?.teamsBySport && typeof eventItem.teamsBySport === "object") {
    return eventItem.teamsBySport;
  }

  if (eventItem?.sportId) {
    return {
      [eventItem.sportId]: {
        sportId: eventItem.sportId,
        sportName: eventItem.sportName || "Selected sport",
        registeredTeams: Array.isArray(eventItem.registeredTeams) ? eventItem.registeredTeams : [],
        fixtures: Array.isArray(eventItem.fixtures) ? eventItem.fixtures : [],
      },
    };
  }

  return {};
}

function getEventFixtures(eventItem) {
  return Object.values(getSportGroups(eventItem)).flatMap((group) => Array.isArray(group.fixtures) ? group.fixtures : []);
}

function getEventWinnerSummary(eventItem) {
  const fixtures = getEventFixtures(eventItem);
  const wins = {};

  fixtures.forEach((fixture) => {
    if (!fixture.winner || fixture.winner === "BYE") {
      return;
    }

    wins[fixture.winner] = (wins[fixture.winner] || 0) + 1;
  });

  return Object.entries(wins)
    .map(([name, count]) => ({ name, count }))
    .sort((left, right) => right.count - left.count || left.name.localeCompare(right.name));
}

function buildDefaultEvents(userId, userName) {
  const defaults = [
    {
      eventId: "EV1001",
      eventName: "Open Sports Qualifiers",
      eventDate: "2026-07-15",
      venue: "Titan Indoor Arena",
      status: "Open",
      maxTeams: 4,
      registeredTeams: [],
      fixtures: [],
      description: "Qualifier round for regional basketball teams.",
      createdBy: "SYSTEM",
      createdByName: "System",
    },
  ];

  if (userId && userId !== "guest") {
    defaults.push({
      eventId: `EVU${userId}`,
      eventName: "My Open Sports League",
      eventDate: "2026-08-05",
      venue: "North Ground",
      status: "Open",
      maxTeams: 4,
      registeredTeams: [],
      fixtures: [],
      description: "Private cricket league managed by the logged-in user.",
      createdBy: String(userId),
      createdByName: userName,
    });
  }

  return defaults;
}

function initializeEvents(userId, userName) {
  const rawEvents = localStorage.getItem(EVENTS_STORAGE_KEY);

  if (!rawEvents) {
    const defaults = buildDefaultEvents(userId, userName);
    localStorage.setItem(EVENTS_STORAGE_KEY, JSON.stringify(defaults));
    return defaults;
  }

  try {
    const parsed = JSON.parse(rawEvents);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error("Failed to parse events:", error);
    
    return [];
  }
}

function findSportKeyById(sportId) {
  return Object.keys(sportsData).find(
    (key) => sportsData[key].sportId === sportId
  );
}

function generateEventId(existingEvents) {
  const numericIds = existingEvents
    .map((eventItem) =>
      Number(String(eventItem.eventId).replace(/\D/g, ""))
    )
    .filter((value) => Number.isFinite(value));

  const nextId =
    numericIds.length > 0 ? Math.max(...numericIds) + 1 : 1001;

  return `EV${nextId}`;
}

function Sports() {
  const currentUser = getStoredUser();
  const currentUserId = getUserId(currentUser) || "guest";
  const currentUserName = getUserName(currentUser);

  const [selectedSport, setSelectedSport] = useState(null);
  const [events, setEvents] = useState(() =>
    initializeEvents(currentUserId, currentUserName)
  );
  const [eventMessage, setEventMessage] = useState("");
  const [editingEventId, setEditingEventId] = useState(null);
  const [selectedEventId, setSelectedEventId] = useState(null);
  const [fixtureScores, setFixtureScores] = useState({});
  const [eventForm, setEventForm] = useState({
    eventName: "",
    eventDate: "",
    venue: "",
    status: "Open",
    maxTeams: 4,
    description: "",
  });

  const resetEventForm = () => {
    setEventForm({
      eventName: "",
      eventDate: "",
      venue: "",
      status: "Open",
      maxTeams: 4,
      description: "",
    });
  };

  const saveEvents = (nextEvents) => {
    setEvents(nextEvents);
    localStorage.setItem(
      EVENTS_STORAGE_KEY,
      JSON.stringify(nextEvents)
    );
  };

  const handleEventChange = (event) => {
    const value =
      event.target.name === "maxTeams"
        ? Number(event.target.value) || 2
        : event.target.value;

    setEventForm({
      ...eventForm,
      [event.target.name]: value,
    });
  };

  const handleEventSubmit = (event) => {
    event.preventDefault();

    if (editingEventId) {
      const eventBeingEdited = events.find(
        (item) => item.eventId === editingEventId
      );

      if (!canEditEvent(eventBeingEdited, currentUser)) {
        setEventMessage(
          "You can view this event, but only its creator can edit it."
        );
        return;
      }

      const updatedEvents = events.map((item) => {
        if (item.eventId !== editingEventId) {
          return item;
        }

        return {
          ...item,
          eventName: eventForm.eventName,
          eventDate: eventForm.eventDate,
          venue: eventForm.venue,
          status: eventForm.status,
          maxTeams: Number(eventForm.maxTeams) || item.maxTeams || 2,
          registeredTeams: item.registeredTeams || [],
          fixtures: item.fixtures || [],
          teamsBySport: item.teamsBySport || {},
          description: eventForm.description,
        };
      });

      saveEvents(updatedEvents);
      setEventMessage("Event updated successfully.");
    } else {
      const newEvent = {
        eventId: generateEventId(events),
        eventName: eventForm.eventName,
        eventDate: eventForm.eventDate,
        venue: eventForm.venue,
        status: eventForm.status,
        maxTeams: Number(eventForm.maxTeams) || 2,
        registeredTeams: [],
        fixtures: [],
        teamsBySport: {},
        description: eventForm.description,
        createdBy: String(currentUserId),
        createdByName: currentUserName,
      };

      saveEvents([newEvent, ...events]);
      setEventMessage("Event created successfully.");
    }

    setEditingEventId(null);
    resetEventForm();
  };

  const handleEditEvent = (selectedEvent) => {
    if (!canEditEvent(selectedEvent, currentUser)) {
      setEventMessage(
        "You can view this event, but only its creator can edit it."
      );
      return;
    }

    const sportKey =
      findSportKeyById(selectedEvent.sportId) ||
      DEFAULT_SPORT_KEY;

    setEditingEventId(selectedEvent.eventId);
    setEventForm({
      eventName: selectedEvent.eventName,
      eventDate: selectedEvent.eventDate,
      venue: selectedEvent.venue,
      status: selectedEvent.status,
      maxTeams: Number(selectedEvent.maxTeams) || 4,
      description: selectedEvent.description,
    });
    setEventMessage(`Editing ${selectedEvent.eventName}`);
  };

  const cancelEditing = () => {
    setEditingEventId(null);
    resetEventForm();
    setEventMessage("Edit canceled.");
  };

  const selectedEvent = events.find((item) => item.eventId === selectedEventId) || null;
  const selectedSportForEvent = selectedSport || Object.values(sportsData)[0] || null;

  const handleSelectEvent = (eventItem) => {
    setSelectedEventId(eventItem.eventId);
    setSelectedSport((currentSport) => currentSport || Object.values(sportsData)[0] || null);
    setEventMessage(`Selected ${eventItem.eventName}. Register teams for the chosen sport below.`);
  };

  const handleSelectSport = (sportItem) => {
    setSelectedSport(sportItem);
    setEventMessage(
      selectedEvent
        ? `Now registering for ${sportItem.sportName} in ${selectedEvent.eventName}.`
        : `Selected ${sportItem.sportName} for team registration.`
    );
  };

  const updateEventRegistration = (updatedEvent) => {
    saveEvents(
      events.map((item) =>
        item.eventId === updatedEvent.eventId ? updatedEvent : item
      )
    );
  };

  const handleFixtureScoreSubmit = (eventId, fixtureId) => {
    const currentEvent = events.find((item) => item.eventId === eventId);

    if (!currentEvent) {
      return;
    }

    const currentFixture = (currentEvent.fixtures || []).find(
      (fixture) => fixture.id === fixtureId
    );

    if (!currentFixture) {
      return;
    }

    const values = fixtureScores[`${eventId}-${fixtureId}`] || {};
    const homeScore = Number(values.homeScore ?? currentFixture.homeScore ?? 0);
    const awayScore = Number(values.awayScore ?? currentFixture.awayScore ?? 0);

    if (Number.isNaN(homeScore) || Number.isNaN(awayScore)) {
      setEventMessage("Please enter numeric scores for both teams.");
      return;
    }

    const winner =
      homeScore > awayScore
        ? currentFixture.home
        : awayScore > homeScore
          ? currentFixture.away
          : null;

    const nextFixtures = (currentEvent.fixtures || []).map((fixture) =>
      fixture.id === fixtureId
        ? {
            ...fixture,
            homeScore,
            awayScore,
            winner,
            status: "Completed",
          }
        : fixture
    );

    const nextEvent = {
      ...currentEvent,
      fixtures: nextFixtures,
      status: nextFixtures.every((fixture) => fixture.status === "Completed") ? "Completed" : "In Progress",
    };

    updateEventRegistration(nextEvent);
    setEventMessage(
      winner
        ? `Score updated. Winner: ${winner}`
        : "Score updated. The fixture is a draw."
    );
  };

  return (
    <Layout>
      <div className="sports-page">
        <h1 className="page-title">Sports Events</h1>

        <div className="event-panel">
          <h2>Create / Update Sports Events</h2>

          <p className="event-help-text">
            All users can view events. Only the event creator can edit them.
          </p>

          <form className="event-form-grid" onSubmit={handleEventSubmit}>
            <input
              type="text"
              name="eventName"
              placeholder="Event Name"
              value={eventForm.eventName}
              onChange={handleEventChange}
              required
            />

            <input
              type="date"
              name="eventDate"
              value={eventForm.eventDate}
              onChange={handleEventChange}
              required
            />

            <input
              type="text"
              name="venue"
              placeholder="Venue"
              value={eventForm.venue}
              onChange={handleEventChange}
              required
            />

            <input
              type="number"
              name="maxTeams"
              min="2"
              placeholder="Max Teams"
              value={eventForm.maxTeams}
              onChange={handleEventChange}
              required
            />

            <select
              name="status"
              value={eventForm.status}
              onChange={handleEventChange}
              required
            >
              <option value="Open">Open</option>
              <option value="Closed">Closed</option>
              <option value="Completed">Completed</option>
            </select>

            <textarea
              name="description"
              placeholder="Event description"
              value={eventForm.description}
              onChange={handleEventChange}
              required
            />

            <div className="event-form-actions">
              <button type="submit">
                {editingEventId ? "Update Event" : "Create Event"}
              </button>

              {editingEventId && (
                <button
                  type="button"
                  className="secondary-btn"
                  onClick={cancelEditing}
                >
                  Cancel Edit
                </button>
              )}
            </div>
          </form>

          {eventMessage && (
            <p className="event-message">{eventMessage}</p>
          )}
        </div>

        <div className="event-list-grid">
          {events.map((eventItem) => {
            const editable = canEditEvent(eventItem, currentUser);

            return (
              <article
                key={eventItem.eventId}
                className={`event-item-card ${selectedEventId === eventItem.eventId ? "event-item-card--selected" : ""}`}
                onClick={() => handleSelectEvent(eventItem)}
              >
                <div className="event-card-summary">
                  <h3>{eventItem.eventName}</h3>
                  <p className="event-chip">{eventItem.status}</p>
                  <p>Date: {eventItem.eventDate}</p>
                  <p>Venue: {eventItem.venue}</p>
                  <p>Teams: {(eventItem.registeredTeams || []).length}/{eventItem.maxTeams || 2}</p>
                  <p className="event-inline-note">Click to view details and register</p>
                </div>

                <div className="event-card-actions">
                  {editable ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleEditEvent(eventItem);
                      }}
                    >
                      Edit Event
                    </button>
                  ) : (
                    <span className="view-only-badge">View Only</span>
                  )}

                  <button
                    type="button"
                    className="secondary-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSelectEvent(eventItem);
                    }}
                  >
                    {selectedEventId === eventItem.eventId ? "Selected" : "Open Details"}
                  </button>
                </div>

              </article>
            );
          })}
        </div>

        {selectedEvent && (
          <section className="section-card selected-event-panel">
            <div className="selected-event-header">
              <div>
                <p className="event-chip">Selected Event</p>
                <h2>{selectedEvent.eventName}</h2>
                <p>{selectedEvent.description}</p>
              </div>
              <div className="selected-event-meta">
                <p><strong>Date:</strong> {selectedEvent.eventDate}</p>
                <p><strong>Venue:</strong> {selectedEvent.venue}</p>
                <p><strong>Status:</strong> {selectedEvent.status}</p>
                <p><strong>Teams:</strong> {(selectedEvent.registeredTeams || []).length}/{selectedEvent.maxTeams || 2}</p>
              </div>
            </div>

            <TeamRegistrationForm
              sport={selectedSportForEvent}
              event={selectedEvent}
              onTeamRegistered={(updatedEvent) => {
                updateEventRegistration(updatedEvent);
                setSelectedEventId(updatedEvent.eventId);
                setEventMessage(
                  `Team registered for ${updatedEvent.eventName}. Fixtures have been auto-generated when the slot is full.`
                );
              }}
            />

            {(() => {
              const sportGroups = getSportGroups(selectedEvent);

              return (
                <>
                  <div className="section-card" style={{ marginTop: 12 }}>
                    <h4>Teams Registered by Sport</h4>
                    {Object.keys(sportGroups).length > 0 ? (
                      <ul style={{ paddingLeft: 18, margin: 0, display: 'grid', gap: 8 }}>
                        {Object.values(sportGroups).map((group) => (
                          <li
                            key={group.sportId || group.sportName}
                            style={{
                              background: '#ffffff',
                              color: '#0f172a',
                              padding: 10,
                              borderRadius: 10,
                              border: '1px solid rgba(148, 163, 184, 0.25)',
                              boxShadow: '0 12px 24px rgba(15, 23, 42, 0.08)',
                            }}
                          >
                            <strong>{group.sportName || 'Selected sport'}</strong>
                            <div style={{ fontSize: 12, color: '#475569' }}>
                              {group.registeredTeams?.length || 0} team(s) registered • {group.fixtures?.length || 0} fixture(s)
                            </div>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p>No teams registered yet.</p>
                    )}
                  </div>

                  <div className="section-card" style={{ marginTop: 12 }}>
                    <h4>Auto Allocated Fixtures</h4>
                    {getEventFixtures(selectedEvent).length > 0 ? (
                      <ul style={{ paddingLeft: 18, margin: 0, display: 'grid', gap: 8 }}>
                        {getEventFixtures(selectedEvent).map((fixture) => (
                          <li
                            key={fixture.id}
                            style={{
                              background: '#ffffff',
                              color: '#0f172a',
                              padding: 10,
                              borderRadius: 10,
                              border: '1px solid rgba(148, 163, 184, 0.25)',
                              boxShadow: '0 12px 24px rgba(15, 23, 42, 0.08)',
                            }}
                          >
                            <div style={{ fontWeight: 700, color: '#0f172a' }}>{fixture.home} vs {fixture.away}</div>
                            <div style={{ fontSize: 12, color: '#475569' }}>
                              Status: {fixture.status}
                              {fixture.winner ? ` • Winner: ${fixture.winner}` : ''}
                            </div>
                            <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
                              <input
                                type="number"
                                min="0"
                                placeholder={fixture.home}
                                value={fixtureScores[`${selectedEvent.eventId}-${fixture.id}`]?.homeScore ?? fixture.homeScore ?? ''}
                                onChange={(e) =>
                                  setFixtureScores((current) => ({
                                    ...current,
                                    [`${selectedEvent.eventId}-${fixture.id}`]: {
                                      ...(current[`${selectedEvent.eventId}-${fixture.id}`] || {}),
                                      homeScore: e.target.value,
                                    },
                                  }))
                                }
                                style={{ width: 70 }}
                              />
                              <span>:</span>
                              <input
                                type="number"
                                min="0"
                                placeholder={fixture.away}
                                value={fixtureScores[`${selectedEvent.eventId}-${fixture.id}`]?.awayScore ?? fixture.awayScore ?? ''}
                                onChange={(e) =>
                                  setFixtureScores((current) => ({
                                    ...current,
                                    [`${selectedEvent.eventId}-${fixture.id}`]: {
                                      ...(current[`${selectedEvent.eventId}-${fixture.id}`] || {}),
                                      awayScore: e.target.value,
                                    },
                                  }))
                                }
                                style={{ width: 70 }}
                              />
                              <button type="button" onClick={() => handleFixtureScoreSubmit(selectedEvent.eventId, fixture.id)}>
                                Update Score
                              </button>
                            </div>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p>No fixtures have been generated yet. The fixtures will appear after the event reaches its max-team capacity.</p>
                    )}
                  </div>

                  <div className="section-card" style={{ marginTop: 12 }}>
                    <h4>Event Winners</h4>
                    {getEventWinnerSummary(selectedEvent).length > 0 ? (
                      <ul style={{ paddingLeft: 18, margin: 0 }}>
                        {getEventWinnerSummary(selectedEvent).map((entry) => (
                          <li key={entry.name}>
                            {entry.name} — {entry.count} wins
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p>Update fixture scores to list winners for this event.</p>
                    )}
                  </div>
                </>
              );
            })()}
          </section>
        )}

        <div className="sports-grid">
          {Object.entries(sportsData).map(([key, sport]) => (
            <div
              key={key}
              className="sport-card"
              onClick={() => handleSelectSport(sport)}
            >
              <h2>{sport.sportName}</h2>
              <p>{sport.sportId}</p>
              <p>Players: {sport.playersRequired}</p>
            </div>
          ))}
        </div>

        {selectedSport && (
          <div className="sport-details">
            <div className="sport-banner">
              <h1>{selectedSport.sportName}</h1>
              <p>Sport ID: {selectedSport.sportId}</p>
            </div>

            <div className="info-grid">
              <div className="info-card">
                <h3>Players Required</h3>
                <p>{selectedSport.playersRequired}</p>
              </div>

              <div className="info-card">
                <h3>Extra Players</h3>
                <p>{selectedSport.extraPlayers}</p>
              </div>

              <div className="info-card">
                <h3>Tournament Date</h3>
                <p>12 June 2026</p>
              </div>
            </div>

            <div className="section-card">
              <h2>Rules</h2>
              <ul>
                {selectedSport.rules.map((rule, index) => (
                  <li key={index}>{rule}</li>
                ))}
              </ul>
            </div>

            <TeamRegistrationForm sport={selectedSport} />

            <div className="section-card">
              <h2>Registered Teams</h2>
              <p> Titans - TM1023</p>
              <p> Warriors - TM2024</p>
            </div>

            <div className="section-card">
              <h2>Upcoming Matches</h2>
              <p> Titans vs Warriors</p>
              <p>Date: 20 June 2026</p>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}

export default Sports;
