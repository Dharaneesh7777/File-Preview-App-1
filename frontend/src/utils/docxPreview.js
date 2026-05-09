import mammoth from "mammoth/mammoth.browser";

export function getFileExtension(filename = "") {
  const parts = String(filename).toLowerCase().split(".");
  return parts.length > 1 ? parts.pop() : "";
}

export function isDocxFile(file) {
  return getFileExtension(file?.original_name || file?.filename || "") === "docx";
}

export async function convertDocxBlobToHtml(blob) {
  const arrayBuffer = await blob.arrayBuffer();
  const { value } = await mammoth.convertToHtml({ arrayBuffer });
  return value || "";
}