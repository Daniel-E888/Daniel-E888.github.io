export class ApiError extends Error {
  constructor(status, message, fieldErrors = null) {
    super(message);
    this.status = status;
    // { FieldName: ["error 1", "error 2"] } from ASP.NET's automatic
    // [Required]-validation 400 response, or null for anything else.
    this.fieldErrors = fieldErrors;
  }
}

async function request(path, options = {}) {
  const response = await fetch(path, {
    credentials: "include",
    headers: options.body ? { "Content-Type": "application/json" } : undefined,
    ...options,
  });

  if (response.status === 204) {
    return null;
  }

  // Validation errors come back as "application/problem+json", not "application/json".
  const isJson = response.headers.get("content-type")?.includes("json");
  const data = isJson ? await response.json() : null;

  if (!response.ok) {
    const message =
      (Array.isArray(data) && data.join(", ")) ||
      data?.title ||
      data?.message ||
      response.statusText;
    throw new ApiError(response.status, message, data?.errors ?? null);
  }

  return data;
}

export function get(path, signal) {
  return request(path, { method: "GET", signal });
}

export function post(path, body) {
  return request(path, { method: "POST", body: JSON.stringify(body) });
}

export function put(path, body) {
  return request(path, { method: "PUT", body: JSON.stringify(body) });
}

export function del(path) {
  return request(path, { method: "DELETE" });
}
