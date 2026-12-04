import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import BlogpostForm from "../components/BlogpostForm";
import { getBlogpost, updateBlogpost } from "../api/blogposts";

export default function BlogpostEdit() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [initialValues, setInitialValues] = useState(null);
  const [status, setStatus] = useState("loading"); // loading | error | ready

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      setStatus("loading");
      try {
        const blogpost = await getBlogpost(id, controller.signal);
        setInitialValues({
          titel: blogpost.titel,
          inhoud: blogpost.inhoud,
          publicatiedatum: blogpost.publicatiedatum.slice(0, 10),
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
    await updateBlogpost(id, values);
    navigate(`/blogposts/${id}`);
  }

  if (status === "loading") {
    return <p>Blogpost laden...</p>;
  }

  if (status === "error") {
    return <p role="alert">Blogpost kon niet worden geladen.</p>;
  }

  return (
    <section>
      <h1>Blogpost bewerken</h1>
      <BlogpostForm initialValues={initialValues} onSubmit={handleSubmit} submitLabel="Opslaan" />
      <p>
        <Link to={`/blogposts/${id}`}>Annuleren</Link>
      </p>
    </section>
  );
}
