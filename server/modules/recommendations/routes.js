import express from "express";
import { requireUser } from "../../shared/middleware/auth.js";
import { getRecommendations } from "./service.js";

const router = express.Router();

router.get("/", requireUser, async (req, res) => {
    try {
        const recommendations = await getRecommendations(req.userId);
        return res.json({ recommendations });
    } catch (error) {
        console.error("Error fetching recommendations:", error);
        res.status(500).json({ error: "Error fetching recommendations" });
    }
});

export default router;
