import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import ProjectForm from "../components/ProjectForm";
import { getProject, updateProject } from "../api/projects";

export default function ProjectEdit() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [initialValues, setInitialValues] = useState(null);
  const [status, setStatus] = useState("loading"); // loading | error | ready

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      setStatus("loading");
      try {
        const project = await getProject(id, controller.signal);
        setInitialValues({
          titel: project.titel,
          beschrijving: project.beschrijving,
          categorie: project.categorie,
          gitHubUrl: project.gitHubUrl,
          // <input type="date"> needs yyyy-MM-dd, the API returns a full ISO datetime.
          datum: project.datum.slice(0, 10),
        });
        setStatus("ready");
      } catch (err) {
        if (err.name === "AbortError") return;
        setStatus("error");
      }
    }

    load();
    return () => controller.abort();
  }, [id]);

  async function handleSubmit(values) {
    await updateProject(id, values);
    navigate(`/projects/${id}`);
  }

  if (status === "loading") {
    return <p>Project laden...</p>;
  }

  if (status === "error") {
    return <p role="alert">Project kon niet worden geladen.</p>;
  }

  return (
    <section>
      <h1>Project bewerken</h1>
      <ProjectForm initialValues={initialValues} onSubmit={handleSubmit} submitLabel="Opslaan" />
      <p>
        <Link to={`/projects/${id}`}>Annuleren</Link>
      </p>
    </section>
  );
}
