import { get, post, put, del } from "./client";

export function getProjects(signal) {
  return get("/api/projects", signal);
}

export function getProject(id, signal) {
  return get(`/api/projects/${id}`, signal);
}

export function createProject(dto) {
  return post("/api/projects", dto);
}

export function updateProject(id, dto) {
  return put(`/api/projects/${id}`, dto);
}

export function deleteProject(id) {
  return del(`/api/projects/${id}`);
}
