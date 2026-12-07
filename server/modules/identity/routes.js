import express from 'express';
import { getOrCreateUser } from './service.js';

const router = express.Router();

// GET /api/users
router.get('/', async (req, res) => {
    try {
        const existingUserId = req.cookies.user_id;
        const userId = await getOrCreateUser(existingUserId);

        if (!existingUserId) {
            res.cookie("user_id", userId, {
                httpOnly: true,
                secure: process.env.NODE_ENV === "production",
                sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
                maxAge: 1000 * 60 * 60 * 24 * 30,
            });
        }

        return res.json({ user_id: userId });

    } catch (err) {
        console.error("Error handling user cookie", err);
        res.status(500).json({ error: "Internal server error" });
    }
});

export default router;