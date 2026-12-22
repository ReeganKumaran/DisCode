const chatForm = document.getElementById("chat-form");
const chatMessages = document.querySelector(".chat-messages");
const roomName = document.getElementById("room-name");
const userList = document.getElementById("users");
const userCount = document.getElementById("user-count");
const msgInput = document.getElementById("msg");
const sendBtn = document.getElementById("send-btn");
const statusEl = document.getElementById("status");
const typingEl = document.getElementById("typing");
const emptyState = document.getElementById("empty-state");

const BOT_NAME = "DisCode";
const TYPING_TIMEOUT = 2000;
const SESSION_KEY = "discode:session";
const JOIN_ERROR_KEY = "discode:joinError";

// Get username and room from URL:
const params = new URLSearchParams(location.search);
const username = (params.get("username") || "").trim();
const room = params.get("room") || "";

// Without a username or room there is nothing to join; go back to the form.
if (!username || !room) {
  location.replace("index.html");
}

// Identifies this tab, so the server can tell a reconnect from someone else
// using the same name.
function getSession() {
  try {
    const saved = sessionStorage.getItem(SESSION_KEY);
    if (saved) return saved;
  } catch (e) {
    // Storage may be disabled; the id then lasts until the page is closed.
  }

  const id = Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
    byte.toString(16).padStart(2, "0")
  ).join("");

  try {
    sessionStorage.setItem(SESSION_KEY, id);
  } catch (e) {
    // See above.
  }
  return id;
}

const session = getSession();

// Only connect when there is something to join.
const socket = io({ autoConnect: Boolean(username && room) });

// (Re)join the room on every connection, so a reconnect after a network
// drop puts the user back in the room.
socket.on("connect", () => {
  setStatus("online", "Online");
  setComposerEnabled(true);
  socket.emit("joinRoom", { username, room, session });
});

socket.on("disconnect", (reason) => {
  // The client does not retry when the server closed the connection, which
  // happens when this session was opened in another tab.
  setStatus(
    "offline",
    reason === "io server disconnect"
      ? "Disconnected, reload to rejoin"
      : "Reconnecting..."
  );
  setComposerEnabled(false);
  typingUsers.clear();
  renderTyping();
});

socket.on("connect_error", () => {
  setStatus("offline", "Connection failed, retrying...");
});

// Join was refused (e.g. username already taken): return to the form.
socket.on("joinError", (message) => {
  socket.disconnect();
  try {
    sessionStorage.setItem(JOIN_ERROR_KEY, message);
  } catch (e) {
    // Without storage the form simply opens without the explanation.
  }
  location.replace("index.html");
});

// Get room and users:
socket.on("roomUsers", ({ room, users }) => {
  outputRoomName(room);
  outputUsers(users);
});

socket.on("message", (msg) => {
  // Only auto-scroll if the user is already near the bottom.
  const nearBottom =
    chatMessages.scrollHeight - chatMessages.scrollTop - chatMessages.clientHeight <
    80;

  outputMessage(msg);

  if (nearBottom || msg.username === username) {
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }
});

// Typing indicator:
const typingUsers = new Set();

socket.on("typing", ({ username: who, isTyping }) => {
  if (isTyping) typingUsers.add(who);
  else typingUsers.delete(who);
  renderTyping();
});

let typingTimer = null;
let isTyping = false;

function stopTyping() {
  clearTimeout(typingTimer);
  if (isTyping) {
    isTyping = false;
    socket.emit("typing", false);
  }
}

msgInput.addEventListener("input", () => {
  if (!msgInput.value.trim()) {
    stopTyping();
    return;
  }
  if (!isTyping) {
    isTyping = true;
    socket.emit("typing", true);
  }
  clearTimeout(typingTimer);
  typingTimer = setTimeout(stopTyping, TYPING_TIMEOUT);
});

// Message submit:
chatForm.addEventListener("submit", (e) => {
  e.preventDefault();

  const msg = msgInput.value.trim();
  if (!msg || !socket.connected) return;

  socket.emit("chatMessage", msg);
  stopTyping();

  msgInput.value = "";
  msgInput.focus();
});

// Output message to DOM (text only, never HTML, to prevent script injection):
function outputMessage(msg) {
  if (emptyState) emptyState.remove();

  const div = document.createElement("div");
  div.classList.add("message");
  if (msg.username === BOT_NAME) div.classList.add("message-bot");
  else if (msg.username === username) div.classList.add("message-own");

  const meta = document.createElement("p");
  meta.className = "meta";
  meta.textContent = msg.username === username ? "You" : msg.username;

  const time = document.createElement("span");
  time.textContent = msg.time;
  meta.appendChild(time);

  const text = document.createElement("p");
  text.className = "text";
  text.textContent = msg.text;

  div.append(meta, text);
  chatMessages.appendChild(div);
}

// Add room name to DOM:
function outputRoomName(room) {
  roomName.textContent = room;
  document.title = `${room} | DisCode App`;
}

// Add users to DOM:
function outputUsers(users) {
  userList.replaceChildren(
    ...users.map((user) => {
      const li = document.createElement("li");
      li.textContent = user.username;
      if (user.username === username) {
        li.classList.add("is-self");
        li.textContent += " (you)";
      }
      return li;
    })
  );
  userCount.textContent = users.length;
}

function renderTyping() {
  const names = [...typingUsers];
  if (names.length === 0) typingEl.textContent = "";
  else if (names.length === 1) typingEl.textContent = `${names[0]} is typing...`;
  else if (names.length === 2)
    typingEl.textContent = `${names[0]} and ${names[1]} are typing...`;
  else typingEl.textContent = "Several people are typing...";
}

function setStatus(state, label) {
  statusEl.className = `status status-${state}`;
  statusEl.textContent = label;
}

function setComposerEnabled(enabled) {
  msgInput.disabled = !enabled;
  sendBtn.disabled = !enabled;
  if (enabled) msgInput.focus();
}
