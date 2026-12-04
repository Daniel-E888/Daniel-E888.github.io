import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getBlogposts } from "../api/blogposts";
import { useAuth } from "../context/AuthContext";

export default function BlogpostsList() {
  const { hasRole } = useAuth();
  const [blogposts, setBlogposts] = useState([]);
  const [status, setStatus] = useState("loading"); // loading | error | ready

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      setStatus("loading");
      try {
        const data = await getBlogposts(controller.signal);
        setBlogposts(data);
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
    return <p>Blogposts laden...</p>;
  }

  if (status === "error") {
    return <p role="alert">Blogposts konden niet worden geladen.</p>;
  }

  return (
    <section>
      <h1>Blog</h1>

      {hasRole("Editor", "Admin") && (
        <p>
          <Link to="/blogposts/new">Nieuwe blogpost</Link>
        </p>
      )}

      {blogposts.length === 0 && <p>Er zijn nog geen blogposts.</p>}

      <ul>
        {blogposts.map((blogpost) => (
          <li key={blogpost.id}>
            <Link to={`/blogposts/${blogpost.id}`}>{blogpost.titel}</Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
