const express = require("express");
const router = express.Router();

const roomController = require("../controllers/room.controller");
const authMiddleware = require("../middleware/auth.middleware");

router.get("/", authMiddleware, roomController.getRooms);
router.post("/", authMiddleware, roomController.createRoom);

module.exports = router;