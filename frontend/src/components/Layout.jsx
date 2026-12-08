import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Layout() {
  const { user, loading, logout, hasRole } = useAuth();
  const canManage = hasRole("Editor", "Admin");

  return (
    <>
      <header>
        <nav>
          <ul>
            <li>
              <NavLink to="/projects">Projecten</NavLink>
            </li>
            <li>
              <NavLink to="/blogposts">Blog</NavLink>
            </li>
            {!loading && !user && (
              <>
                <li>
                  <NavLink to="/login">Inloggen</NavLink>
                </li>
                <li>
                  <NavLink to="/register">Registreren</NavLink>
                </li>
              </>
            )}
            {!loading && user && (
              <li>
                <span>
                  {user.email} ({canManage ? user.roles.join(", ") : "Gast"})
                </span>
                <button type="button" onClick={logout}>
                  Uitloggen
                </button>
              </li>
            )}
          </ul>
        </nav>
      </header>
      <main>
        <Outlet />
      </main>
      <footer>
        <p>Gemaakt door Daniël Eekhout (21104727)</p>
        <p>Gehost op Azure Container Apps</p>
      </footer>
    </>
  );
}
