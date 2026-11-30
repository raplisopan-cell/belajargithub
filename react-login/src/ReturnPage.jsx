import { useEffect, useMemo, useState } from "react";
import { supabase } from "./lib/supabase";

function formatDate(value) {
  if (!value) return "-";
  return new Date(`${value}T00:00:00`).toLocaleDateString("id-ID", {
    day: "2-digit", month: "short", year: "numeric",
  });
}

export default function ReturnPage({ onChanged }) {
  const [peminjaman, setPeminjaman] = useState([]);
  const [jumlahKembali, setJumlahKembali] = useState({});
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function loadData() {
    setLoading(true);
    setError("");
    try {
      const { data, error: queryError } = await supabase
        .from("peminjaman")
        .select(`
          id, kode_peminjaman, nama_peminjam, kelas,
          tanggal_pinjam, tanggal_kembali_rencana, status,
          detail_peminjaman (
            id, jumlah, jumlah_kembali,
            barang (nama_barang, kode_barang)
          )
        `)
        .order("created_at", { ascending: false });
      if (queryError) throw queryError;
      setPeminjaman(data || []);
      const defaults = {};
      (data || []).forEach((loan) => (loan.detail_peminjaman || []).forEach((detail) => {
        defaults[detail.id] = detail.jumlah - detail.jumlah_kembali;
      }));
      setJumlahKembali(defaults);
    } catch (err) {
      console.error(err);
      setError("Gagal memuat data pengembalian: " + err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadData(); }, []);

  const activeLoans = useMemo(() => peminjaman.filter((item) => item.status !== "Selesai"), [peminjaman]);
  const completedLoans = useMemo(() => peminjaman.filter((item) => item.status === "Selesai"), [peminjaman]);
  const filteredLoans = useMemo(() => {
    const keyword = search.toLowerCase();
    return peminjaman.filter((item) => {
      const names = (item.detail_peminjaman || []).map((detail) => detail.barang?.nama_barang || "").join(" ");
      return [item.kode_peminjaman, item.nama_peminjam, item.kelas, names].join(" ").toLowerCase().includes(keyword);
    });
  }, [peminjaman, search]);

  async function handleReturn(detail) {
    setMessage("");
    setError("");
    const remaining = detail.jumlah - detail.jumlah_kembali;
    const quantity = Number(jumlahKembali[detail.id]);
    if (!Number.isInteger(quantity) || quantity < 1) return setError("Jumlah pengembalian minimal 1.");
    if (quantity > remaining) return setError(`Jumlah pengembalian maksimal ${remaining}.`);
    setSavingId(detail.id);
    try {
      const { error: rpcError } = await supabase.rpc("kembalikan_barang", {
        p_detail_id: detail.id,
        p_jumlah_kembali: quantity,
      });
      if (rpcError) throw rpcError;
      setMessage("Pengembalian barang berhasil dicatat.");
      await loadData();
      if (onChanged) await onChanged();
    } catch (err) {
      console.error(err);
      setError("Gagal memproses pengembalian: " + err.message);
    } finally {
      setSavingId(null);
    }
  }

  return (
    <section className="transaction-page">
      <div className="transaction-heading">
        <div><span className="settings-eyebrow">TRANSAKSI INVENTARIS</span><h2>Pengembalian Barang</h2><p>Catat barang yang telah dikembalikan ke sekolah.</p></div>
        <button className="transaction-refresh" onClick={loadData}>↻ Perbarui</button>
      </div>
      <div className="transaction-stats">
        <div className="transaction-stat"><span>Total Transaksi</span><strong>{peminjaman.length}</strong></div>
        <div className="transaction-stat"><span>Belum Selesai</span><strong>{activeLoans.length}</strong></div>
        <div className="transaction-stat"><span>Selesai</span><strong>{completedLoans.length}</strong></div>
      </div>
      {message && <div className="transaction-message success">{message}</div>}
      {error && <div className="transaction-message error">{error}</div>}
      <div className="transaction-card">
        <div className="transaction-card-heading transaction-toolbar">
          <div><h3>Daftar Pengembalian</h3><p>Masukkan jumlah barang yang dikembalikan.</p></div>
          <input type="search" placeholder="Cari peminjam atau barang..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        {loading ? <div className="transaction-empty">Memuat data...</div> : filteredLoans.length === 0 ? <div className="transaction-empty">Tidak ada data peminjaman.</div> : (
          <div className="return-list">{filteredLoans.map((loan) => (
            <article className="return-item" key={loan.id}>
              <div className="return-item-heading">
                <div><span className="return-code">{loan.kode_peminjaman}</span><h3>{loan.nama_peminjam}</h3><p>{loan.kelas || "Tanpa kelas"} · Dipinjam {formatDate(loan.tanggal_pinjam)}</p></div>
                <span className={`transaction-status ${loan.status === "Selesai" ? "done" : "active"}`}>{loan.status}</span>
              </div>
              {(loan.detail_peminjaman || []).map((detail) => {
                const remaining = detail.jumlah - detail.jumlah_kembali;
                const progress = detail.jumlah > 0 ? (detail.jumlah_kembali / detail.jumlah) * 100 : 0;
                return <div className="return-detail" key={detail.id}>
                  <div className="return-detail-info"><div><strong>{detail.barang?.nama_barang || "Barang"}</strong><small>{detail.barang?.kode_barang || "-"}</small></div><span>{detail.jumlah_kembali} dari {detail.jumlah} kembali</span></div>
                  <div className="return-progress"><span style={{ width: `${progress}%` }} /></div>
                  {remaining > 0 ? <div className="return-action">
                    <label><span>Jumlah dikembalikan</span><input type="number" min="1" max={remaining} value={jumlahKembali[detail.id] ?? remaining} onChange={(e) => setJumlahKembali((current) => ({ ...current, [detail.id]: e.target.value }))} /></label>
                    <button onClick={() => handleReturn(detail)} disabled={savingId === detail.id}>{savingId === detail.id ? "Memproses..." : "Proses Pengembalian"}</button>
                  </div> : <div className="return-complete">✓ Barang sudah dikembalikan seluruhnya</div>}
                </div>;
              })}
            </article>
          ))}</div>
        )}
      </div>
    </section>
  );
}
