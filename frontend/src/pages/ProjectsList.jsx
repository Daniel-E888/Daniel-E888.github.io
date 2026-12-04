import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getProjects } from "../api/projects";
import { useAuth } from "../context/AuthContext";

export default function ProjectsList() {
  const { hasRole } = useAuth();
  const [projects, setProjects] = useState([]);
  const [status, setStatus] = useState("loading"); // loading | error | ready

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      setStatus("loading");
      try {
        const data = await getProjects(controller.signal);
        setProjects(data);
        setStatus("ready");
      } catch (err) {
        if (err.name === "AbortError") return;
        setStatus("error");
      }
    }

    load();
    return () => controller.abort();
  }, []);

  if (status === "loading") {
    return <p>Projecten laden...</p>;
  }

  if (status === "error") {
    return <p role="alert">Projecten konden niet worden geladen.</p>;
  }

  return (
    <section>
      <h1>Projecten</h1>

      {hasRole("Editor", "Admin") && (
        <p>
          <Link to="/projects/new">Nieuw project</Link>
        </p>
      )}

      {projects.length === 0 && <p>Er zijn nog geen projecten.</p>}

      <ul>
        {projects.map((project) => (
          <li key={project.id}>
            <Link to={`/projects/${project.id}`}>{project.titel}</Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
