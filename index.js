import express from "express";
import dotenv from "dotenv";
import { createClient } from "@supabase/supabase-js";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";

import verifyToken from "./middleware/authMiddleware.js";
import { validateRegister } from "./middleware/validationMiddleware.js";

dotenv.config();

const app = express();
const port = 3000;

const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_ANON_KEY
);

app.use(express.json());
app.use(express.static("public"));

function createSlug(text) {
    return String(text)
        .toLowerCase()
        .trim()
        .replace(/\s+/g, "-")
        .replace(/[^\w-]+/g, "")
        .replace(/--+/g, "-");
}

app.get("/", (req, res) => {
    res.sendFile("index.html", {
        root: "public"
    });
});

/* =========================
   DETAIL DATA USER
========================= */

app.get("/me", verifyToken, async (req, res) => {
    try {
        // Akun Supabase Auth tidak selalu punya baris dengan ID sama di public.users.
        if (req.user.authProvider === "supabase") {
            return res.status(200).json({
                message: "Berhasil mengakses data user",
                user: {
                    id: req.user.id,
                    username: req.user.username || "",
                    name: req.user.name || req.user.email?.split("@")[0] || "Member",
                    email: req.user.email || "",
                    created_at: req.user.created_at
                }
            });
        }

        // Tetap dukung akun lama yang login lewat tabel public.users.
        const { data: user, error } = await supabase
            .from("users")
            .select("id, username, name, email, created_at")
            .eq("id", req.user.id)
            .maybeSingle();

        if (error) {
            return res.status(500).json({
                message: "Gagal mengambil data user",
                error: error.message
            });
        }

        if (!user) {
            return res.status(404).json({ message: "User tidak ditemukan" });
        }

        return res.status(200).json({
            message: "Berhasil mengakses data user",
            user
        });
    } catch (error) {
        console.error("ERROR /ME:", error);
        return res.status(500).json({ message: "Terjadi kesalahan pada server" });
    }
});

/* =========================
   DAFTAR BUKU
========================= */

app.get("/books", verifyToken, async (req, res) => {
    try {
        const { data, error } = await supabase
            .from("books")
            .select("*")
            .order("id", { ascending: true });

        if (error) {
            console.error("ERROR BOOKS:", error);

            return res.status(500).json({
                message: "Gagal mengambil data buku",
                error: error.message
            });
        }

        return res.status(200).json(data);
    } catch (error) {
        console.error("ERROR BOOKS SERVER:", error);

        return res.status(500).json({
            message: "Terjadi kesalahan pada server"
        });
    }
});

/* =========================
   DETAIL BUKU
========================= */

app.get("/books/:id", verifyToken, async (req, res) => {
    try {
        const bookId = req.params.id;

        const { data, error } = await supabase
            .from("books")
            .select("*")
            .eq("id", bookId)
            .maybeSingle();

        if (error) {
            console.error("ERROR DETAIL BOOK:", error);

            return res.status(500).json({
                message: "Gagal mengambil detail buku",
                error: error.message
            });
        }

        if (!data) {
            return res.status(404).json({
                message: "Buku tidak ditemukan"
            });
        }

        let author = null;

        if (data.author_id !== null && data.author_id !== undefined) {
            const { data: authorData, error: authorError } =
                await supabase
                    .from("authors")
                    .select("*")
                    .eq("id", data.author_id)
                    .maybeSingle();

            if (authorError) {
                console.error("ERROR AUTHOR BUKU:", authorError);
            }

            author = authorData ?? null;
        }

        return res.json({
            message: "Detail buku berhasil diambil",
            data: {
                ...data,
                author
            }
        });
    } catch (error) {
        console.error("ERROR DETAIL BOOK SERVER:", error);

        return res.status(500).json({
            message: "Terjadi kesalahan pada server"
        });
    }
});

/* =========================
   DAFTAR AUTHOR
========================= */

app.get("/authors", verifyToken, async (req, res) => {
    try {
        const { data, error } = await supabase
            .from("authors")
            .select("*")
            .order("id", { ascending: true });

        if (error) {
            console.error("ERROR AUTHORS:", error);

            return res.status(500).json({
                message: "Gagal mengambil data penulis",
                error: error.message
            });
        }

        return res.status(200).json(data);
    } catch (error) {
        console.error("ERROR AUTHORS SERVER:", error);

        return res.status(500).json({
            message: "Terjadi kesalahan pada server"
        });
    }
});

/* =========================
   DETAIL AUTHOR
========================= */

app.get("/authors/:slug", verifyToken, async (req, res) => {
    try {
        const slug = req.params.slug;

        const { data, error } = await supabase
            .from("authors")
            .select("*");

        if (error) {
            console.error("ERROR DETAIL AUTHOR:", error);

            return res.status(500).json({
                message: "Gagal mengambil data author",
                error: error.message
            });
        }

        const author = data.find((item) => {
            return item.name &&
                createSlug(item.name) === slug;
        });

        if (!author) {
            return res.status(404).json({
                message: "Author tidak ditemukan"
            });
        }

        return res.json({
            message: "Detail author",
            data: author
        });
    } catch (error) {
        console.error("ERROR DETAIL AUTHOR:", error);

        return res.status(500).json({
            message: "Terjadi kesalahan pada server"
        });
    }
});

/* =========================
   REGISTER
========================= */

app.post("/register", validateRegister, async (req, res) => {
    try {
        const {
            username,
            name,
            email,
            password
        } = req.body;

        if (!username || !name || !email || !password) {
            return res.status(400).json({
                message: "Username, nama, email, dan password wajib diisi"
            });
        }

        const { data: usernameUser, error: usernameError } =
            await supabase
                .from("users")
                .select("id")
                .eq("username", username)
                .maybeSingle();

        if (usernameError) {
            return res.status(500).json({
                message: "Gagal memeriksa username",
                error: usernameError.message
            });
        }

        if (usernameUser) {
            return res.status(400).json({
                message: "Username sudah digunakan"
            });
        }

        const { data: emailUser, error: emailError } =
            await supabase
                .from("users")
                .select("id")
                .eq("email", email)
                .maybeSingle();

        if (emailError) {
            return res.status(500).json({
                message: "Gagal memeriksa email",
                error: emailError.message
            });
        }

        if (emailUser) {
            return res.status(400).json({
                message: "Email sudah digunakan"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const { data, error } = await supabase
            .from("users")
            .insert([
                {
                    username,
                    name,
                    email,
                    password: hashedPassword
                }
            ])
            .select("id, username, name, email, created_at")
            .single();

        if (error) {
            console.error("ERROR REGISTER:", error);

            return res.status(400).json({
                message: "Gagal membuat user",
                error: error.message
            });
        }

        return res.status(201).json({
            message: "Register berhasil",
            user: data
        });
    } catch (error) {
        console.error("ERROR REGISTER SERVER:", error);

        return res.status(500).json({
            message: "Terjadi kesalahan pada server"
        });
    }
});

/* =========================
   LOGIN
========================= */

app.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: "Email dan password wajib diisi"
            });
        }

        const { data: user, error } = await supabase
            .from("users")
            .select("*")
            .eq("email", email)
            .maybeSingle();

        if (error) {
            console.error("ERROR LOGIN SUPABASE:", error);

            return res.status(500).json({
                message: "Gagal mengambil data user",
                error: error.message
            });
        }

        if (!user) {
            return res.status(401).json({
                message: "Email atau password salah"
            });
        }

        const passwordBenar = await bcrypt.compare(
            password,
            user.password
        );

        if (!passwordBenar) {
            return res.status(401).json({
                message: "Email atau password salah"
            });
        }

        if (!process.env.JWT_SECRET) {
            console.error("JWT_SECRET belum diatur di file .env");

            return res.status(500).json({
                message: "Konfigurasi server belum lengkap"
            });
        }

        const token = jwt.sign(
            {
                id: user.id,
                username: user.username,
                name: user.name,
                email: user.email
            },
            process.env.JWT_SECRET,
            {
                expiresIn: "1h"
            }
        );

        return res.json({
            message: "Login berhasil",
            token,
            user: {
                id: user.id,
                username: user.username,
                name: user.name,
                email: user.email
            }
        });
    } catch (error) {
        console.error("ERROR LOGIN:", error);

        return res.status(500).json({
            message: "Terjadi kesalahan pada server"
        });
    }
});

/* =========================
   TEST MIDDLEWARE
========================= */

app.get("/test-middleware", (req, res) => {
    return res.json({
        message: "Middleware Express berhasil berjalan"
    });
});

/* =========================
   JALANKAN SERVER
========================= */

app.listen(port, () => {
    console.log("================================");
    console.log(`Server berjalan di http://localhost:${port}`);
    console.log("================================");
});