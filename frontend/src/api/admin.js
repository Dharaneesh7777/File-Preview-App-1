import api from "./client";

export function fetchUsers() {
  return api.get("/admin/users");
}

export function removeUser(userId) {
  return api.delete(`/admin/users/${userId}`);
}
