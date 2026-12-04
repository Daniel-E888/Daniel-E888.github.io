import { useNavigate } from "react-router-dom";
import ProjectForm from "../components/ProjectForm";
import { createProject } from "../api/projects";

export default function ProjectNew() {
  const navigate = useNavigate();

  async function handleSubmit(values) {
    const created = await createProject(values);
    navigate(`/projects/${created.id}`);
  }

  return (
    <section>
      <h1>Nieuw project</h1>
      <ProjectForm onSubmit={handleSubmit} submitLabel="Aanmaken" />
    </section>
  );
}
