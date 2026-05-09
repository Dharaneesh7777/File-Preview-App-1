const express = require("express");
const authMiddleware = require("../middleware/auth");
const { upload } = require("../middleware/upload");
const {
  uploadFile,
  listFiles,
  generatePreviewLink,
  verifyFileAccess,
  downloadFile,
  previewFile,
  deleteFile,
  previewTextFile,
} = require("../controllers/fileController");

const router = express.Router();

router.use(authMiddleware);
router.get("/", listFiles);
router.post("/upload", upload.single("file"), uploadFile);
router.post("/:id/preview-link", generatePreviewLink);
router.post("/:id/access", verifyFileAccess);
router.get("/:id/preview", previewFile);
router.get("/:id/download", downloadFile);
router.get("/:id/text", previewTextFile);
router.delete("/:id", deleteFile);

module.exports = router;
