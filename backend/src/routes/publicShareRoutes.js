const express = require("express");
const optionalAuth = require("../middleware/optionalAuth");
const {
  getShareInfo,
  verifySharePassword,
  previewSharedFile,
  downloadSharedFile,
  previewSharedText,
} = require("../controllers/shareController");

const router = express.Router();

router.use(optionalAuth);
router.get("/:token", getShareInfo);
router.post("/:token/verify-password", verifySharePassword);
router.get("/:token/preview", previewSharedFile);
router.get("/:token/download", downloadSharedFile);
router.get("/:token/text", previewSharedText);

module.exports = router;
