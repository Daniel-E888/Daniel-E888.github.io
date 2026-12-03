import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <section>
      <h1>Pagina niet gevonden</h1>
      <p>Deze pagina bestaat niet.</p>
      <Link to="/projects">Terug naar projecten</Link>
    </section>
  );
}
