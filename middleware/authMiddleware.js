import jwt from "jsonwebtoken";
import { createClient } from "@supabase/supabase-js";

// Mendukung dua jenis token: Supabase Auth dan JWT lama dari endpoint /login.
async function verifyToken(req, res, next) {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({ message: "Token login tidak ditemukan" });
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
        return res.status(401).json({ message: "Token login tidak ditemukan" });
    }

    // Pertama, coba verifikasi token Supabase lewat server Supabase.
    if (process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY) {
        try {
            const supabaseAuth = createClient(
                process.env.SUPABASE_URL,
                process.env.SUPABASE_ANON_KEY,
                { auth: { persistSession: false, autoRefreshToken: false } }
            );
            const { data, error } = await supabaseAuth.auth.getUser(token);

            if (!error && data?.user) {
                const authUser = data.user;
                req.user = {
                    id: authUser.id,
                    email: authUser.email || "",
                    username: authUser.user_metadata?.username || "",
                    name: authUser.user_metadata?.display_name ||
                        authUser.user_metadata?.full_name ||
                        authUser.user_metadata?.name ||
                        (authUser.email || "Member").split("@")[0],
                    created_at: authUser.created_at,
                    authProvider: "supabase"
                };
                return next();
            }
        } catch (error) {
            // Jika bukan token Supabase, lanjut coba JWT aplikasi lama.
        }
    }

    // Kompatibilitas untuk endpoint /login lama yang memakai jsonwebtoken.
    try {
        if (!process.env.JWT_SECRET) {
            return res.status(401).json({ message: "Sesi login tidak valid" });
        }
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = { ...decoded, authProvider: "legacy" };
        return next();
    } catch (error) {
        console.error("JWT/SUPABASE AUTH ERROR:", error.message);
        return res.status(401).json({ message: "Token tidak valid atau sesi sudah berakhir" });
    }
}

export default verifyToken;
