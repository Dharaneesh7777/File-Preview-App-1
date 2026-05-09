const express = require("express");
const authMiddleware = require("../middleware/auth");
const {
  generateShareLink,
  listFileShareLinks,
  removeShareLink,
} = require("../controllers/shareController");

const router = express.Router();

router.use(authMiddleware);
router.post("/", generateShareLink);
router.get("/file/:fileId", listFileShareLinks);
router.delete("/:id", removeShareLink);

module.exports = router;
