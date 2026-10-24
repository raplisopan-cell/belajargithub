import express from "express";
import { supabase } from "../supabase.js";
import { verifyToken } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/", verifyToken, async (req, res) => {
    try {
        const { data, error } = await supabase
            .from("authors")
            .select("*")
            .order("id", { ascending: true });

        if (error) {
            return res.status(500).json({
                message: "Gagal mengambil data penulis",
                error: error.message
            });
        }

        res.json(data);
    } catch (error) {
        res.status(500).json({
            message: "Terjadi kesalahan server"
        });
    }
});

export default router;