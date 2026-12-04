import { useState } from "react";

export default function ProjectForm({ initialValues, onSubmit, submitLabel }) {
  const [values, setValues] = useState(
    initialValues ?? {
      titel: "",
      beschrijving: "",
      categorie: "",
      gitHubUrl: "",
      datum: "",
    }
  );
  const [error, setError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;
    setValues((prev) => ({ ...prev, [name]: value }));
  }

  function fieldError(name) {
    if (!fieldErrors) return null;
    const key = Object.keys(fieldErrors).find((k) => k.toLowerCase() === name.toLowerCase());
    return key ? fieldErrors[key].join(" ") : null;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError(null);
    setFieldErrors(null);
    setSubmitting(true);
    try {
      await onSubmit(values);
    } catch (err) {
      if (err.status === 401) {
        setError("Je bent niet (meer) ingelogd. Log opnieuw in om deze actie uit te voeren.");
      } else if (err.status === 403) {
        setError("Je hebt de rol Editor of Admin nodig om deze actie uit te voeren.");
      } else if (err.fieldErrors) {
        setFieldErrors(err.fieldErrors);
      } else {
        setError(err.message);
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      {error && <p role="alert">{error}</p>}

      <label htmlFor="titel">Titel</label>
      <input id="titel" name="titel" value={values.titel} onChange={handleChange} />
      {fieldError("Titel") && <p role="alert">{fieldError("Titel")}</p>}

      <label htmlFor="beschrijving">Beschrijving</label>
      <textarea
        id="beschrijving"
        name="beschrijving"
        value={values.beschrijving}
        onChange={handleChange}
      />
      {fieldError("Beschrijving") && <p role="alert">{fieldError("Beschrijving")}</p>}

      <label htmlFor="categorie">Categorie</label>
      <input id="categorie" name="categorie" value={values.categorie} onChange={handleChange} />
      {fieldError("Categorie") && <p role="alert">{fieldError("Categorie")}</p>}

      <label htmlFor="gitHubUrl">GitHub URL</label>
      <input id="gitHubUrl" name="gitHubUrl" value={values.gitHubUrl} onChange={handleChange} />
      {fieldError("GitHubUrl") && <p role="alert">{fieldError("GitHubUrl")}</p>}

      <label htmlFor="datum">Datum</label>
      <input
        id="datum"
        name="datum"
        type="date"
        value={values.datum}
        onChange={handleChange}
      />

      <button type="submit" disabled={submitting}>
        {submitLabel}
      </button>
    </form>
  );
}
