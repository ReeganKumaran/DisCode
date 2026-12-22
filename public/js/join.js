const joinForm = document.getElementById("join-form");
const usernameInput = document.getElementById("username");
const roomSelect = document.getElementById("room");
const errorBox = document.getElementById("join-error");

const STORAGE_KEY = "discode:lastJoin";
const JOIN_ERROR_KEY = "discode:joinError";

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
try {
  const joinError = sessionStorage.getItem(JOIN_ERROR_KEY);
  if (joinError) {
    showError(joinError);
    sessionStorage.removeItem(JOIN_ERROR_KEY);
  }
} catch (e) {
  // Ignore unavailable storage.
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
