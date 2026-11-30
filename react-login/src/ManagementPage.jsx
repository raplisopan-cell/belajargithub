
import { useEffect, useMemo, useState } from "react";
import { supabase } from "./lib/supabase";

const MODULES = {
  Kategori: {
    table: "kategori",
    title: "Manajemen Kategori",
    subtitle: "Kelola pengelompokan inventaris sekolah.",
    fields: [
      { name: "nama_kategori", label: "Nama Kategori", required: true },
      { name: "deskripsi", label: "Deskripsi", type: "textarea" },
    ],
    columns: [
      ["nama_kategori", "Nama Kategori"],
      ["deskripsi", "Deskripsi"],
      ["created_at", "Dibuat"],
    ],
    defaults: { nama_kategori: "", deskripsi: "" },
  },

  Peminjaman: {
    table: "peminjaman",
    title: "Data Peminjaman",
    subtitle: "Catat dan kelola peminjaman barang sekolah.",
    fields: [
      { name: "nama_peminjam", label: "Nama Peminjam", required: true },
      { name: "kelas_bagian", label: "Kelas / Bagian" },
      { name: "nama_barang", label: "Nama Barang", required: true },
      { name: "jumlah", label: "Jumlah", type: "number", required: true },
      { name: "tanggal_pinjam", label: "Tanggal Pinjam", type: "date", required: true },
      { name: "tanggal_kembali", label: "Rencana Kembali", type: "date" },
      { name: "keperluan", label: "Keperluan", type: "textarea" },
      {
        name: "status",
        label: "Status",
        type: "select",
        options: ["Menunggu", "Disetujui", "Ditolak", "Selesai"],
      },
    ],
    columns: [
      ["nama_peminjam", "Peminjam"],
      ["nama_barang", "Barang"],
      ["jumlah", "Jumlah"],
      ["tanggal_pinjam", "Tanggal Pinjam"],
      ["tanggal_kembali", "Rencana Kembali"],
      ["status", "Status"],
    ],
    defaults: {
      nama_peminjam: "",
      kelas_bagian: "",
      nama_barang: "",
      jumlah: 1,
      tanggal_pinjam: new Date().toISOString().slice(0, 10),
      tanggal_kembali: "",
      keperluan: "",
      status: "Menunggu",
    },
  },

  Pengembalian: {
    table: "pengembalian",
    title: "Data Pengembalian",
    subtitle: "Catat barang yang telah dikembalikan.",
    fields: [
      { name: "nama_peminjam", label: "Nama Peminjam", required: true },
      { name: "nama_barang", label: "Nama Barang", required: true },
      { name: "jumlah", label: "Jumlah", type: "number", required: true },
      { name: "tanggal_pengembalian", label: "Tanggal Pengembalian", type: "date", required: true },
      {
        name: "kondisi_barang",
        label: "Kondisi Barang",
        type: "select",
        options: ["Baik", "Rusak Ringan", "Rusak Berat"],
      },
      { name: "catatan", label: "Catatan", type: "textarea" },
    ],
    columns: [
      ["nama_peminjam", "Peminjam"],
      ["nama_barang", "Barang"],
      ["jumlah", "Jumlah"],
      ["tanggal_pengembalian", "Tanggal Kembali"],
      ["kondisi_barang", "Kondisi"],
      ["catatan", "Catatan"],
    ],
    defaults: {
      nama_peminjam: "",
      nama_barang: "",
      jumlah: 1,
      tanggal_pengembalian: new Date().toISOString().slice(0, 10),
      kondisi_barang: "Baik",
      catatan: "",
    },
  },

  "Laporan Kerusakan": {
    table: "laporan_kerusakan",
    title: "Laporan Kerusakan",
    subtitle: "Pantau kondisi dan tindak lanjut kerusakan inventaris.",
    fields: [
      { name: "nama_barang", label: "Nama Barang", required: true },
      { name: "pelapor", label: "Nama Pelapor", required: true },
      { name: "jenis_kerusakan", label: "Jenis Kerusakan", required: true },
      { name: "deskripsi", label: "Deskripsi Kerusakan", type: "textarea" },
      { name: "tanggal_laporan", label: "Tanggal Laporan", type: "date", required: true },
      {
        name: "status",
        label: "Status Penanganan",
        type: "select",
        options: ["Menunggu", "Diproses", "Selesai"],
      },
    ],
    columns: [
      ["nama_barang", "Barang"],
      ["pelapor", "Pelapor"],
      ["jenis_kerusakan", "Kerusakan"],
      ["tanggal_laporan", "Tanggal"],
      ["status", "Status"],
    ],
    defaults: {
      nama_barang: "",
      pelapor: "",
      jenis_kerusakan: "",
      deskripsi: "",
      tanggal_laporan: new Date().toISOString().slice(0, 10),
      status: "Menunggu",
    },
  },
};

const formatDate = (value) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

export default function ManagementPage({ activeMenu = "Kategori" }) {
  const config = MODULES[activeMenu];

  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadData = async () => {
    if (!config) return;

    setLoading(true);
    setError("");

    const { data: result, error: fetchError } = await supabase
      .from(config.table)
      .select("*")
      .order("created_at", { ascending: false });

    if (fetchError) {
      setError(fetchError.message);
      setData([]);
    } else {
      setData(result || []);
    }

    setLoading(false);
  };

  useEffect(() => {
    setSearch("");
    setModalOpen(false);
    setEditingId(null);
    setSuccess("");
    loadData();
  }, [activeMenu]);

  const filteredData = useMemo(() => {
    const keyword = search.toLowerCase().trim();

    if (!keyword) return data;

    return data.filter((item) =>
      Object.values(item).some((value) =>
        String(value ?? "").toLowerCase().includes(keyword)
      )
    );
  }, [data, search]);

  const openAdd = () => {
    setEditingId(null);
    setForm({ ...config.defaults });
    setError("");
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditingId(item.id);
    const editable = {};

    config.fields.forEach((field) => {
      editable[field.name] = item[field.name] ?? "";
    });

    setForm(editable);
    setError("");
    setModalOpen(true);
  };

  const updateField = (name, value) => {
    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const saveData = async (event) => {
    event.preventDefault();

    if (saving) return;

    setSaving(true);
    setError("");
    setSuccess("");

    const payload = {};

    config.fields.forEach((field) => {
      let value = form[field.name];

      if (field.type === "number") {
        value = Number(value || 0);
      }

      if (value === "") value = null;

      payload[field.name] = value;
    });

    const { data: authData } = await supabase.auth.getUser();

    if (
      authData?.user &&
      ["peminjaman", "pengembalian"].includes(config.table)
    ) {
      payload.petugas_id = authData.user.id;
    }

    let result;

    if (editingId) {
      result = await supabase
        .from(config.table)
        .update(payload)
        .eq("id", editingId);
    } else {
      result = await supabase
        .from(config.table)
        .insert([payload]);
    }

    if (result.error) {
      setError(result.error.message);
      setSaving(false);
      return;
    }

    setSuccess(editingId ? "Data berhasil diperbarui." : "Data berhasil ditambahkan.");
    setModalOpen(false);
    setEditingId(null);

    await loadData();
    setSaving(false);
  };

  const deleteData = async (id) => {
    const confirmed = window.confirm(
      "Yakin ingin menghapus data ini? Tindakan ini tidak dapat dibatalkan."
    );

    if (!confirmed) return;

    const { error: deleteError } = await supabase
      .from(config.table)
      .delete()
      .eq("id", id);

    if (deleteError) {
      setError(deleteError.message);
      return;
    }

    setSuccess("Data berhasil dihapus.");
    await loadData();
  };

  if (!config) {
    return (
      <div className="management-page">
        <h2>Halaman tidak ditemukan</h2>
      </div>
    );
  }

  return (
    <div className="management-page">
      <style>{`
        .management-page {
          color: var(--text, #f4f4fa);
          animation: managementEnter .45s ease;
        }

        @keyframes managementEnter {
          from { opacity: 0; transform: translateY(12px); }
          to { opacity: 1; transform: translateY(0); }
        }

        .mg-heading {
          display:flex;
          justify-content:space-between;
          align-items:center;
          gap:16px;
          flex-wrap:wrap;
          margin-bottom:24px;
        }

        .mg-heading h2 {
          font-size:25px;
          margin:0 0 7px;
          font-weight:800;
        }

        .mg-heading p {
          color:var(--muted,#9296aa);
          margin:0;
          font-size:13px;
        }

        .mg-card {
          background:var(--surface,#141729);
          border:1px solid var(--border,rgba(255,255,255,.08));
          border-radius:17px;
          padding:20px;
          margin-bottom:18px;
        }

        .mg-toolbar {
          display:flex;
          align-items:center;
          justify-content:space-between;
          gap:12px;
          flex-wrap:wrap;
          margin-bottom:18px;
        }

        .mg-search {
          background:var(--bg,#090b14);
          color:var(--text,#fff);
          border:1px solid var(--border,rgba(255,255,255,.1));
          border-radius:10px;
          padding:12px 14px;
          outline:none;
          width:min(330px,100%);
          font:inherit;
        }

        .mg-button {
          border:0;
          border-radius:10px;
          padding:11px 16px;
          cursor:pointer;
          font-weight:700;
          font-size:13px;
          transition:.2s;
        }

        .mg-button:hover { transform:translateY(-2px); filter:brightness(1.12); }
        .mg-primary { background:#7565ee; color:white; }
        .mg-edit { background:rgba(117,101,238,.16); color:#a99fff; }
        .mg-delete { background:rgba(239,80,105,.13); color:#ff8194; }
        .mg-cancel { background:rgba(255,255,255,.08); color:var(--text,#fff); }

        .mg-table-wrap { overflow-x:auto; }

        .mg-table {
          width:100%;
          border-collapse:collapse;
          min-width:650px;
          font-size:13px;
        }

        .mg-table th {
          color:var(--muted,#9296aa);
          font-size:11px;
          text-transform:uppercase;
          letter-spacing:.6px;
          text-align:left;
          padding:14px 12px;
          border-bottom:1px solid var(--border,rgba(255,255,255,.1));
        }

        .mg-table td {
          padding:15px 12px;
          border-bottom:1px solid var(--border,rgba(255,255,255,.07));
          vertical-align:middle;
        }

        .mg-table tr:last-child td { border-bottom:0; }

        .mg-actions { display:flex; gap:7px; }

        .mg-status {
          display:inline-block;
          padding:6px 10px;
          border-radius:20px;
          background:rgba(117,101,238,.15);
          color:#b5aaff;
          font-size:11px;
          font-weight:700;
          white-space:nowrap;
        }

        .mg-status[data-status="Selesai"],
        .mg-status[data-status="Baik"] {
          background:rgba(42,190,130,.13);
          color:#55d8a3;
        }

        .mg-status[data-status="Ditolak"],
        .mg-status[data-status="Rusak Berat"] {
          background:rgba(239,80,105,.13);
          color:#ff8799;
        }

        .mg-status[data-status="Diproses"],
        .mg-status[data-status="Disetujui"] {
          background:rgba(63,154,240,.13);
          color:#7fc2ff;
        }

        .mg-modal-backdrop {
          position:fixed;
          inset:0;
          z-index:9999;
          background:rgba(0,0,0,.68);
          display:flex;
          align-items:center;
          justify-content:center;
          padding:18px;
          backdrop-filter:blur(7px);
        }

        .mg-modal {
          width:min(620px,100%);
          max-height:90vh;
          overflow:auto;
          background:var(--surface,#141729);
          border:1px solid var(--border,rgba(255,255,255,.1));
          border-radius:18px;
          padding:24px;
          box-shadow:0 25px 90px rgba(0,0,0,.4);
        }

        .mg-modal h3 { margin:0 0 7px; font-size:20px; }
        .mg-modal-desc { color:var(--muted,#9296aa); font-size:12px; margin:0 0 22px; }

        .mg-form-grid {
          display:grid;
          grid-template-columns:1fr 1fr;
          gap:15px;
        }

        .mg-field { display:flex; flex-direction:column; gap:8px; }
        .mg-field.full { grid-column:1/-1; }

        .mg-field label {
          font-size:12px;
          color:var(--muted,#a3a6b8);
          font-weight:700;
        }

        .mg-field input,
        .mg-field textarea,
        .mg-field select {
          width:100%;
          box-sizing:border-box;
          padding:12px;
          border-radius:9px;
          border:1px solid var(--border,rgba(255,255,255,.12));
          background:var(--bg,#090b14);
          color:var(--text,#fff);
          outline:none;
          font:inherit;
          font-size:13px;
        }

        .mg-field textarea { min-height:95px; resize:vertical; }

        .mg-field input:focus,
        .mg-field textarea:focus,
        .mg-field select:focus { border-color:#7565ee; }

        .mg-modal-actions {
          display:flex;
          justify-content:flex-end;
          gap:9px;
          margin-top:22px;
        }

        .mg-message {
          padding:12px 14px;
          border-radius:10px;
          font-size:12px;
          margin-bottom:14px;
          overflow-wrap:anywhere;
        }

        .mg-error { background:rgba(239,80,105,.12); color:#ff8799; }
        .mg-success { background:rgba(42,190,130,.12); color:#55d8a3; }

        .mg-empty {
          padding:45px 15px;
          text-align:center;
          color:var(--muted,#9296aa);
          font-size:13px;
        }

        .mg-count {
          font-size:12px;
          color:var(--muted,#9296aa);
        }

        @media(max-width:600px) {
          .mg-form-grid { grid-template-columns:1fr; }
          .mg-field.full { grid-column:auto; }
          .mg-card { padding:13px; }
          .mg-heading h2 { font-size:21px; }
          .mg-toolbar { align-items:stretch; }
          .mg-search { width:100%; box-sizing:border-box; }
          .mg-toolbar .mg-button { width:100%; }
        }
      `}</style>

      <div className="mg-heading">
        <div>
          <h2>{config.title}</h2>
          <p>{config.subtitle}</p>
        </div>

        <button className="mg-button mg-primary" onClick={openAdd}>
          + Tambah Data
        </button>
      </div>

      {error && <div className="mg-message mg-error">{error}</div>}
      {success && <div className="mg-message mg-success">{success}</div>}

      <div className="mg-card">
        <div className="mg-toolbar">
          <input
            className="mg-search"
            placeholder={`Cari ${activeMenu.toLowerCase()}...`}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <span className="mg-count">
            {filteredData.length} data ditemukan
          </span>
        </div>

        {loading ? (
          <div className="mg-empty">Memuat data dari Supabase...</div>
        ) : filteredData.length === 0 ? (
          <div className="mg-empty">
            <div style={{ fontSize: 30, marginBottom: 10 }}>▤</div>
            <strong>Belum ada data</strong>
            <p>Tambahkan data pertama melalui tombol Tambah Data.</p>
          </div>
        ) : (
          <div className="mg-table-wrap">
            <table className="mg-table">
              <thead>
                <tr>
                  <th>No.</th>
                  {config.columns.map(([key, label]) => (
                    <th key={key}>{label}</th>
                  ))}
                  <th>Aksi</th>
                </tr>
              </thead>

              <tbody>
                {filteredData.map((item, index) => (
                  <tr key={item.id}>
                    <td>{index + 1}</td>

                    {config.columns.map(([key]) => (
                      <td key={key}>
                        {key === "created_at" ? (
                          formatDate(item[key])
                        ) : key === "status" || key === "kondisi_barang" ? (
                          <span
                            className="mg-status"
                            data-status={item[key]}
                          >
                            {item[key] || "-"}
                          </span>
                        ) : key.includes("tanggal") ? (
                          formatDate(item[key])
                        ) : (
                          item[key] || "-"
                        )}
                      </td>
                    ))}

                    <td>
                      <div className="mg-actions">
                        <button
                          className="mg-button mg-edit"
                          onClick={() => openEdit(item)}
                        >
                          Edit
                        </button>

                        <button
                          className="mg-button mg-delete"
                          onClick={() => deleteData(item.id)}
                        >
                          Hapus
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modalOpen && (
        <div
          className="mg-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setModalOpen(false);
            }
          }}
        >
          <form className="mg-modal" onSubmit={saveData}>
            <h3>{editingId ? "Edit Data" : "Tambah Data Baru"}</h3>
            <p className="mg-modal-desc">
              Isi informasi berikut dengan benar.
            </p>

            <div className="mg-form-grid">
              {config.fields.map((field) => (
                <div
                  className={`mg-field ${
                    field.type === "textarea" ? "full" : ""
                  }`}
                  key={field.name}
                >
                  <label>
                    {field.label}
                    {field.required ? " *" : ""}
                  </label>

                  {field.type === "textarea" ? (
                    <textarea
                      value={form[field.name] ?? ""}
                      required={field.required}
                      onChange={(event) =>
                        updateField(field.name, event.target.value)
                      }
                    />
                  ) : field.type === "select" ? (
                    <select
                      value={form[field.name] ?? ""}
                      required={field.required}
                      onChange={(event) =>
                        updateField(field.name, event.target.value)
                      }
                    >
                      {field.options.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type={field.type || "text"}
                      min={field.type === "number" ? 1 : undefined}
                      value={form[field.name] ?? ""}
                      required={field.required}
                      onChange={(event) =>
                        updateField(field.name, event.target.value)
                      }
                    />
                  )}
                </div>
              ))}
            </div>

            {error && <div className="mg-message mg-error" style={{ marginTop: 15 }}>{error}</div>}

            <div className="mg-modal-actions">
              <button
                type="button"
                className="mg-button mg-cancel"
                onClick={() => setModalOpen(false)}
              >
                Batal
              </button>

              <button
                type="submit"
                className="mg-button mg-primary"
                disabled={saving}
              >
                {saving ? "Menyimpan..." : editingId ? "Simpan Perubahan" : "Simpan Data"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
