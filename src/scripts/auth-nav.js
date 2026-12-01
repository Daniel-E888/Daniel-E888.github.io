const API_BASE = "http://localhost:5231";

async function initAuthNav() {
  const navList = document.querySelector("nav ul");
  if (!navList) return;

  const item = document.createElement("li");
  navList.appendChild(item);

  try {
    const response = await fetch(`${API_BASE}/api/auth/me`, {
      credentials: "include",
    });

    if (!response.ok) {
      throw new Error("not authenticated");
    }

    const user = await response.json();
    const logoutButton = document.createElement("button");
    logoutButton.className = "button";
    logoutButton.textContent = `Uitloggen (${user.email})`;
    logoutButton.addEventListener("click", async () => {
      await fetch(`${API_BASE}/api/auth/logout`, {
        method: "POST",
        credentials: "include",
      });
      window.location.reload();
    });
    item.appendChild(logoutButton);
  } catch {
    const loginLink = document.createElement("a");
    loginLink.className = "button";
    loginLink.href = "/login.html";
    loginLink.textContent = "Inloggen";
    item.appendChild(loginLink);
  }
}

document.addEventListener("DOMContentLoaded", initAuthNav);
