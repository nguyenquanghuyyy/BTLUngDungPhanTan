const db = require("../config/db");

exports.getMessagesByRoom = async (req, res) => {
    try {
        const { roomId } = req.params;

        const [messages] = await db.execute(
            `
            SELECT 
                messages.id,
                messages.content,
                messages.created_at,
                users.id AS user_id,
                users.username,
                rooms.id AS room_id,
                rooms.room_name
            FROM messages
            JOIN users ON messages.user_id = users.id
            JOIN rooms ON messages.room_id = rooms.id
            WHERE messages.room_id = ?
            ORDER BY messages.created_at DESC
            LIMIT 50
            `,
            [roomId]
        );

        res.json(messages.reverse());

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Loi server khi lay lich su tin nhan"
        });
    }
};