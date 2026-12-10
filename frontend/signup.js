const API_BASE = new URLSearchParams(window.location.search).get("api") || getDefaultApiBase();

function getDefaultApiBase() {
  if (window.location.protocol === "file:") return "http://localhost:5000";

  const isLocalHost = ["localhost", "127.0.0.1", "[::1]"].includes(window.location.hostname);
  if (isLocalHost && window.location.port !== "5000") {
    return `${window.location.protocol}//${window.location.hostname}:5000`;
  }

  return window.location.origin;
}
const REGISTER_ENDPOINT = `${API_BASE.replace(/\/$/, "")}/api/auth/register`;

const form = document.querySelector("#signup-form");
const nameInput = document.querySelector("#signup-name");
const emailInput = document.querySelector("#signup-email");
const passwordInput = document.querySelector("#signup-password");
const confirmInput = document.querySelector("#signup-confirm");
const errorBox = document.querySelector("#signup-error");
const submitButton = document.querySelector("#signup-submit");
const submitLabel = document.querySelector("#signup-submit-label");

function showError(message) {
  errorBox.textContent = message;
  errorBox.classList.remove("hidden");
}

function clearError() {
  errorBox.textContent = "";
  errorBox.classList.add("hidden");
}

function updatePasswordGuidance() {
  const password = passwordInput.value;
  const lengthIndicator = document.querySelector("#password-length");
  const byteIndicator = document.querySelector("#password-bytes");
  const byteLength = new TextEncoder().encode(password).length;

  lengthIndicator.classList.toggle("valid", password.length >= 6);
  byteIndicator.classList.toggle("valid", byteLength > 0 && byteLength <= 72);
  byteIndicator.classList.toggle("invalid", byteLength > 72);
}

function attachPasswordToggle(buttonId, input) {
  const button = document.querySelector(buttonId);
  button.addEventListener("click", () => {
    const show = input.type === "password";
    input.type = show ? "text" : "password";
    button.setAttribute("aria-label", show ? "Hide password" : "Show password");
    button.setAttribute("aria-pressed", String(show));
  });
}

async function submitSignup(event) {
  event.preventDefault();
  clearError();
  if (!form.reportValidity()) return;

  const password = passwordInput.value;
  const passwordBytes = new TextEncoder().encode(password).length;
  if (passwordBytes > 72) {
    showError("Password must be no more than 72 UTF-8 bytes.");
    passwordInput.focus();
    return;
  }
  if (password !== confirmInput.value) {
    showError("Your passwords don’t match. Check both fields and try again.");
    confirmInput.focus();
    return;
  }

  submitButton.disabled = true;
  submitLabel.textContent = "Creating your account...";
  try {
    const response = await fetch(REGISTER_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: nameInput.value.trim(),
        email: emailInput.value.trim(),
        password
      })
    });

    let data = null;
    try {
      data = await response.json();
    } catch {
      if (response.ok) throw new Error("The server returned an invalid response.");
    }

    if (!response.ok) throw new Error(data?.message || `Could not create account (${response.status}).`);
    if (!data?.token || !data.user || data.user.role !== "user") {
      throw new Error("The server returned an invalid account response.");
    }

    localStorage.setItem("backend1Token", data.token);
    localStorage.setItem("backend1User", JSON.stringify(data.user));
    window.location.assign(new URL("./", window.location.href).href);
  } catch (error) {
    showError(error.message || "Unable to create your account. Please try again.");
  } finally {
    submitButton.disabled = false;
    submitLabel.textContent = "Create account";
  }
}

passwordInput.addEventListener("input", updatePasswordGuidance);
form.addEventListener("submit", submitSignup);
attachPasswordToggle("#signup-password-toggle", passwordInput);
attachPasswordToggle("#confirm-password-toggle", confirmInput);
document.querySelector("#year").textContent = new Date().getFullYear();
