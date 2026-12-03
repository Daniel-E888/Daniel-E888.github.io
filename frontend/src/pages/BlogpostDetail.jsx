import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getBlogpost } from "../api/blogposts";

export default function BlogpostDetail() {
  const { id } = useParams();
  const [blogpost, setBlogpost] = useState(null);
  const [status, setStatus] = useState("loading"); // loading | notfound | error | ready

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      setStatus("loading");
      try {
        const data = await getBlogpost(id, controller.signal);
        setBlogpost(data);
        setStatus("ready");
      } catch (err) {
        if (err.name === "AbortError") return;
        setStatus(err.status === 404 ? "notfound" : "error");
      }
    }

    load();
    return () => controller.abort();
  }, [id]);

  if (status === "loading") {
    return <p>Blogpost laden...</p>;
  }

  if (status === "notfound") {
    return (
      <section>
        <h1>Blogpost niet gevonden</h1>
        <p>Deze blogpost bestaat niet (meer).</p>
        <Link to="/blogposts">Terug naar blog</Link>
      </section>
    );
  }

  if (status === "error") {
    return <p role="alert">Blogpost kon niet worden geladen.</p>;
  }

  return (
    <article>
      <h1>{blogpost.titel}</h1>
      <p>{new Date(blogpost.publicatiedatum).toLocaleDateString("nl-NL")}</p>
      <p>{blogpost.inhoud}</p>
      <Link to="/blogposts">Terug naar blog</Link>
    </article>
  );
}
