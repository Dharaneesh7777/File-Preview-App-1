const express = require("express");
const authMiddleware = require("../middleware/auth");
const adminMiddleware = require("../middleware/admin");
const { listUsers, deleteUser } = require("../controllers/adminController");

const router = express.Router();

router.use(authMiddleware, adminMiddleware);
router.get("/users", listUsers);
router.delete("/users/:id", deleteUser);

module.exports = router;
