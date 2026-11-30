import { useEffect, useMemo, useState } from "react";
import { supabase } from "./lib/supabase";

const today = () => {
  const date = new Date();
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
};

const initialForm = {
  nama_peminjam: "",
  kelas: "",
  tanggal_kembali_rencana: "",
  barang_id: "",
  jumlah: 1,
};

function formatDate(value) {
  if (!value) return "-";
  return new Date(`${value}T00:00:00`).toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function LoanPage({ onChanged }) {
  const [barang, setBarang] = useState([]);
  const [peminjaman, setPeminjaman] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function loadData() {
    setLoading(true);
    setError("");
    try {
      const [barangResult, pinjamResult] = await Promise.all([
        supabase
          .from("barang")
          .select("id, kode_barang, nama_barang, jumlah, kondisi")
          .order("nama_barang"),
        supabase
          .from("peminjaman")
          .select(`
            id, kode_peminjaman, nama_peminjam, kelas,
            tanggal_pinjam, tanggal_kembali_rencana, status, created_at,
            detail_peminjaman (
              id, jumlah, jumlah_kembali, barang_id,
              barang (nama_barang, kode_barang)
            )
          `)
          .order("created_at", { ascending: false }),
      ]);
      if (barangResult.error) throw barangResult.error;
      if (pinjamResult.error) throw pinjamResult.error;
      setBarang(barangResult.data || []);
      setPeminjaman(pinjamResult.data || []);
    } catch (err) {
      console.error(err);
      setError("Gagal memuat data: " + err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadData(); }, []);

  const activeLoans = useMemo(
    () => peminjaman.filter((item) => item.status !== "Selesai"),
    [peminjaman]
  );
  const overdueLoans = useMemo(
    () => activeLoans.filter((item) => item.tanggal_kembali_rencana < today()),
    [activeLoans]
  );
  const filteredLoans = useMemo(() => {
    const keyword = search.toLowerCase();
    return peminjaman.filter((item) => {
      const detailText = (item.detail_peminjaman || [])
        .map((detail) => detail.barang?.nama_barang || "")
        .join(" ");
      return [item.kode_peminjaman, item.nama_peminjam, item.kelas, detailText]
        .join(" ").toLowerCase().includes(keyword);
    });
  }, [peminjaman, search]);

  function updateForm(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage("");
    setError("");
    if (!form.nama_peminjam.trim()) return setError("Nama peminjam wajib diisi.");
    if (!form.barang_id) return setError("Pilih barang yang akan dipinjam.");
    if (!form.tanggal_kembali_rencana) return setError("Tanggal pengembalian wajib diisi.");

    const quantity = Number(form.jumlah);
    const selectedItem = barang.find((item) => item.id === form.barang_id);
    if (!Number.isInteger(quantity) || quantity < 1) return setError("Jumlah pinjaman minimal 1.");
    if (!selectedItem || quantity > selectedItem.jumlah) return setError("Jumlah melebihi stok barang yang tersedia.");

    setSaving(true);
    try {
      const { error: rpcError } = await supabase.rpc("buat_peminjaman", {
        p_nama_peminjam: form.nama_peminjam.trim(),
        p_kelas: form.kelas.trim() || null,
        p_tanggal_kembali_rencana: form.tanggal_kembali_rencana,
        p_barang_id: form.barang_id,
        p_jumlah: quantity,
      });
      if (rpcError) throw rpcError;
      setForm(initialForm);
      setMessage("Peminjaman berhasil dicatat.");
      await loadData();
      if (onChanged) await onChanged();
    } catch (err) {
      console.error(err);
      setError("Gagal membuat peminjaman: " + err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="transaction-page">
      <div className="transaction-heading">
        <div>
          <span className="settings-eyebrow">TRANSAKSI INVENTARIS</span>
          <h2>Peminjaman Barang</h2>
          <p>Catat peminjaman dan pantau barang yang belum dikembalikan.</p>
        </div>
        <button className="transaction-refresh" onClick={loadData}>↻ Perbarui</button>
      </div>

      <div className="transaction-stats">
        <div className="transaction-stat"><span>Total Transaksi</span><strong>{peminjaman.length}</strong></div>
        <div className="transaction-stat"><span>Sedang Dipinjam</span><strong>{activeLoans.length}</strong></div>
        <div className="transaction-stat"><span>Terlambat</span><strong>{overdueLoans.length}</strong></div>
      </div>

      <div className="transaction-card">
        <div className="transaction-card-heading"><div><h3>Buat Peminjaman</h3><p>Isi data peminjam dan barang yang dipinjam.</p></div></div>
        {message && <div className="transaction-message success">{message}</div>}
        {error && <div className="transaction-message error">{error}</div>}
        <form className="transaction-form" onSubmit={handleSubmit}>
          <label><span>Nama Peminjam</span><input value={form.nama_peminjam} onChange={(e) => updateForm("nama_peminjam", e.target.value)} placeholder="Nama lengkap peminjam" required /></label>
          <label><span>Kelas / Bagian</span><input value={form.kelas} onChange={(e) => updateForm("kelas", e.target.value)} placeholder="Contoh: XI RPL" /></label>
          <label><span>Barang</span><select value={form.barang_id} onChange={(e) => updateForm("barang_id", e.target.value)} required><option value="">Pilih barang</option>{barang.map((item) => <option key={item.id} value={item.id} disabled={item.jumlah < 1}>{item.nama_barang} — Stok: {item.jumlah}</option>)}</select></label>
          <label><span>Jumlah</span><input type="number" min="1" max={barang.find((item) => item.id === form.barang_id)?.jumlah || 1} value={form.jumlah} onChange={(e) => updateForm("jumlah", e.target.value)} required /></label>
          <label><span>Tanggal Pengembalian</span><input type="date" min={today()} value={form.tanggal_kembali_rencana} onChange={(e) => updateForm("tanggal_kembali_rencana", e.target.value)} required /></label>
          <div className="transaction-form-action"><button type="submit" disabled={saving || loading}>{saving ? "Menyimpan..." : "+ Catat Peminjaman"}</button></div>
        </form>
      </div>

      <div className="transaction-card">
        <div className="transaction-card-heading transaction-toolbar">
          <div><h3>Riwayat Peminjaman</h3><p>Daftar seluruh transaksi peminjaman barang.</p></div>
          <input type="search" placeholder="Cari peminjam atau barang..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        {loading ? <div className="transaction-empty">Memuat data...</div> : filteredLoans.length === 0 ? <div className="transaction-empty">Belum ada transaksi peminjaman.</div> : (
          <div className="transaction-table-wrapper"><table className="transaction-table">
            <thead><tr><th>Kode</th><th>Peminjam</th><th>Barang</th><th>Tanggal Pinjam</th><th>Batas Kembali</th><th>Status</th></tr></thead>
            <tbody>{filteredLoans.map((item) => {
              const overdue = item.status !== "Selesai" && item.tanggal_kembali_rencana < today();
              return <tr key={item.id}>
                <td><strong>{item.kode_peminjaman}</strong></td>
                <td><strong>{item.nama_peminjam}</strong><small>{item.kelas || "Tanpa kelas"}</small></td>
                <td>{(item.detail_peminjaman || []).map((detail) => <div key={detail.id}>{detail.barang?.nama_barang || "Barang"}<small>{detail.jumlah_kembali}/{detail.jumlah} kembali</small></div>)}</td>
                <td>{formatDate(item.tanggal_pinjam)}</td><td>{formatDate(item.tanggal_kembali_rencana)}</td>
                <td><span className={`transaction-status ${item.status === "Selesai" ? "done" : overdue ? "late" : "active"}`}>{item.status === "Selesai" ? "Selesai" : overdue ? "Terlambat" : "Dipinjam"}</span></td>
              </tr>;
            })}</tbody>
          </table></div>
        )}
      </div>
    </section>
  );
}
