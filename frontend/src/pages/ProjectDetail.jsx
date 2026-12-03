import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getProject } from "../api/projects";

export default function ProjectDetail() {
  const { id } = useParams();
  const [project, setProject] = useState(null);
  const [status, setStatus] = useState("loading"); // loading | notfound | error | ready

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
      <Link to="/projects">Terug naar projecten</Link>
    </article>
  );
}
