const users = [];

const MAX_USERNAME_LENGTH = 20;
const ROOMS = ["JavaScript", "GoLang", "C++", "Python", "Ruby", "Java"];

// Find a user in a room by name, ignoring case:
function findByName(username, room) {
  const name = username.trim().toLowerCase();
  return users.find(
    (user) => user.room === room && user.username.toLowerCase() === name
  );
}

// Find the earlier connection of a browser session that is rejoining:
function findStaleUser(username, room, session) {
  if (typeof username !== "string" || typeof session !== "string" || !session) {
    return undefined;
  }
  const user = findByName(username, room);
  return user && user.session === session ? user : undefined;
}

// Validate join details. Returns an error message, or null when valid.
function validateJoin(username, room) {
  if (typeof username !== "string" || username.trim() === "") {
    return "Please enter a username.";
  }
  if (username.trim().length > MAX_USERNAME_LENGTH) {
    return `Usernames can be at most ${MAX_USERNAME_LENGTH} characters.`;
  }
  if (username.trim().toLowerCase() === "discode") {
    return 'The name "DisCode" is reserved for the chat bot.';
  }
  if (!ROOMS.includes(room)) {
    return "Please choose one of the available rooms.";
  }
  if (findByName(username, room)) {
    return `The name "${username.trim()}" is already taken in ${room}.`;
  }
  return null;
}

// Join user to chat:
function joinUser(id, username, room, session) {
  const user = { id, username: username.trim(), room, session };
  users.push(user);

  return user;
}

// Get current user:
function getCurrentUser(id) {
  return users.find((user) => user.id === id);
}

// User leaves chat:
function userLeft(id) {
  const index = users.findIndex((user) => user.id === id);

  if (index !== -1) {
    return users.splice(index, 1)[0];
  }
}

// Get room users (without the session, which must stay private):
function getRoomUsers(room) {
  return users
    .filter((user) => user.room === room)
    .map(({ id, username, room }) => ({ id, username, room }));
}

module.exports = {
  validateJoin,
  findStaleUser,
  joinUser,
  getCurrentUser,
  userLeft,
  getRoomUsers,
};
