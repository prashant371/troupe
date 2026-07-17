import axios from "axios";
 
export const API_URL = import.meta.env.VITE_API_URL === "" ? "" : (import.meta.env.VITE_API_URL || "http://localhost:5000");

 
const client = axios.create({ baseURL: `${API_URL}/api` });
 
client.interceptors.request.use((config) => {
  const token = localStorage.getItem("troupe_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
 
// Turns a stored avatar path like "/uploads/x.png" into a full URL.
export function avatarSrc(avatarUrl) {
  if (!avatarUrl) return null;
  if (avatarUrl.startsWith("http")) return avatarUrl;
  return `${API_URL}${avatarUrl}`;
}
 
export default client;
