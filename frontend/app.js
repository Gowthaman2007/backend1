const API_BASE = new URLSearchParams(window.location.search).get("api") || getDefaultApiBase();

function getDefaultApiBase() {
  if (window.location.protocol === "file:") return "http://localhost:5000";

  const isLocalHost = ["localhost", "127.0.0.1", "[::1]"].includes(window.location.hostname);
  if (isLocalHost && window.location.port !== "5000") {
    return `${window.location.protocol}//${window.location.hostname}:5000`;
  }

  return window.location.origin;
}
const AUTH_ENDPOINT = `${API_BASE.replace(/\/$/, "")}/api/auth`;

const state = {
  role: "user",
  token: localStorage.getItem("backend1Token"),
  user: readStoredUser()
};

const form = document.querySelector("#login-form");
const emailInput = document.querySelector("#email");
const passwordInput = document.querySelector("#password");
const submitButton = document.querySelector("#submit-button");
const submitLabel = document.querySelector("#submit-label");
const errorBox = document.querySelector("#form-error");
const errorMessage = document.querySelector("#form-error-message");
const lockoutCountdown = document.querySelector("#lockout-countdown");
let lockoutTimer = null;

function readStoredUser() {
  try {
    const stored = localStorage.getItem("backend1User");
    return stored ? JSON.parse(stored) : null;
  } catch {
    localStorage.removeItem("backend1User");
    return null;
  }
}

async function sendRequest(path, options = {}) {
  const headers = new Headers(options.headers || {});
  headers.set("Content-Type", "application/json");
  if (state.token) headers.set("Authorization", `Bearer ${state.token}`);

  const response = await fetch(`${AUTH_ENDPOINT}${path}`, { ...options, headers });
  let data = null;
  try {
    data = await response.json();
  } catch {
    if (response.ok) throw new Error("The server returned an invalid response.");
  }
  if (!response.ok) {
    const error = new Error(data?.message || `Request failed (${response.status})`);
    error.status = response.status;
    error.retryAfter = data?.retryAfter;
    throw error;
  }
  return data;
}

function showError(message) {
  errorMessage.textContent = message;
  errorBox.classList.remove("hidden");
}

function clearError() {
  if (lockoutTimer) clearInterval(lockoutTimer);
  lockoutTimer = null;
  errorMessage.textContent = "";
  lockoutCountdown.textContent = "";
  lockoutCountdown.classList.add("hidden");
  errorBox.classList.add("hidden");
}

function startLockoutCountdown(seconds) {
  let remaining = Math.max(1, Math.ceil(Number(seconds) || 0));
  if (lockoutTimer) clearInterval(lockoutTimer);

  const updateCountdown = () => {
    const minutes = Math.floor(remaining / 60);
    const secondsPart = String(remaining % 60).padStart(2, "0");
    lockoutCountdown.textContent = `Wait ${minutes}:${secondsPart}`;
    lockoutCountdown.classList.remove("hidden");
    submitButton.disabled = true;

    if (remaining <= 0) {
      clearError();
      submitButton.disabled = false;
      submitLabel.textContent = `Sign in as ${state.role}`;
    }
    remaining -= 1;
  };

  updateCountdown();
  lockoutTimer = setInterval(updateCountdown, 1000);
}

function setRole(role) {
  state.role = role;
  document.querySelectorAll("[data-role]").forEach((tab) => {
    const active = tab.dataset.role === role;
    tab.classList.toggle("active", active);
    tab.setAttribute("aria-selected", String(active));
  });
  document.querySelector("#role-note").innerHTML =
    `<span class="note-indicator"></span><span>Signing in as ${role === "admin" ? "an" : "a"} <strong>${role}</strong></span>`;
  submitLabel.textContent = `Sign in as ${role}`;
  document.querySelector("#signup-prompt").classList.toggle("hidden", role === "admin");
  clearError();
}

function showSignedIn(user) {
  state.user = user;
  form.classList.add("hidden");
  document.querySelector("#signup-prompt").classList.add("hidden");
  document.querySelector("#signed-in-error").classList.add("hidden");
  document.querySelector(".role-switch").classList.add("hidden");
  document.querySelector("#role-note").classList.add("hidden");
  document.querySelector(".intro").classList.add("hidden");
  document.querySelector("#signed-in").classList.remove("hidden");
  document.querySelector("#signed-in-copy").textContent =
    `${user.name} · ${user.email} · ${user.role === "admin" ? "Administrator" : "User"}`;
  document.querySelector("#page-title").textContent = "Signed in";
}

function showLogin() {
  state.token = null;
  state.user = null;
  localStorage.removeItem("backend1Token");
  localStorage.removeItem("backend1User");
  form.reset();
  form.classList.remove("hidden");
  document.querySelector("#signup-prompt").classList.remove("hidden");
  document.querySelector(".role-switch").classList.remove("hidden");
  document.querySelector("#role-note").classList.remove("hidden");
  document.querySelector(".intro").classList.remove("hidden");
  document.querySelector("#signed-in").classList.add("hidden");
  document.querySelector("#signed-in-error").classList.add("hidden");
  document.querySelector("#page-title").innerHTML = 'Welcome<br />back<span class="title-dot">.</span>';
  setRole(state.role);
}

async function submitLogin(event) {
  event.preventDefault();
  clearError();
  if (!form.reportValidity()) return;

  submitButton.disabled = true;
  submitLabel.textContent = "Checking credentials...";
  try {
    const data = await sendRequest("/login", {
      method: "POST",
      body: JSON.stringify({
        email: emailInput.value.trim(),
        password: passwordInput.value
      })
    });

    if (!data?.token || !data.user || !["user", "admin"].includes(data.user.role)) {
      throw new Error("The server returned an invalid sign-in response.");
    }
    if (data.user.role !== state.role) {
      throw new Error(
        state.role === "admin"
          ? "These credentials do not belong to an admin account. Choose User sign in if this is a user account."
          : "These credentials belong to an admin account. Choose Admin sign in to continue."
      );
    }

    state.token = data.token;
    localStorage.setItem("backend1Token", data.token);
    localStorage.setItem("backend1User", JSON.stringify(data.user));
    showSignedIn(data.user);
  } catch (error) {
    showError(error.message || "Unable to sign in. Please try again.");
    if (error.status === 429) startLockoutCountdown(error.retryAfter);
  } finally {
    if (!lockoutTimer) submitButton.disabled = false;
    if (!state.user) submitLabel.textContent = `Sign in as ${state.role}`;
  }
}

async function restoreSession() {
  if (!state.token || !state.user) return;
  try {
    const data = await sendRequest("/me");
    if (!data?.user || !["user", "admin"].includes(data.user.role)) {
      throw new Error("The server returned an invalid account response.");
    }
    state.user = data.user;
    localStorage.setItem("backend1User", JSON.stringify(data.user));
    showSignedIn(data.user);
  } catch (error) {
    if (error.status === 401) {
      showLogin();
      return;
    }
    showError("Could not verify your saved sign-in. Check your connection and sign in again.");
    state.token = null;
    state.user = null;
    document.querySelector("#signed-in").classList.add("hidden");
  }
}

document.querySelectorAll("[data-role]").forEach((tab) => {
  tab.addEventListener("click", () => setRole(tab.dataset.role));
});

document.querySelector("#password-toggle").addEventListener("click", (event) => {
  const button = event.currentTarget;
  const showing = passwordInput.type === "password";
  passwordInput.type = showing ? "text" : "password";
  button.setAttribute("aria-label", showing ? "Hide password" : "Show password");
  button.setAttribute("aria-pressed", String(showing));
});

form.addEventListener("submit", submitLogin);
document.querySelector("#sign-out-button").addEventListener("click", async () => {
  try {
    await sendRequest("/logout", { method: "POST" });
  } catch (error) {
    if (error.status !== 401) {
      const signedInError = document.querySelector("#signed-in-error");
      signedInError.textContent = error.message || "Could not sign out. Please try again.";
      signedInError.classList.remove("hidden");
      return;
    }
  }
  showLogin();
});

document.querySelector("#year").textContent = new Date().getFullYear();
setRole(state.role);
restoreSession();
