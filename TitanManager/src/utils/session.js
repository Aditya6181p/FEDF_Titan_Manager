const TOKEN_KEY = "token";
const USER_KEY = "user";
const LEGACY_PLAYER_ID_KEY = "playerId";

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function isAuthenticated() {
  return Boolean(getToken());
}

export function getStoredUser() {
  const rawUser = localStorage.getItem(USER_KEY);

  if (!rawUser) {
    return null;
  }

  try {
    return JSON.parse(rawUser);
  } catch (error) {
    console.error("Failed to parse stored user:", error);
    return null;
  }
}

export function getUserId(user = getStoredUser()) {
  if (user?.id !== undefined && user?.id !== null) {
    return String(user.id);
  }

  if (user?.playerId !== undefined && user?.playerId !== null) {
    return String(user.playerId);
  }

  if (user?.email) {
    return String(user.email);
  }

  const legacyPlayerId = localStorage.getItem(LEGACY_PLAYER_ID_KEY);

  return legacyPlayerId ? String(legacyPlayerId) : null;
}

export function getUserName(user = getStoredUser()) {
  if (!user) {
    return "Player";
  }

  const firstName = user.firstname || "";
  const lastName = user.lastname || "";
  const combined = `${firstName} ${lastName}`.trim();

  if (combined) {
    return combined;
  }

  return user.name || user.email || "Player";
}

export function getUserStatus(user = getStoredUser()) {
  return user?.status || "Active";
}

export function persistSession({ token, user }) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  }

  if (user) {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  }

  const userId = getUserId(user);

  if (userId) {
    localStorage.setItem(LEGACY_PLAYER_ID_KEY, userId);
  }
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  localStorage.removeItem(LEGACY_PLAYER_ID_KEY);
}

export function canEditEvent(event, user = getStoredUser()) {
  if (!event) {
    return false;
  }

  const userId = getUserId(user);
  const role = String(user?.role || "").toLowerCase();

  if (role === "admin") {
    return true;
  }

  if (!userId) {
    return false;
  }

  return String(event.createdBy) === String(userId);
}
