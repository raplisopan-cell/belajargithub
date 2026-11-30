import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.jsx";
import Login from "./Login.jsx";
import { supabase } from "./lib/supabase";

function AppGate() {
  const [session, setSession] = useState(undefined);
  const [configError, setConfigError] = useState("");
  useEffect(() => {
    if (!supabase) {
      setConfigError("Konfigurasi Supabase belum tersedia. Salin .env.example menjadi .env lalu isi URL dan anon key proyek.");
      setSession(null);
      return;
    }
    let mounted = true;
    supabase.auth.getSession().then(({ data, error }) => {
      if (!mounted) return;
      if (error) console.error("Gagal membaca sesi:", error);
      setSession(data?.session ?? null);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (mounted) setSession(nextSession ?? null);
    });
    return () => { mounted = false; subscription.unsubscribe(); };
  }, []);
  if (session === undefined) return <main className="auth-loading"><p>Memeriksa sesi SISMA...</p></main>;
  if (configError) return <main className="auth-loading"><section><h1>Konfigurasi diperlukan</h1><p>{configError}</p></section></main>;
  return session ? <App /> : <Login />;
}

createRoot(document.getElementById("root")).render(<StrictMode><AppGate /></StrictMode>);
