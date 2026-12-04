import { useNavigate } from "react-router-dom";
import BlogpostForm from "../components/BlogpostForm";
import { createBlogpost } from "../api/blogposts";

export default function BlogpostNew() {
  const navigate = useNavigate();

  async function handleSubmit(values) {
    const created = await createBlogpost(values);
    navigate(`/blogposts/${created.id}`);
  }

  return (
    <section>
      <h1>Nieuwe blogpost</h1>
      <BlogpostForm onSubmit={handleSubmit} submitLabel="Aanmaken" />
    </section>
  );
}
