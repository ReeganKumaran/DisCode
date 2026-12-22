const users = [];

const MAX_USERNAME_LENGTH = 20;
const ROOMS = ["JavaScript", "GoLang", "C++", "Python", "Ruby", "Java"];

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
  const taken = users.some(
    (user) =>
      user.room === room &&
      user.username.toLowerCase() === username.trim().toLowerCase()
  );
  if (taken) {
    return `The name "${username.trim()}" is already taken in ${room}.`;
  }
  return null;
}

// Join user to chat:
function joinUser(id, username, room) {
  const user = { id, username: username.trim(), room };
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

// Get room users:
function getRoomUsers(room) {
  return users.filter((user) => user.room === room);
}

module.exports = {
  ROOMS,
  MAX_USERNAME_LENGTH,
  validateJoin,
  joinUser,
  getCurrentUser,
  userLeft,
  getRoomUsers,
};
