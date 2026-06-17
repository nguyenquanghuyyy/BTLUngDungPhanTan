const express = require("express");
const router = express.Router();

const messageController = require("../controllers/message.controller");
const authMiddleware = require("../middleware/auth.middleware");

router.get("/room/:roomId", authMiddleware, messageController.getMessagesByRoom);

module.exports = router;