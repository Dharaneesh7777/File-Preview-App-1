const express = require("express");
const { serveSignedPreview } = require("../controllers/fileController");

const router = express.Router();

router.get("/signed/:token", serveSignedPreview);

module.exports = router;
