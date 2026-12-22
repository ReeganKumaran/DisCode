const joinForm = document.getElementById("join-form");
const usernameInput = document.getElementById("username");
const roomSelect = document.getElementById("room");
const errorBox = document.getElementById("join-error");

const STORAGE_KEY = "discode:lastJoin";

function showError(message) {
  errorBox.textContent = message;
  errorBox.hidden = !message;
}

// Restore the last used username/room:
try {
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
  if (saved.username) usernameInput.value = saved.username;
  if (saved.room) roomSelect.value = saved.room;
} catch (e) {
  // Ignore unavailable or corrupt storage.
}

// Show an error passed back from the chat page (e.g. name already taken):
const params = new URLSearchParams(location.search);
if (params.get("error")) {
  showError(params.get("error"));
  history.replaceState(null, "", location.pathname);
}

usernameInput.focus();

joinForm.addEventListener("submit", (e) => {
  const username = usernameInput.value.trim();

  if (!username) {
    e.preventDefault();
    showError("Please enter a username.");
    usernameInput.focus();
    return;
  }

  usernameInput.value = username;
  showError("");

  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ username, room: roomSelect.value })
    );
  } catch (err) {
    // Storage may be disabled; joining still works.
  }
});
