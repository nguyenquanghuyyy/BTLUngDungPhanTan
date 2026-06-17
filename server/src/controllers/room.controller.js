const { publisher } = require("../config/redis");
const db = require("../config/db");

exports.getRooms = async (req, res) => {
    try {
        const [rooms] = await db.execute(
            "SELECT * FROM rooms ORDER BY id ASC"
        );

        res.json(rooms);

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Loi server khi lay danh sach phong"
        });
    }
};

exports.createRoom = async (req, res) => {
    try {
        const { room_name } = req.body;

        if (!room_name || room_name.trim() === "") {
            return res.status(400).json({
                message: "Ten phong khong duoc de trong"
            });
        }

        const [existingRooms] = await db.execute(
            "SELECT id FROM rooms WHERE room_name = ?",
            [room_name]
        );

        if (existingRooms.length > 0) {
            return res.status(400).json({
                message: "Phong chat da ton tai"
            });
        }

        const [result] = await db.execute(
            "INSERT INTO rooms (room_name) VALUES (?)",
            [room_name]
        );

        const newRoom = {
            id: result.insertId,
            room_name: room_name
        };

        await publisher.publish(
            "room_events",
            JSON.stringify({
                type: "ROOM_CREATED",
                room: newRoom
        })
    );

    res.status(201).json({
        message: "Tao phong thanh cong",
        room: newRoom
    });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Loi server khi tao phong"
        });
    }
};