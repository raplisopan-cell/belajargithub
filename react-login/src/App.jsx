
import { useEffect, useRef, useState } from "react";
import { supabase } from "./lib/supabase";
import { gsap } from "gsap";
import LocationPage from "./LocationPage";
import CategoryPage from "./CategoryPage";
import LoanPage from "./LoanPage";
import ReturnPage from "./ReturnPage";
import Dashboard from "./Dashboard";
import gcLogo from "./gc.jpg";
import "./App.css";


const menuItems = [
  { name: "Dashboard", icon: "▦" },
  { name: "Data Barang", icon: "▤" },
  { name: "Kategori", icon: "◫" },
  { name: "Lokasi", icon: "⌖" },
  { name: "Peminjaman", icon: "⇄" },
  { name: "Pengembalian", icon: "↩" },
  { name: "Laporan Kerusakan", icon: "▧" },
  { name: "Pengguna", icon: "♙" },
  { name: "Pengaturan", icon: "⚙" },
];

const emptyForm = {
  kode_barang: "",
  nama_barang: "",
  kategori: "",
  jumlah: 1,
  kondisi: "Baik",
  lokasi: "",
  keterangan: "",
};

const kondisiList = [
  "Baik",
  "Rusak Ringan",
  "Rusak Berat",
  "Dalam Perbaikan",
];

const kondisiColors = {
  "Baik": "#36c995",
  "Rusak Ringan": "#f6a84b",
  "Rusak Berat": "#f16b79",
  "Dalam Perbaikan": "#5795ff",
};

function ThemeToggle({ theme, onToggle }) {
  return (
    <button
      type="button"
      className={`theme-toggle ${theme === "light" || theme === "normal" ? "is-light" : "is-dark"}`}
      onClick={onToggle}
      title={theme === "light" ? "Beralih ke tema gelap" : "Beralih ke tema terang"}
      aria-label={theme === "light" ? "Beralih ke tema gelap" : "Beralih ke tema terang"}
    >
      <span className="theme-toggle-track">
        <svg className="theme-icon theme-sun" viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" />
        </svg>
        <svg className="theme-icon theme-moon" viewBox="0 0 24 24" fill="none">
          <path d="M20.2 15.4A8.5 8.5 0 0 1 8.6 3.8 8.6 8.6 0 1 0 20.2 15.4Z" />
          <path d="m16.5 3 .5 1.5 1.5.5-1.5.5-.5 1.5-.5-1.5-1.5-.5 1.5-.5.5-1.5Z" />
        </svg>
      </span>
    </button>
  );
}

function App() {
  const [activeMenu, setActiveMenu] = useState("Dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [theme, setTheme] = useState(() => {
    const savedTheme = localStorage.getItem("sisma-theme");
    if (savedTheme === "system") return "auto";
    if (["normal", "dark", "light", "auto"].includes(savedTheme)) return savedTheme;
    return "dark";
  });
  const [density, setDensity] = useState(
    () => localStorage.getItem("sisma-density") || "normal"
  );
  const [animations, setAnimations] = useState(
    () => localStorage.getItem("sisma-animations") !== "false"
  );
  const [notifications, setNotifications] = useState(
    () => localStorage.getItem("sisma-notifications") !== "false"
  );
  const [schoolName, setSchoolName] = useState(
    () => localStorage.getItem("sisma-school-name") || "SMK Guna Cipta"
  );
  const [schoolAddress, setSchoolAddress] = useState(
    () => localStorage.getItem("sisma-school-address") || ""
  );
  const [academicYear, setAcademicYear] = useState(
    () => localStorage.getItem("sisma-academic-year") || "2026/2027"
  );

  const [profile, setProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);

  const [barang, setBarang] = useState([]);
  const [loading, setLoading] = useState(true);
  const [connectionStatus, setConnectionStatus] = useState("Memeriksa...");
  const [lastUpdated, setLastUpdated] = useState(null);

  const [searchBarang, setSearchBarang] = useState("");
  const [filterKategori, setFilterKategori] = useState("Semua");
  const [filterKondisi, setFilterKondisi] = useState("Semua");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [fotoFile, setFotoFile] = useState(null);
  const [fotoPreview, setFotoPreview] = useState("");

  const [saving, setSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [pesan, setPesan] = useState("");
  const [messageType, setMessageType] = useState("success");

  const previewObjectUrl = useRef(null);
  const mainContentRef = useRef(null);
  const messageTimeout = useRef(null);

  const [clock, setClock] = useState(() => new Date());

  const resolvedTheme =
    theme === "auto"
      ? clock.getHours() >= 6 && clock.getHours() < 18
        ? "light"
        : "dark"
      : theme;

  const profileName = profile?.name || "Pengguna";
  const profileInitial = profileName.trim().charAt(0).toUpperCase() || "P";
  const roleLabels = {
    admin: "Administrator",
    administrator: "Administrator",
    kepala_sekolah: "Kepala Sekolah",
    karyawan: "Karyawan",
    petugas: "Petugas",
  };
  const profileRoleLabel = roleLabels[profile?.role] || "Petugas";

  function showMessage(message, type = "success") {
    setPesan(message);
    setMessageType(type);

    if (messageTimeout.current) {
      clearTimeout(messageTimeout.current);
    }

    messageTimeout.current = setTimeout(() => setPesan(""), 4500);
  }

  function toggleTheme() {
    setTheme(resolvedTheme === "dark" ? "light" : "dark");
  }

  useEffect(() => {
    document.documentElement.dataset.theme = resolvedTheme;

    localStorage.setItem("sisma-theme", theme);
    localStorage.setItem("sisma-density", density);
    localStorage.setItem("sisma-animations", String(animations));
    localStorage.setItem("sisma-notifications", String(notifications));
    localStorage.setItem("sisma-school-name", schoolName);
    localStorage.setItem("sisma-school-address", schoolAddress);
    localStorage.setItem("sisma-academic-year", academicYear);
  }, [
    theme,
    resolvedTheme,
    density,
    animations,
    notifications,
    schoolName,
    schoolAddress,
    academicYear,
  ]);

  useEffect(() => {
    if (theme !== "auto") return;

    const updateClock = () => setClock(new Date());
    updateClock();

    const intervalId = window.setInterval(updateClock, 60_000);
    window.addEventListener("focus", updateClock);
    document.addEventListener("visibilitychange", updateClock);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener("focus", updateClock);
      document.removeEventListener("visibilitychange", updateClock);
    };
  }, [theme]);

  useEffect(() => {
    if (!animations) return;

    const container = mainContentRef.current;
    if (!container) return;

    const elements = container.querySelectorAll(
      ".dashboard-content, .inventory-page, .settings-page, .coming-soon, .location-page"
    );

    if (!elements.length) return;

    const animation = gsap.fromTo(
      elements,
      { opacity: 0, y: 18, scale: 0.99 },
      {
        opacity: 1,
        y: 0,
        scale: 1,
        duration: 0.5,
        stagger: 0.07,
        ease: "power3.out",
        clearProps: "all",
      }
    );

    return () => animation.kill();
  }, [activeMenu, animations]);

  useEffect(() => {
    loadBarang();
    loadProfile();

    return () => {
      if (previewObjectUrl.current) {
        URL.revokeObjectURL(previewObjectUrl.current);
      }
      if (messageTimeout.current) {
        clearTimeout(messageTimeout.current);
      }
    };
  }, []);

  async function loadProfile() {
    setProfileLoading(true);

    try {
      const { data: { user }, error: userError } =
        await supabase.auth.getUser();
      if (userError) throw userError;

      if (!user) {
        setProfile(null);
        return;
      }

      const { data, error } = await supabase
        .from("profiles")
        .select("id, full_name, email, role")
        .eq("id", user.id)
        .maybeSingle();

      if (error) throw error;

      setProfile({
        id: user.id,
        name:
          data?.full_name ||
          user.user_metadata?.full_name ||
          user.email?.split("@")[0] ||
          "Pengguna",
        email: data?.email || user.email || "",
        role: data?.role || "petugas",
      });
    } catch (error) {
      console.error("Gagal memuat profil:", error);
      showMessage("Gagal memuat informasi profil: " + error.message, "error");
    } finally {
      setProfileLoading(false);
    }
  }

  async function handleLogout() {
    if (loggingOut) return;

    const confirmed = window.confirm("Yakin ingin keluar dari akun SISMA?");
    if (!confirmed) return;

    setLoggingOut(true);

    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
    } catch (error) {
      console.error("Gagal logout:", error);
      showMessage("Gagal keluar dari akun: " + error.message, "error");
      setLoggingOut(false);
    }
  }

  async function loadBarang(showLoading = true) {
    if (showLoading) setLoading(true);

    try {
      const { data, error } = await supabase
        .from("barang")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;

      setBarang(data || []);
      setConnectionStatus("Terhubung");
      setLastUpdated(new Date());
    } catch (error) {
      console.error("Gagal mengambil data barang:", error);
      setConnectionStatus("Periksa koneksi");
      showMessage("Gagal memuat data barang: " + error.message, "error");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  function refreshBarang() {
    setRefreshing(true);
    loadBarang(false);
  }

  function openTambahForm() {
    setEditingId(null);
    setForm({ ...emptyForm });
    setFotoFile(null);
    setFotoPreview("");
    setShowForm(true);
    setPesan("");
  }

  function openEditForm(item) {
    setEditingId(item.id);
    setForm({
      kode_barang: item.kode_barang || "",
      nama_barang: item.nama_barang || "",
      kategori: item.kategori || "",
      jumlah: item.jumlah || 1,
      kondisi: item.kondisi || "Baik",
      lokasi: item.lokasi || "",
      keterangan: item.keterangan || "",
    });
    setFotoFile(null);
    setFotoPreview(item.foto || "");
    setShowForm(true);
    setPesan("");
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setForm({ ...emptyForm });
    setFotoFile(null);
    setFotoPreview("");

    if (previewObjectUrl.current) {
      URL.revokeObjectURL(previewObjectUrl.current);
      previewObjectUrl.current = null;
    }
  }

  function handleFormChange(e) {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: name === "jumlah" ? value : value,
    }));
  }

  function handleFotoChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      showMessage("File harus berupa gambar.", "error");
      e.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      showMessage("Ukuran foto maksimal 5 MB.", "error");
      e.target.value = "";
      return;
    }

    if (previewObjectUrl.current) {
      URL.revokeObjectURL(previewObjectUrl.current);
    }

    const preview = URL.createObjectURL(file);
    previewObjectUrl.current = preview;
    setFotoFile(file);
    setFotoPreview(preview);
  }

  async function uploadFoto() {
    if (!fotoFile) {
      return fotoPreview && !fotoPreview.startsWith("blob:")
        ? fotoPreview
        : null;
    }

    const extension = fotoFile.name.split(".").pop().toLowerCase();
    const fileName = `${Date.now()}-${Math.random()
      .toString(36)
      .slice(2)}.${extension}`;

    const { error } = await supabase.storage
      .from("foto-barang")
      .upload(fileName, fotoFile, {
        cacheControl: "3600",
        upsert: false,
        contentType: fotoFile.type,
      });

    if (error) throw error;

    const { data } = supabase.storage
      .from("foto-barang")
      .getPublicUrl(fileName);

    return data.publicUrl;
  }

  async function handleSubmit(e) {
    e.preventDefault();

    if (saving) return;

    if (!form.nama_barang.trim()) {
      showMessage("Nama barang wajib diisi.", "error");
      return;
    }

    if (!form.kategori.trim()) {
      showMessage("Silakan isi kategori barang.", "error");
      return;
    }

    const jumlah = Number(form.jumlah);

    if (!Number.isInteger(jumlah) || jumlah < 1) {
      showMessage("Jumlah barang minimal 1 unit.", "error");
      return;
    }

    setSaving(true);

    try {
      const isEditing = Boolean(editingId);
      const foto = await uploadFoto();

      const payload = {
        kode_barang: form.kode_barang.trim(),
        nama_barang: form.nama_barang.trim(),
        kategori: form.kategori.trim(),
        jumlah,
        kondisi: form.kondisi,
        lokasi: form.lokasi.trim(),
        keterangan: form.keterangan.trim(),
        foto,
      };

     const result = isEditing
  ? await supabase.from("barang").update(payload).eq("id", editingId)
  : await supabase.from("barang").insert([payload]);

if (result.error) throw result.error;

closeForm();

showMessage(
  isEditing
    ? "Data barang berhasil diperbarui."
    : "Barang berhasil ditambahkan."
);

await loadBarang(false);
    } catch (error) {
      console.error(error);
      showMessage("Gagal menyimpan barang: " + error.message, "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    const confirmed = window.confirm("Yakin ingin menghapus barang ini?");
    if (!confirmed) return;

    try {
      const { error } = await supabase.from("barang").delete().eq("id", id);
      if (error) throw error;

      showMessage("Barang berhasil dihapus.");
      await loadBarang(false);
    } catch (error) {
      showMessage("Gagal menghapus barang: " + error.message, "error");
    }
  }

  function pindahMenu(menu) {
    setActiveMenu(menu);
    setSidebarOpen(false);
    setPesan("");
  }

  const kategoriList = [
    ...new Set(barang.map((item) => item.kategori).filter(Boolean)),
  ].sort((a, b) => a.localeCompare(b));

  const lokasiList = [
    ...new Set(barang.map((item) => item.lokasi).filter(Boolean)),
  ].sort((a, b) => a.localeCompare(b));

  const totalUnit = barang.reduce(
    (total, item) => total + Number(item.jumlah || 0),
    0
  );

  const filteredBarang = barang.filter((item) => {
    const search = searchBarang.toLowerCase().trim();

    const searchableText = [
      item.nama_barang,
      item.kode_barang,
      item.kategori,
      item.lokasi,
      item.keterangan,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    const cocokSearch = searchableText.includes(search);
    const cocokKategori =
      filterKategori === "Semua" || item.kategori === filterKategori;
    const cocokKondisi =
      filterKondisi === "Semua" || item.kondisi === filterKondisi;

    return cocokSearch && cocokKategori && cocokKondisi;
  });

  function exportCSV() {
    if (!filteredBarang.length) {
      showMessage("Tidak ada data untuk diekspor.", "error");
      return;
    }

    const columns = [
      ["Kode Barang", "kode_barang"],
      ["Nama Barang", "nama_barang"],
      ["Kategori", "kategori"],
      ["Jumlah", "jumlah"],
      ["Kondisi", "kondisi"],
      ["Lokasi", "lokasi"],
      ["Keterangan", "keterangan"],
      ["Tanggal Ditambahkan", "created_at"],
    ];

    const escapeCSV = (value) => {
      const text = String(value ?? "").replace(/"/g, '""');
      return `"${text}"`;
    };

    const rows = [
      columns.map(([label]) => escapeCSV(label)).join(","),
      ...filteredBarang.map((item) =>
        columns
          .map(([, key]) => escapeCSV(item[key]))
          .join(",")
      ),
    ];

    const csv = "\uFEFF" + rows.join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `SISMA-Data-Barang-${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;

    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);

    showMessage("Data inventaris berhasil diekspor.");
  }

  const categoryChart = kategoriList
    .map((kategori) => {
      const items = barang.filter((item) => item.kategori === kategori);

      return {
        name: kategori,
        total: items.reduce(
          (sum, item) => sum + Number(item.jumlah || 0),
          0
        ),
      };
    })
    .sort((a, b) => b.total - a.total);

  const maxCategoryValue = Math.max(
    ...categoryChart.map((item) => item.total),
    1
  );

  const conditionChart = kondisiList.map((kondisi) => {
    const items = barang.filter((item) => item.kondisi === kondisi);

    return {
      name: kondisi,
      count: items.length,
      units: items.reduce(
        (sum, item) => sum + Number(item.jumlah || 0),
        0
      ),
      color: kondisiColors[kondisi],
    };
  });

  const totalConditionItems = conditionChart.reduce(
    (sum, item) => sum + item.units,
    0
  );

  const donutSegments = conditionChart.map((item) => ({
    ...item,
    percentage:
      totalConditionItems > 0
        ? (item.units / totalConditionItems) * 100
        : 0,
  }));

  let donutOffset = 0;

  const donutBackground =
    totalConditionItems === 0
      ? "conic-gradient(var(--surface2) 0% 100%)"
      : `conic-gradient(${donutSegments
          .map((item) => {
            const start = donutOffset;
            donutOffset += item.percentage;
            return `${item.color} ${start}% ${donutOffset}%`;
          })
          .join(", ")})`;

  const barangRusak = barang.reduce((total, item) => {
    const kondisi = (item.kondisi || "").toLowerCase();

    return kondisi === "baik"
      ? total
      : total + Number(item.jumlah || 0);
  }, 0);

  const barangPerhatian = barang.filter(
    (item) => item.kondisi && item.kondisi !== "Baik"
  );

  const recentBarang = [...barang]
    .sort(
      (a, b) =>
        new Date(b.created_at || 0) - new Date(a.created_at || 0)
    )
    .slice(0, 5);

  const formatTanggal = (tanggal) => {
    if (!tanggal) return "-";

    return new Date(tanggal).toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const statusClass = (kondisi = "") =>
    kondisi.toLowerCase().replaceAll(" ", "-");

  function StatCard({ icon, label, value, description, color }) {
    return (
      <div className="stat-card">
        <div className="stat-top">
          <div className="stat-icon" style={{ color }}>{icon}</div>
          <span className="stat-label">{label}</span>
        </div>
        <div className="stat-value">{value}</div>
        <div className="stat-description">{description}</div>
      </div>
    );
  }

  function BarangTable({ data, compact = false }) {
    if (!data.length) {
      return (
        <div className="inventory-empty">
          <div className="inventory-empty-icon">▤</div>
          <h3>Belum ada data barang</h3>
          <p>Tambahkan barang untuk mulai mengelola inventaris sekolah.</p>
        </div>
      );
    }

    return (
      <div className="table-wrapper">
        <table className="inventory-table">
          <thead>
            <tr>
              <th>Barang</th>
              <th>Kode</th>
              <th>Kategori</th>
              <th>Jumlah</th>
              <th>Kondisi</th>
              {!compact && <th>Lokasi</th>}
              {!compact && <th>Tanggal</th>}
              {!compact && <th>Aksi</th>}
            </tr>
          </thead>
          <tbody>
            {data.map((item) => {
              const color = kondisiColors[item.kondisi] || "#8b7cf6";

              return (
                <tr key={item.id}>
                  <td>
                    <div className="item-name">
                      {item.foto ? (
                        <img
                          src={item.foto}
                          alt={item.nama_barang}
                          className="inventory-thumb"
                        />
                      ) : (
                        <div className="inventory-thumb inventory-thumb-empty">
                          ▤
                        </div>
                      )}
                      <span>{item.nama_barang}</span>
                    </div>
                  </td>
                  <td>{item.kode_barang || "-"}</td>
                  <td>{item.kategori || "-"}</td>
                  <td>{item.jumlah || 0} unit</td>
                  <td>
                    <span
                      className={`inventory-condition ${statusClass(item.kondisi)}`}
                      style={{
                        color,
                        borderColor: color,
                        backgroundColor: `${color}18`,
                      }}
                    >
                      {item.kondisi || "-"}
                    </span>
                  </td>
                  {!compact && <td>{item.lokasi || "-"}</td>}
                  {!compact && <td>{formatTanggal(item.created_at)}</td>}
                  {!compact && (
                    <td>
                      <div className="inventory-actions">
                        <button
                          type="button"
                          onClick={() => openEditForm(item)}
                          title="Edit barang"
                        >
                          ✎
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(item.id)}
                          title="Hapus barang"
                        >
                          ×
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  }

  function InventoryPage() {
    return (
      <div className="inventory-page">
        <div className="inventory-heading">
          <div>
            <span className="settings-eyebrow">MANAJEMEN ASET</span>
            <h1>Data Barang</h1>
            <p>Kelola seluruh data inventaris sekolah.</p>
          </div>
          <button
            type="button"
            className="inventory-add-button"
            onClick={openTambahForm}
          >
            + Tambah Barang
          </button>
        </div>

        <div className="inventory-stats">
          <div className="inventory-stat">
            <span>Total jenis barang</span>
            <strong>{barang.length}</strong>
          </div>
          <div className="inventory-stat">
            <span>Total unit</span>
            <strong>{totalUnit}</strong>
          </div>
          <div className="inventory-stat">
            <span>Kategori</span>
            <strong>{kategoriList.length}</strong>
          </div>
          <div className="inventory-stat">
            <span>Lokasi</span>
            <strong>{lokasiList.length}</strong>
          </div>
        </div>

        <div className="inventory-table-card">
          <div className="inventory-toolbar">
            <div>
              <h3>Daftar Inventaris</h3>
              <p>{filteredBarang.length} data ditemukan</p>
            </div>

            <div className="inventory-filters">
              <input
                type="search"
                placeholder="Cari nama, kode, kategori, lokasi..."
                value={searchBarang}
                onChange={(e) => setSearchBarang(e.target.value)}
              />

              <select
                value={filterKategori}
                onChange={(e) => setFilterKategori(e.target.value)}
              >
                <option value="Semua">Semua kategori</option>
                {kategoriList.map((kategori) => (
                  <option key={kategori} value={kategori}>
                    {kategori}
                  </option>
                ))}
              </select>

              <select
                value={filterKondisi}
                onChange={(e) => setFilterKondisi(e.target.value)}
              >
                <option value="Semua">Semua kondisi</option>
                {kondisiList.map((kondisi) => (
                  <option key={kondisi} value={kondisi}>
                    {kondisi}
                  </option>
                ))}
              </select>

              <button
                type="button"
                className="text-button"
                onClick={() => {
                  setSearchBarang("");
                  setFilterKategori("Semua");
                  setFilterKondisi("Semua");
                }}
              >
                Reset filter
              </button>

              <button
                type="button"
                className="text-button"
                onClick={exportCSV}
              >
                ↓ Ekspor CSV
              </button>

              <button
                type="button"
                className="text-button"
                onClick={refreshBarang}
                disabled={refreshing}
              >
                {refreshing ? "Memuat..." : "↻ Refresh"}
              </button>
            </div>
          </div>

          {loading ? (
            <div className="inventory-empty">Memuat data inventaris...</div>
          ) : (
            <BarangTable data={filteredBarang} />
          )}
        </div>
      </div>
    );
  }

  function SettingsPage() {
    function resetSettings() {
      const confirmed = window.confirm(
        "Kembalikan pengaturan ke kondisi awal?"
      );
      if (!confirmed) return;

      setTheme("normal");
      setDensity("normal");
      setAnimations(true);
      setNotifications(true);
      setSchoolName("SMK Guna Cipta");
      setSchoolAddress("");
      setAcademicYear("2026/2027");

      showMessage("Pengaturan berhasil dikembalikan.");
    }

    return (
      <div className="settings-page">
        <div className="settings-intro">
          <span className="settings-eyebrow">PREFERENSI APLIKASI</span>
          <h1>Pengaturan</h1>
          <p>
            Atur tampilan dan informasi sistem SISMA sesuai kebutuhan sekolah.
          </p>
        </div>

        <div className="settings-grid">
          <section className="settings-card">
            <div className="settings-card-heading">
              <div className="settings-card-icon">◐</div>
              <div>
                <h3>Tampilan</h3>
                <p>Sesuaikan tema dan kepadatan tampilan.</p>
              </div>
            </div>

            <div className="settings-field">
              <label>Tema aplikasi</label>
              <div className="settings-theme-preview theme-choice-grid">
                <button
                  type="button"
                  className={theme === "normal" ? "active" : ""}
                  onClick={() => setTheme("normal")}
                  aria-pressed={theme === "normal"}
                >
                  <span className="theme-choice-icon">◈</span>
                  <strong>Normal</strong>
                  <small>Warna identitas Guna Cipta</small>
                </button>
                <button
                  type="button"
                  className={theme === "dark" ? "active" : ""}
                  onClick={() => setTheme("dark")}
                  aria-pressed={theme === "dark"}
                >
                  <span className="theme-choice-icon">☾</span>
                  <strong>Gelap</strong>
                  <small>Tampilan SISMA dengan nuansa malam</small>
                </button>
                <button
                  type="button"
                  className={theme === "light" ? "active" : ""}
                  onClick={() => setTheme("light")}
                  aria-pressed={theme === "light"}
                >
                  <span className="theme-choice-icon">☀</span>
                  <strong>Terang</strong>
                  <small>Putih, abu-abu, motif awan</small>
                </button>
                <button
                  type="button"
                  className={theme === "auto" ? "active" : ""}
                  onClick={() => setTheme("auto")}
                  aria-pressed={theme === "auto"}
                >
                  <span className="theme-choice-icon">◐</span>
                  <strong>Menyesuaikan</strong>
                  <small>Siang terang, malam gelap</small>
                </button>
              </div>
              {theme === "auto" && (
                <p className="theme-auto-note">
                  Tema otomatis aktif. Sekarang menggunakan mode{" "}
                  <strong>{resolvedTheme === "light" ? "Terang" : "Gelap"}</strong>
                  {" "}berdasarkan jam perangkat.
                </p>
              )}
            </div>

            <div className="settings-field">
              <label>Kepadatan tampilan</label>
              <select
                value={density}
                onChange={(e) => setDensity(e.target.value)}
              >
                <option value="normal">Normal</option>
                <option value="compact">Ringkas</option>
              </select>
            </div>

            <div className="settings-switch">
              <div>
                <strong>Animasi halaman</strong>
                <small>Aktifkan transisi saat berpindah menu.</small>
              </div>
              <input
                type="checkbox"
                checked={animations}
                onChange={(e) => setAnimations(e.target.checked)}
              />
            </div>
          </section>

          <section className="settings-card">
            <div className="settings-card-heading">
              <div className="settings-card-icon">▣</div>
              <div>
                <h3>Informasi Sekolah</h3>
                <p>Identitas sekolah yang digunakan aplikasi.</p>
              </div>
            </div>

            <div className="settings-field">
              <label>Nama sekolah</label>
              <input
                type="text"
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                placeholder="Nama sekolah"
              />
            </div>

            <div className="settings-field">
              <label>Alamat sekolah</label>
              <textarea
                value={schoolAddress}
                onChange={(e) => setSchoolAddress(e.target.value)}
                placeholder="Alamat sekolah"
                rows="3"
              />
            </div>

            <div className="settings-field">
              <label>Tahun ajaran</label>
              <input
                type="text"
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                placeholder="2026/2027"
              />
            </div>
          </section>

          <section className="settings-card">
            <div className="settings-card-heading">
              <div className="settings-card-icon">♧</div>
              <div>
                <h3>Notifikasi</h3>
                <p>Pengaturan pemberitahuan aplikasi.</p>
              </div>
            </div>

            <div className="settings-switch">
              <div>
                <strong>Notifikasi aplikasi</strong>
                <small>Izinkan pemberitahuan dalam aplikasi.</small>
              </div>
              <input
                type="checkbox"
                checked={notifications}
                onChange={(e) => setNotifications(e.target.checked)}
              />
            </div>
          </section>

          <section className="settings-card">
            <div className="settings-card-heading">
              <div className="settings-card-icon">ⓘ</div>
              <div>
                <h3>Tentang SISMA</h3>
                <p>Informasi versi aplikasi.</p>
              </div>
            </div>

            <div className="settings-version">
              <div>
                <span>Nama aplikasi</span>
                <strong>SISMA</strong>
              </div>
              <div>
                <span>Versi</span>
                <strong>1.2.0</strong>
              </div>
              <div>
                <span>Status database</span>
                <strong>{connectionStatus}</strong>
              </div>
              <div>
                <span>Terakhir diperbarui</span>
                <strong>
                  {lastUpdated
                    ? lastUpdated.toLocaleString("id-ID")
                    : "-"}
                </strong>
              </div>
            </div>
          </section>
        </div>

        <div className="settings-account-row">
          <button
            type="button"
            className="settings-reset"
            onClick={resetSettings}
          >
            Kembalikan pengaturan
          </button>
        </div>
      </div>
    );
  }

  function ComingSoonPage({ title }) {
    const descriptions = {
      Peminjaman:
        "Modul peminjaman akan digunakan untuk mencatat barang yang dipinjam.",
      Pengembalian:
        "Modul pengembalian akan digunakan untuk mencatat barang yang dikembalikan.",
      "Laporan Kerusakan":
        "Modul ini akan digunakan untuk mencatat dan memantau laporan kerusakan.",
      Pengguna:
        "Modul ini akan digunakan untuk mengelola akun dan hak akses pengguna.",
    };

    return (
      <div className="coming-soon">
        <div className="coming-icon">◈</div>
        <span className="settings-eyebrow">MODUL SISMA</span>
        <h1>{title}</h1>
        <p>{descriptions[title]}</p>
        <span className="chart-badge">Dalam pengembangan</span>
      </div>
    );
  }

 function renderPage() {
  switch (activeMenu) {
    case "Dashboard":
      return (
        <Dashboard
          profileName={profileName}
          profileRoleLabel={profileRoleLabel}
          schoolName={schoolName}
          academicYear={academicYear}
          barang={barang}
          loading={loading}
          totalUnit={totalUnit}
          kategoriList={kategoriList}
          lokasiList={lokasiList}
          barangRusak={barangRusak}
          barangPerhatian={barangPerhatian}
          recentBarang={recentBarang}
          formatTanggal={formatTanggal}
          pindahMenu={pindahMenu}
          setFilterKondisi={setFilterKondisi}
          refreshBarang={refreshBarang}
          refreshing={refreshing}
          connectionStatus={connectionStatus}
          lastUpdated={lastUpdated}
          categoryChart={categoryChart}
          maxCategoryValue={maxCategoryValue}
          donutSegments={donutSegments}
          donutBackground={donutBackground}
          BarangTable={BarangTable}
        />
      );

    case "Data Barang":
      return InventoryPage();

    case "Kategori":
      return <CategoryPage />;

    case "Lokasi":
      return <LocationPage />;

    case "Peminjaman":
      return <LoanPage onChanged={() => loadBarang(false)} />;

    case "Pengembalian":
      return <ReturnPage onChanged={() => loadBarang(false)} />;

    case "Pengaturan":
      return SettingsPage();

    case "Laporan Kerusakan":
    case "Pengguna":
      return ComingSoonPage({ title: activeMenu });

    default:
      return <Dashboard profileName={profileName} profileRoleLabel={profileRoleLabel} schoolName={schoolName} academicYear={academicYear} barang={barang} loading={loading} totalUnit={totalUnit} kategoriList={kategoriList} lokasiList={lokasiList} barangRusak={barangRusak} barangPerhatian={barangPerhatian} recentBarang={recentBarang} formatTanggal={formatTanggal} pindahMenu={pindahMenu} setFilterKondisi={setFilterKondisi} refreshBarang={refreshBarang} refreshing={refreshing} connectionStatus={connectionStatus} lastUpdated={lastUpdated} categoryChart={categoryChart} maxCategoryValue={maxCategoryValue} donutSegments={donutSegments} donutBackground={donutBackground} BarangTable={BarangTable} />;
  }
}


  return (
    <div
      className={`app-container ${
        density === "compact" ? "compact-layout" : ""
      } ${!animations ? "no-animations" : ""}`}
    >
      {sidebarOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
        <div
          className="brand"
          style={{
            display: "flex",
            alignItems: "center",
            gap: "12px",
            padding: "2px 8px 27px",
            width: "100%",
            minHeight: "70px",
            height: "auto",
            boxSizing: "border-box",
            flexShrink: 0,
          }}
        >
          <div
            className="brand-logo"
            style={{
              position: "relative",
              display: "block",
              width: "43px",
              height: "43px",
              minWidth: "43px",
              minHeight: "43px",
              maxWidth: "43px",
              maxHeight: "43px",
              flex: "0 0 43px",
              overflow: "hidden",
              padding: 0,
              margin: 0,
              borderRadius: "10px",
              background: "#ffffff",
              boxSizing: "border-box",
            }}
          >
            <img
              src={gcLogo}
              alt="Logo Sekolah Guna Cipta"
              style={{
                position: "absolute",
                inset: 0,
                display: "block",
                width: "100%",
                height: "100%",
                minWidth: 0,
                minHeight: 0,
                maxWidth: "100%",
                maxHeight: "100%",
                objectFit: "contain",
                padding: "3px",
                margin: 0,
                boxSizing: "border-box",
              }}
            />
          </div>
          <div>
            <strong>SISMA</strong>
            <span>School Inventory System</span>
          </div>
        </div>

        <div className="school-card">
          <div className="school-icon">▣</div>
          <div>
            <strong>{schoolName}</strong>
            <span>Manajemen Inventaris</span>
          </div>
        </div>

        <div className="sidebar-label">MENU UTAMA</div>

        <nav className="navigation">
          {menuItems.map((item) => (
            <button
              type="button"
              key={item.name}
              className={`nav-item ${
                activeMenu === item.name ? "active" : ""
              }`}
              onClick={() => pindahMenu(item.name)}
            >
              <span className="nav-icon">{item.icon}</span>
              <span>{item.name}</span>
              {activeMenu === item.name && (
                <span className="active-indicator" />
              )}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="profile">
            <div className="profile-avatar">{profileInitial}</div>
            <div className="profile-info">
              <strong>{profileLoading ? "Memuat profil..." : profileName}</strong>
              <span>{profileLoading ? "Mohon tunggu" : profileRoleLabel}</span>
            </div>
            <span className="profile-arrow">●</span>
          </div>

          <button
            type="button"
            className="logout-button"
            onClick={handleLogout}
            disabled={loggingOut}
          >
            {loggingOut ? "Keluar..." : "↪ Keluar dari akun"}
          </button>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="header-left">
            <button
              type="button"
              className="mobile-menu"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              aria-label="Buka menu"
            >
              ☰
            </button>
            <div>
              <span className="header-breadcrumb">SISMA /</span>
              <strong>{activeMenu}</strong>
            </div>
          </div>

          <div className="header-right">
            <button
              type="button"
              className="notification-button"
              onClick={() => pindahMenu("Data Barang")}
              title="Lihat barang yang perlu perhatian"
            >
              ♧
              {notifications && barangPerhatian.length > 0 && (
                <span className="notification-dot" />
              )}
            </button>

            <ThemeToggle theme={resolvedTheme} onToggle={toggleTheme} />
            <div className="profile-avatar top-avatar" title={profileName}>
              {profileInitial}
            </div>
          </div>
        </header>

        <div className="main-content-inner" ref={mainContentRef}>
          {pesan && (
            <div
              className={`inventory-message ${
                messageType === "error" ? "message-error" : ""
              }`}
              role="status"
            >
              <span>{pesan}</span>
              <button
                type="button"
                className="inventory-close"
                onClick={() => setPesan("")}
                aria-label="Tutup pesan"
              >
                ×
              </button>
            </div>
          )}

          {renderPage()}

          <footer className="footer">
            <span>© {new Date().getFullYear()} {schoolName}</span>
            <span>
              SISMA · Sistem Informasi Manajemen Inventaris Sekolah
            </span>
          </footer>
        </div>
      </main>

      {showForm && (
        <div className="inventory-form-overlay">
          <div className="inventory-form-card">
            <div className="inventory-form-heading">
              <div>
                <span className="settings-eyebrow">MANAJEMEN INVENTARIS</span>
                <h2>{editingId ? "Edit Barang" : "Tambah Barang"}</h2>
                <p>Lengkapi informasi barang di bawah ini.</p>
              </div>

              <button
                type="button"
                className="inventory-close"
                onClick={closeForm}
                aria-label="Tutup formulir"
                disabled={saving}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="inventory-form-grid">
                <div className="settings-field">
                  <label>Kode barang</label>
                  <input
                    type="text"
                    name="kode_barang"
                    value={form.kode_barang}
                    onChange={handleFormChange}
                    placeholder="Contoh: INV-001"
                  />
                </div>

                <div className="settings-field">
                  <label>Nama barang *</label>
                  <input
                    type="text"
                    name="nama_barang"
                    value={form.nama_barang}
                    onChange={handleFormChange}
                    placeholder="Masukkan nama barang"
                    required
                  />
                </div>

                <div className="settings-field">
                  <label>Kategori *</label>
                  <input
                    type="text"
                    name="kategori"
                    value={form.kategori}
                    onChange={handleFormChange}
                    placeholder="Contoh: Elektronik"
                    list="kategori-options"
                    required
                  />
                  <datalist id="kategori-options">
                    {kategoriList.map((kategori) => (
                      <option key={kategori} value={kategori} />
                    ))}
                  </datalist>
                </div>

                <div className="settings-field">
                  <label>Jumlah unit *</label>
                  <input
                    type="number"
                    name="jumlah"
                    min="1"
                    step="1"
                    value={form.jumlah}
                    onChange={handleFormChange}
                    required
                  />
                </div>

                <div className="settings-field">
                  <label>Kondisi barang</label>
                  <select
                    name="kondisi"
                    value={form.kondisi}
                    onChange={handleFormChange}
                  >
                    {kondisiList.map((kondisi) => (
                      <option key={kondisi} value={kondisi}>
                        {kondisi}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="settings-field">
                  <label>Lokasi penyimpanan</label>
                  <input
                    type="text"
                    name="lokasi"
                    value={form.lokasi}
                    onChange={handleFormChange}
                    placeholder="Contoh: Ruang Lab RPL"
                    list="lokasi-options"
                  />
                  <datalist id="lokasi-options">
                    {lokasiList.map((lokasi) => (
                      <option key={lokasi} value={lokasi} />
                    ))}
                  </datalist>
                </div>

                <div className="settings-field inventory-full">
                  <label>Keterangan</label>
                  <textarea
                    name="keterangan"
                    value={form.keterangan}
                    onChange={handleFormChange}
                    rows="3"
                    placeholder="Keterangan tambahan barang..."
                  />
                </div>

                <div className="settings-field inventory-photo-field inventory-full">
                  <label>Foto barang</label>
                  <label className="inventory-photo-empty">
                    {fotoPreview ? (
                      <img
                        src={fotoPreview}
                        alt="Preview barang"
                        className="inventory-photo-preview"
                      />
                    ) : (
                      <span>
                        <strong>＋</strong>
                        <span>Klik untuk memilih foto</span>
                        <small>Format gambar, maksimal 5 MB</small>
                      </span>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFotoChange}
                      hidden
                    />
                  </label>
                </div>
              </div>

              <div className="inventory-form-actions">
                <button
                  type="button"
                  className="settings-reset"
                  onClick={closeForm}
                  disabled={saving}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="settings-save"
                  disabled={saving}
                >
                  {saving
                    ? "Menyimpan..."
                    : editingId
                    ? "Simpan Perubahan"
                    : "Tambah Barang"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
