
import express from "express";
import { supabase } from "../supabase.js";
import { verifyToken } from "../middleware/authMiddleware.js";

const router = express.Router();

// READ: Mengambil semua buku
router.get("/", verifyToken, async (req, res) => {
    try {
        const { data, error } = await supabase
            .from("books")
            .select("*")
            .order("id", { ascending: true });

        if (error) {
            return res.status(500).json({
                message: "Gagal mengambil data buku",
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

// CREATE: Menambahkan buku
router.post("/", verifyToken, async (req, res) => {
    try {
        const { judul, author_id, description, tahun_terbit } = req.body;

        if (!judul || !String(judul).trim() || author_id == null) {
            return res.status(400).json({
                message: "Judul dan author_id wajib diisi"
            });
        }

        if (!Number.isInteger(Number(author_id))) {
            return res.status(400).json({
                message: "author_id harus berupa angka"
            });
        }

        const bukuBaru = {
            judul: String(judul).trim(),
            author_id: Number(author_id),
            description: description ?? null,
            tahun_terbit: tahun_terbit == null || tahun_terbit === ""
                ? null
                : Number(tahun_terbit)
        };

        if (
            bukuBaru.tahun_terbit !== null &&
            !Number.isInteger(bukuBaru.tahun_terbit)
        ) {
            return res.status(400).json({
                message: "tahun_terbit harus berupa angka"
            });
        }

        const { data, error } = await supabase
            .from("books")
            .insert(bukuBaru)
            .select()
            .single();

        if (error) {
            return res.status(500).json({
                message: "Gagal menambahkan buku",
                error: error.message
            });
        }

        res.status(201).json({
            message: "Buku berhasil ditambahkan",
            data
        });
    } catch (error) {
        res.status(500).json({
            message: "Terjadi kesalahan server"
        });
    }
});

// UPDATE: Mengubah data buku berdasarkan ID
router.put("/:id", verifyToken, async (req, res) => {
    try {
        const id = Number(req.params.id);
        const { judul, author_id, description, tahun_terbit } = req.body;

        if (!Number.isSafeInteger(id) || id <= 0) {
            return res.status(400).json({
                message: "ID buku tidak valid"
            });
        }

        const perubahan = {};

        if (judul !== undefined) {
            if (typeof judul !== "string" || !judul.trim()) {
                return res.status(400).json({
                    message: "Judul tidak boleh kosong"
                });
            }
            perubahan.judul = judul.trim();
        }

        if (author_id !== undefined) {
            if (author_id === "" || !Number.isInteger(Number(author_id))) {
                return res.status(400).json({
                    message: "author_id harus berupa angka"
                });
            }
            perubahan.author_id = Number(author_id);
        }

        if (description !== undefined) {
            perubahan.description = description;
        }

        if (tahun_terbit !== undefined) {
            if (
                tahun_terbit === "" ||
                tahun_terbit === null ||
                !Number.isInteger(Number(tahun_terbit))
            ) {
                return res.status(400).json({
                    message: "tahun_terbit harus berupa angka"
                });
            }
            perubahan.tahun_terbit = Number(tahun_terbit);
        }

        if (Object.keys(perubahan).length === 0) {
            return res.status(400).json({
                message: "Tidak ada data yang diubah"
            });
        }

        const { data, error } = await supabase
            .from("books")
            .update(perubahan)
            .eq("id", id)
            .select()
            .maybeSingle();

        if (error) {
            return res.status(500).json({
                message: "Gagal mengubah data buku",
                error: error.message
            });
        }

        if (!data) {
            return res.status(404).json({
                message: "Buku tidak ditemukan"
            });
        }

        res.json({
            message: "Buku berhasil diubah",
            data
        });
    } catch (error) {
        res.status(500).json({
            message: "Terjadi kesalahan server"
        });
    }
});

// DELETE: Menghapus buku berdasarkan ID
router.delete("/:id", verifyToken, async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isSafeInteger(id) || id <= 0) {
            return res.status(400).json({
                message: "ID buku tidak valid"
            });
        }

        const { data, error } = await supabase
            .from("books")
            .delete()
            .eq("id", id)
            .select("id")
            .maybeSingle();

        if (error) {
            return res.status(500).json({
                message: "Gagal menghapus buku",
                error: error.message
            });
        }

        if (!data) {
            return res.status(404).json({
                message: "Buku tidak ditemukan"
            });
        }

        res.json({
            message: "Buku berhasil dihapus"
        });
    } catch (error) {
        res.status(500).json({
            message: "Terjadi kesalahan server"
        });
    }
});

export default router;
