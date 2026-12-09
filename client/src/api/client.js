import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_URL || "/api";

const api = axios.create({
  baseURL: API_BASE_URL,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("careerhub_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const loginUser = (credentials) => api.post("/auth/login", credentials);
export const registerUser = (payload) => api.post("/auth/register", payload);
export const fetchCurrentUser = () => api.get("/auth/me");

export const fetchUsers = (params = {}) => api.get("/users", { params });
export const fetchUserProfile = (id) => api.get(`/users/${id}`);
export const updateMyProfile = (data) => api.put("/users/me", data);

export const fetchConnections = () => api.get("/connections");
export const sendConnectionRequest = (recipientId) =>
  api.post("/connections", { recipientId });
export const acceptConnection = (id) => api.patch(`/connections/${id}/accept`);
export const removeConnection = (id) => api.delete(`/connections/${id}`);

export const fetchResumes = (params = {}) => api.get("/resumes", { params });
export const fetchResumeById = (id) => api.get(`/resumes/${id}`);
export const createResume = (data) => api.post("/resumes", data);
export const updateResume = (id, data) => api.put(`/resumes/${id}`, data);
export const deleteResume = (id) => api.delete(`/resumes/${id}`);

export const fetchVacancies = (params = {}) =>
  api.get("/vacancies", {
    params: typeof params === "string" ? { search: params } : params,
  });
export const fetchVacancyById = (id) => api.get(`/vacancies/${id}`);
export const addVacancy = (vacancy) => api.post("/vacancies", vacancy);
export const updateVacancy = (id, updatedVacancy) =>
  api.put(`/vacancies/${id}`, updatedVacancy);
export const deleteVacancy = (id) => api.delete(`/vacancies/${id}`);
export const applyToVacancy = (id, payload) =>
  api.post(`/vacancies/${id}/responses`, payload);
export const updateResponseStatus = (vacancyId, responseId, status) =>
  api.patch(`/vacancies/${vacancyId}/responses/${responseId}`, { status });

export const fetchPosts = (params = {}) => api.get("/posts", { params });
export const createPost = (data) => api.post("/posts", data);
export const togglePostLike = (id) => api.post(`/posts/${id}/like`);
export const addPostComment = (id, text) =>
  api.post(`/posts/${id}/comments`, { text });
export const deletePost = (id) => api.delete(`/posts/${id}`);

export const fetchAdminStats = () => api.get("/admin/stats");
export const fetchAdminUsers = () => api.get("/admin/users");
export const updateAdminUserRole = (id, role) =>
  api.patch(`/admin/users/${id}/role`, { role });
export const deleteAdminUser = (id) => api.delete(`/admin/users/${id}`);

export default api;

