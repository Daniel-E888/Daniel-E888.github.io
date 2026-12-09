import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { deleteProject, getProject } from "../api/projects";
import { useAuth } from "../context/AuthContext";

export default function ProjectDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { hasRole } = useAuth();
  const [project, setProject] = useState(null);
  const [status, setStatus] = useState("loading"); // loading | notfound | error | ready
  const [deleteError, setDeleteError] = useState(null);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      setStatus("loading");
      try {
        const data = await getProject(id, controller.signal);
        setProject(data);
        setStatus("ready");
      } catch (err) {
        // A newer request (for a different id) aborted this one — the newer
        // effect run already owns the UI, so this stale result is dropped.
        if (err.name === "AbortError") return;
        setStatus(err.status === 404 ? "notfound" : "error");
      }
    }

    load();
    return () => controller.abort();
  }, [id]);

  if (status === "loading") {
    return <p>Project laden...</p>;
  }

  if (status === "notfound") {
    return (
      <section>
        <h1>Project niet gevonden</h1>
        <p>Dit project bestaat niet (meer).</p>
        <Link to="/projects">Terug naar projecten</Link>
      </section>
    );
  }

  if (status === "error") {
    return <p role="alert">Project kon niet worden geladen.</p>;
  }

  async function handleDelete() {
    if (!window.confirm("Dit project verwijderen? Dit kan niet ongedaan worden gemaakt.")) {
      return;
    }
    setDeleteError(null);
    try {
      await deleteProject(id);
      navigate("/projects");
    } catch (err) {
      if (err.status === 401) {
        setDeleteError("Je bent niet (meer) ingelogd. Log opnieuw in om deze actie uit te voeren.");
      } else if (err.status === 403) {
        setDeleteError("Je hebt de rol Editor of Admin nodig om deze actie uit te voeren.");
      } else {
        setDeleteError(err.message);
      }
    }
  }

  return (
    <article>
      <h1>{project.titel}</h1>
      <p className="project-context">{project.categorie}</p>
      <p>{project.beschrijving}</p>
      <p>
        <a href={project.gitHubUrl} target="_blank" rel="noreferrer">
          Bekijk op GitHub
        </a>
      </p>
      <p>{new Date(project.datum).toLocaleDateString("nl-NL")}</p>

      {hasRole("Editor", "Admin") && (
        <p>
          <Link to={`/projects/${id}/edit`}>Bewerken</Link>{" "}
          <button type="button" onClick={handleDelete}>
            Verwijderen
          </button>
        </p>
      )}
      {deleteError && <p role="alert">{deleteError}</p>}

      <Link to="/projects">Terug naar projecten</Link>
    </article>
  );
}
