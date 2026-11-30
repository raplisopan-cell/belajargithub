
import { useEffect, useState } from "react";
import { supabase } from "./lib/supabase";
import "./LocationPage.css";

const SCHOOL_RADIUS = 500;

function LocationPage() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [locationData, setLocationData] = useState(null);
  const [adminLocations, setAdminLocations] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const isAdmin = profile?.role === "admin";

  useEffect(() => {
    initialize();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        setUser(null);
        setProfile(null);
        setLocationData(null);
        setAdminLocations([]);
        setMessage("Sesi login sudah berakhir. Silakan login kembali.");
      }

      if (event === "SIGNED_IN") {
        initialize();
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  async function initialize() {
    setLoading(true);
    setMessage("");

    try {
      // Ambil sesi login Supabase
      const { data: sessionData, error: sessionError } =
        await supabase.auth.getSession();

      if (sessionError) throw sessionError;

      const currentUser = sessionData?.session?.user;

      if (!currentUser) {
        setUser(null);
        setProfile(null);
        setMessage(
          "Sesi login Supabase tidak ditemukan. Silakan login kembali."
        );
        return;
      }

      setUser(currentUser);

      // Ambil profil pengguna
      const { data: profileData, error: profileError } =
        await supabase
          .from("profiles")
          .select("id, full_name, email, role")
          .eq("id", currentUser.id)
          .maybeSingle();

      if (profileError) throw profileError;

      if (!profileData) {
        setProfile(null);
        setMessage(
          "Profil akun belum ditemukan. Periksa data pada tabel profiles."
        );
        return;
      }

      setProfile(profileData);

      if (profileData.role === "admin") {
        await loadAdminLocations();
      } else {
        await loadMyLocation(currentUser.id);
      }
    } catch (error) {
      console.error("Lokasi:", error);
      setMessage("Gagal memuat halaman: " + error.message);
    } finally {
      setLoading(false);
    }
  }

  async function loadMyLocation(userId) {
    const { data, error } = await supabase
      .from("locations")
      .select("*")
      .eq("user_id", userId)
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) throw error;

    setLocationData(data);
  }

  async function loadAdminLocations() {
    const { data, error } = await supabase
      .from("locations")
      .select("id, user_id, name, consent, inside_school, updated_at")
      .order("updated_at", { ascending: false });

    if (error) throw error;

    const rows = data || [];

    const userIds = [
      ...new Set(rows.map((item) => item.user_id).filter(Boolean)),
    ];

    let profiles = [];

    if (userIds.length > 0) {
      const { data: profileRows, error: profileError } =
        await supabase
          .from("profiles")
          .select("id, full_name, email")
          .in("id", userIds);

      if (profileError) {
        console.warn("Nama pengguna tidak dapat dimuat:", profileError);
      } else {
        profiles = profileRows || [];
      }
    }

    const profileMap = Object.fromEntries(
      profiles.map((item) => [item.id, item])
    );

    const latestByUser = new Map();

    rows.forEach((item) => {
      if (!item.user_id || latestByUser.has(item.user_id)) return;

      latestByUser.set(item.user_id, {
        ...item,
        displayName:
          profileMap[item.user_id]?.full_name ||
          profileMap[item.user_id]?.email ||
          item.name ||
          "Pengguna",
      });
    });

    setAdminLocations([...latestByUser.values()]);
  }

  function getCurrentPosition() {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error("Browser tidak mendukung fitur lokasi."));
        return;
      }

      navigator.geolocation.getCurrentPosition(
        resolve,
        (error) => {
          if (error.code === 1) {
            reject(new Error("Izin lokasi ditolak. Periksa izin browser."));
          } else if (error.code === 2) {
            reject(new Error("Lokasi perangkat tidak tersedia."));
          } else {
            reject(new Error("Waktu permintaan lokasi habis."));
          }
        },
        {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 0,
        }
      );
    });
  }

  async function enableSharing() {
    if (!user || saving) return;

    setSaving(true);
    setMessage("");

    try {
      const position = await getCurrentPosition();

      const { data, error } = await supabase.rpc(
        "set_my_location_status",
        {
          p_latitude: position.coords.latitude,
          p_longitude: position.coords.longitude,
        }
      );

      if (error) throw error;

      await loadMyLocation(user.id);

      setMessage(
        data
          ? "Persetujuan berhasil. Perangkat terdeteksi dalam radius sekolah."
          : "Persetujuan berhasil, tetapi perangkat berada di luar radius sekolah."
      );
    } catch (error) {
      console.error(error);
      setMessage(error.message || "Gagal memperbarui status lokasi.");
    } finally {
      setSaving(false);
    }
  }

  async function disableSharing() {
    if (!user || saving) return;

    setSaving(true);
    setMessage("");

    try {
      const { error } = await supabase.rpc(
        "disable_my_location_sharing"
      );

      if (error) throw error;

      await loadMyLocation(user.id);

      setMessage("Persetujuan lokasi telah dinonaktifkan.");
    } catch (error) {
      console.error(error);
      setMessage("Gagal menonaktifkan lokasi: " + error.message);
    } finally {
      setSaving(false);
    }
  }

  const isSharing = locationData?.consent === true;
  const insideSchool = locationData?.inside_school === true;

  if (loading) {
    return (
      <div className="location-page">
        <div className="location-loading">
          Memuat informasi lokasi...
        </div>
      </div>
    );
  }

  if (!user || !profile) {
    return (
      <section className="location-page">
        <h2>Lokasi SISMA</h2>

        <div className="location-message">
          {message || "Sesi login tidak ditemukan. Silakan login kembali."}
        </div>

        <button
          className="consent-button"
          onClick={initialize}
          disabled={loading}
        >
          Coba Lagi
        </button>
      </section>
    );
  }

  return (
    <section className="location-page">
      <div className="location-heading">
        <div>
          <span className="location-eyebrow">
            MANAJEMEN LOKASI
          </span>

          <h1>Lokasi Pengguna</h1>

          <p>
            Pengaturan persetujuan dan informasi area sekolah.
          </p>
        </div>

        <div className="location-status">
          <span
            className={`status-dot ${
              isAdmin || isSharing ? "active" : ""
            }`}
          />

          {isAdmin
            ? "Administrator"
            : isSharing
            ? "Berbagi aktif"
            : "Tidak aktif"}
        </div>
      </div>

      {isAdmin ? (
        <>
          <div className="location-card">
            <div className="location-card-icon">⌖</div>

            <h2>Pemantauan Persetujuan Lokasi</h2>

            <p>
              Halaman ini menampilkan pengguna yang memberikan
              persetujuan berbagi status area sekolah.
              Sistem tidak menampilkan koordinat GPS mentah.
            </p>
          </div>

          <div className="location-info-grid">
            <div className="location-info-card">
              <span className="info-label">TOTAL PENGGUNA</span>
              <strong>{adminLocations.length}</strong>
              <p>Pengguna dengan data lokasi.</p>
            </div>

            <div className="location-info-card">
              <span className="info-label">PERSETUJUAN AKTIF</span>
              <strong>
                {adminLocations.filter((item) => item.consent).length}
              </strong>
              <p>Pengguna yang mengizinkan berbagi status.</p>
            </div>
          </div>

          <div className="location-card location-admin-card">
            <h2>Daftar Status Pengguna</h2>

            {adminLocations.length === 0 ? (
              <p>Belum ada pengguna yang memiliki data lokasi.</p>
            ) : (
              <div className="location-admin-list">
                {adminLocations.map((item) => (
                  <div className="location-admin-row" key={item.id}>
                    <div>
                      <strong>{item.displayName}</strong>
                      <small>
                        {item.consent
                          ? "Persetujuan diberikan"
                          : "Belum memberikan persetujuan"}
                      </small>
                    </div>

                    <span
                      className={`location-result ${
                        item.consent
                          ? item.inside_school
                            ? "inside"
                            : "outside"
                          : "inactive"
                      }`}
                    >
                      {!item.consent
                        ? "Tidak aktif"
                        : item.inside_school
                        ? "Dalam area"
                        : "Di luar area"}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <button
              className="consent-button"
              onClick={loadAdminLocations}
            >
              ↻ Perbarui Data
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="location-card">
            <div className="location-card-icon">⌖</div>

            <h2>Persetujuan Berbagi Lokasi</h2>

            <p>
              Izinkan SISMA memeriksa apakah perangkat berada
              dalam radius 500 meter dari titik sekolah.
              Browser akan meminta izin lokasi ketika kamu memilih Ya.
            </p>

            <div className="location-consent">
              <button
                className={`consent-button yes ${
                  isSharing ? "selected" : ""
                }`}
                onClick={enableSharing}
                disabled={saving}
              >
                {saving ? "Memproses..." : "Ya, Izinkan"}
              </button>

              <button
                className={`consent-button no ${
                  !isSharing ? "selected" : ""
                }`}
                onClick={disableSharing}
                disabled={saving}
              >
                Tidak, Jangan Bagikan
              </button>
            </div>

            {message && (
              <div className="location-message">
                {message}
              </div>
            )}
          </div>

          <div className="location-info-grid">
            <div className="location-info-card">
              <span className="info-label">PERSETUJUAN</span>
              <strong>{isSharing ? "Aktif" : "Tidak aktif"}</strong>
              <p>
                {isSharing
                  ? "Kamu mengizinkan pemeriksaan area."
                  : "Kamu belum membagikan status lokasi."}
              </p>
            </div>

            <div className="location-info-card">
              <span className="info-label">STATUS AREA</span>
              <strong>
                {!isSharing
                  ? "Belum diperiksa"
                  : insideSchool
                  ? "Dalam area"
                  : "Di luar area"}
              </strong>
              <p>
                Radius pemeriksaan adalah {SCHOOL_RADIUS} meter.
              </p>
            </div>
          </div>

          <div className="location-privacy">
            <h3>Privasi dan Keamanan</h3>

            <ul>
              <li>Persetujuan diberikan secara sukarela.</li>
              <li>Lokasi tidak diperiksa secara diam-diam atau terus-menerus.</li>
              <li>Koordinat GPS mentah tidak disimpan ke tabel.</li>
              <li>Kamu dapat menonaktifkan persetujuan kapan saja.</li>
              <li>Admin hanya melihat status persetujuan dan status area.</li>
            </ul>
          </div>
        </>
      )}
    </section>
  );
}

export default LocationPage;