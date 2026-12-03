import { get, post, put, del } from "./client";

export function getBlogposts(signal) {
  return get("/api/blogposts", signal);
}

export function getBlogpost(id, signal) {
  return get(`/api/blogposts/${id}`, signal);
}

export function createBlogpost(dto) {
  return post("/api/blogposts", dto);
}

export function updateBlogpost(id, dto) {
  return put(`/api/blogposts/${id}`, dto);
}

export function deleteBlogpost(id) {
  return del(`/api/blogposts/${id}`);
}
