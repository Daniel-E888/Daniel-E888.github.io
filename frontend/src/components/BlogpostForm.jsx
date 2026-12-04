import { useState } from "react";

export default function BlogpostForm({ initialValues, onSubmit, submitLabel }) {
  const [values, setValues] = useState(
    initialValues ?? {
      titel: "",
      inhoud: "",
      publicatiedatum: "",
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

      <label htmlFor="inhoud">Inhoud</label>
      <textarea id="inhoud" name="inhoud" value={values.inhoud} onChange={handleChange} />
      {fieldError("Inhoud") && <p role="alert">{fieldError("Inhoud")}</p>}

      <label htmlFor="publicatiedatum">Publicatiedatum</label>
      <input
        id="publicatiedatum"
        name="publicatiedatum"
        type="date"
        value={values.publicatiedatum}
        onChange={handleChange}
      />

      <button type="submit" disabled={submitting}>
        {submitLabel}
      </button>
    </form>
  );
}
