import api from "./client";

export function fetchFiles(search = "") {
  return api.get("/files", {
    params: { search },
  });
}

function buildPasswordHeaders(filePassword) {
  if (!filePassword) {
    return {};
  }

  return {
    "x-file-password": filePassword,
  };
}

export function uploadFile(file, filePassword = "") {
  const formData = new FormData();
  formData.append("file", file);
  if (filePassword) {
    formData.append("filePassword", filePassword);
  }

  return api.post("/files/upload", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
}

export function deleteFile(fileId) {
  return api.delete(`/files/${fileId}`);
}

export function verifyFileAccess(fileId, password) {
  return api.post(`/files/${fileId}/access`, {
    password,
  });
}

export function downloadFile(fileId, filePassword = "") {
  return api.get(`/files/${fileId}/download`, {
    responseType: "blob",
    headers: buildPasswordHeaders(filePassword),
  });
}

export function fetchTextPreview(fileId, filePassword = "") {
  return api.get(`/files/${fileId}/text`, {
    headers: buildPasswordHeaders(filePassword),
  });
}

export function fetchPreviewBlob(fileId, filePassword = "") {
  return api.get(`/files/${fileId}/preview`, {
    responseType: "blob",
    headers: buildPasswordHeaders(filePassword),
  });
}

export function createSignedPreviewLink(fileId, filePassword = "", expiresInMinutes = 10) {
  return api.post(
    `/files/${fileId}/preview-link`,
    { expiresInMinutes },
    {
      headers: buildPasswordHeaders(filePassword),
    }
  );
}
