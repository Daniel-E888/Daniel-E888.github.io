import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import ProjectsList from "./pages/ProjectsList";
import ProjectDetail from "./pages/ProjectDetail";
import ProjectNew from "./pages/ProjectNew";
import ProjectEdit from "./pages/ProjectEdit";
import BlogpostsList from "./pages/BlogpostsList";
import BlogpostDetail from "./pages/BlogpostDetail";
import BlogpostNew from "./pages/BlogpostNew";
import BlogpostEdit from "./pages/BlogpostEdit";
import Login from "./pages/Login";
import Register from "./pages/Register";
import NotFound from "./pages/NotFound";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Navigate to="/projects" replace />} />
          <Route path="/projects" element={<ProjectsList />} />
          <Route path="/projects/new" element={<ProjectNew />} />
          <Route path="/projects/:id" element={<ProjectDetail />} />
          <Route path="/projects/:id/edit" element={<ProjectEdit />} />
          <Route path="/blogposts" element={<BlogpostsList />} />
          <Route path="/blogposts/new" element={<BlogpostNew />} />
          <Route path="/blogposts/:id" element={<BlogpostDetail />} />
          <Route path="/blogposts/:id/edit" element={<BlogpostEdit />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
