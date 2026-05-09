import api from "./client";

function passwordHeader(password) {
  if (!password) {
    return {};
  }

  return {
    "x-share-password": password,
  };
}

export function createShareLink(payload) {
  return api.post("/shares", payload);
}

export function fetchFileShareLinks(fileId) {
  return api.get(`/shares/file/${fileId}`);
}

export function deleteShareLink(shareId) {
  return api.delete(`/shares/${shareId}`);
}

export function fetchPublicShareInfo(token) {
  return api.get(`/public/shares/${token}`);
}

export function verifyPublicSharePassword(token, password) {
  return api.post(`/public/shares/${token}/verify-password`, { password });
}

export function fetchSharedPreviewBlob(token, password = "") {
  return api.get(`/public/shares/${token}/preview`, {
    responseType: "blob",
    headers: passwordHeader(password),
  });
}

export function fetchSharedText(token, password = "") {
  return api.get(`/public/shares/${token}/text`, {
    headers: passwordHeader(password),
  });
}

export function downloadSharedFile(token, password = "") {
  return api.get(`/public/shares/${token}/download`, {
    responseType: "blob",
    headers: passwordHeader(password),
  });
}
