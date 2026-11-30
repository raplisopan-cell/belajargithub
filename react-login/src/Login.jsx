
import { useState } from "react";
import { supabase } from "./lib/supabase";
import "./login.css";

function Logo() {
  return (
    <div className="login-logo">
      <svg viewBox="0 0 48 48" fill="none">
        <path
          d="M24 3L43 14V34L24 45L5 34V14L24 3Z"
          stroke="currentColor"
          strokeWidth="3.5"
        />
        <path
          d="M32 16H17L12 21L28 28H16L12 32L17 36H32L37 31L21 24H33L37 20L32 16Z"
          fill="currentColor"
        />
      </svg>
    </div>
  );
}

function MailIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none">
      <rect
        x="3"
        y="5"
        width="18"
        height="14"
        rx="3"
        stroke="currentColor"
        strokeWidth="1.7"
      />
      <path
        d="M4 7L12 13L20 7"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none">
      <rect
        x="4"
        y="10"
        width="16"
        height="11"
        rx="3"
        stroke="currentColor"
        strokeWidth="1.7"
      />
      <path
        d="M8 10V7a4 4 0 0 1 8 0v3"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

function EyeIcon({ visible }) {
  return visible ? (
    <svg viewBox="0 0 24 24" fill="none">
      <path
        d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"
        stroke="currentColor"
        strokeWidth="1.7"
      />
      <circle
        cx="12"
        cy="12"
        r="3"
        stroke="currentColor"
        strokeWidth="1.7"
      />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" fill="none">
      <path
        d="M3 3L21 21M10.6 5.7A9.7 9.7 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a14 14 0 0 1-3.2 3.7M6.2 6.8C3.8 8.5 2.5 12 2.5 12S6 18.5 12 18.5c1.2 0 2.3-.2 3.3-.6"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

function LoginIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none">
      <path
        d="M10 17L15 12L10 7M15 12H3"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M13 4H19C20.1 4 21 4.9 21 6V18C21 19.1 20.1 20 19 20H13"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function ShieldIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none">
      <path
        d="M12 3L20 6V11C20 16 16.5 19.5 12 21C7.5 19.5 4 16 4 11V6L12 3Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M9 12L11 14L15 10"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  async function handleLogin(e) {
    e.preventDefault();

    if (!supabase) {
      setErrorMessage("Konfigurasi Supabase belum tersedia. Periksa VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY.");
      return;
    }

    setErrorMessage("");
    setLoading(true);

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        throw error;
      }
    } catch (error) {
      setErrorMessage("Email atau password tidak sesuai.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="login-page">
      <div className="login-glow login-glow-one"></div>
      <div className="login-glow login-glow-two"></div>
      <div className="login-grid"></div>

      <section className="login-container">

        {/* BRAND PANEL */}
        <div className="login-brand-panel">
          <div className="brand-decoration brand-decoration-one"></div>
          <div className="brand-decoration brand-decoration-two"></div>

          <div className="brand-main">
            <Logo />

            <h1>SISMA</h1>

            <p className="brand-description">
              Sistem Informasi Manajemen
              <br />
              Aset Guna Cipta
            </p>

            <div className="brand-line"></div>

            <p className="brand-slogan">
              Kelola Inventaris Sekolah
              <br />
              dengan Lebih Mudah & Terpercaya
            </p>
          </div>

          <div className="brand-bottom">
            <span className="status-dot"></span>
            SISTEM MANAJEMEN INVENTARIS
          </div>
        </div>

        {/* FORM PANEL */}
        <div className="login-form-panel">
          <div className="login-welcome">
            <div className="welcome-accent"></div>

            <h2>Selamat Datang!</h2>

            <p>
              Silakan masuk ke akun Anda
              <br />
              untuk melanjutkan.
            </p>
          </div>

          <form className="login-form" onSubmit={handleLogin}>

            {/* EMAIL */}
            <div className="login-field">
              <label htmlFor="login-email">Email</label>

              <div className="login-input-wrapper">
                <span className="login-input-icon">
                  <MailIcon />
                </span>

                <input
                  id="login-email"
                  type="email"
                  placeholder="nama@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  required
                />
              </div>
            </div>

            {/* PASSWORD */}
            <div className="login-field">
              <label htmlFor="login-password">Password</label>

              <div className="login-input-wrapper">
                <span className="login-input-icon">
                  <LockIcon />
                </span>

                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Masukkan password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                />

                <button
                  type="button"
                  className="login-eye-button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={
                    showPassword
                      ? "Sembunyikan password"
                      : "Tampilkan password"
                  }
                >
                  <EyeIcon visible={showPassword} />
                </button>
              </div>
            </div>

            {/* ERROR */}
            {errorMessage && (
              <div className="login-error">
                {errorMessage}
              </div>
            )}

            {/* SUBMIT */}
            <button
              type="submit"
              className="login-submit"
              disabled={loading}
            >
              {loading ? (
                <>
                  <span className="login-spinner"></span>
                  Memproses...
                </>
              ) : (
                <>
                  <LoginIcon />
                  Masuk ke Sistem
                </>
              )}
            </button>
          </form>

          {/* FOOTER */}
          <div className="login-bottom">
            <div className="login-divider">
              <span></span>
              <p>AKSES TERLINDUNGI</p>
              <span></span>
            </div>

            <div className="login-security">
              <ShieldIcon />
              <span>Aman · Cepat · Terpercaya</span>
            </div>

            <p className="login-copyright">
              © 2026 SISMA · Sistem Informasi Manajemen Aset
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}