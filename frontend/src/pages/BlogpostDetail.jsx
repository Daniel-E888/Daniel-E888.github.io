import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { deleteBlogpost, getBlogpost } from "../api/blogposts";
import { useAuth } from "../context/AuthContext";

export default function BlogpostDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { hasRole } = useAuth();
  const [blogpost, setBlogpost] = useState(null);
  const [status, setStatus] = useState("loading"); // loading | notfound | error | ready
  const [deleteError, setDeleteError] = useState(null);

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

  async function handleDelete() {
    if (!window.confirm("Deze blogpost verwijderen? Dit kan niet ongedaan worden gemaakt.")) {
      return;
    }
    setDeleteError(null);
    try {
      await deleteBlogpost(id);
      navigate("/blogposts");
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
      <h1>{blogpost.titel}</h1>
      <p>{new Date(blogpost.publicatiedatum).toLocaleDateString("nl-NL")}</p>
      <p>{blogpost.inhoud}</p>

      {hasRole("Editor", "Admin") && (
        <p>
          <Link to={`/blogposts/${id}/edit`}>Bewerken</Link>{" "}
          <button type="button" onClick={handleDelete}>
            Verwijderen
          </button>
        </p>
      )}
      {deleteError && <p role="alert">{deleteError}</p>}

      <Link to="/blogposts">Terug naar blog</Link>
    </article>
  );
}
