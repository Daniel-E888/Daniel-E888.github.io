const LOGIN_API_BASE = "http://localhost:5231";

document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("login-form");
  const errorEl = document.getElementById("login-error");
  const successEl = document.getElementById("login-success");

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    errorEl.textContent = "";
    successEl.textContent = "";

    const email = document.getElementById("login-email").value;
    const password = document.getElementById("login-password").value;

    try {
      const response = await fetch(`${LOGIN_API_BASE}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email, password }),
      });

      if (response.ok) {
        successEl.textContent = "Ingelogd.";
        window.location.href = "index.html";
      } else {
        errorEl.textContent = "Onjuiste combinatie van e-mail en wachtwoord.";
      }
    } catch {
      errorEl.textContent = "Kon geen verbinding maken met de API.";
    }
  });
});
