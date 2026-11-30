import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "./lib/supabase";
import "./CategoryPage.css";

const EMPTY_FORM = { nama_kategori: "", deskripsi: "" };

export default function CategoryPage() {
  const [categories, setCategories] = useState([]);
  const [barang, setBarang] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");

  const notify = (text, type = "success") => {
    setMessage(text);
    setMessageType(type);
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    const [categoryResult, barangResult] = await Promise.all([
      supabase.from("kategori").select("id, nama_kategori, deskripsi, created_at").order("nama_kategori", { ascending: true }),
      supabase.from("barang").select("id, kategori"),
    ]);

    if (categoryResult.error) {
      console.error("Gagal memuat kategori:", categoryResult.error);
      notify("Gagal memuat kategori: " + categoryResult.error.message, "error");
      setCategories([]);
    } else {
      setCategories(categoryResult.data || []);
    }

    if (barangResult.error) {
      console.error("Gagal menghitung barang:", barangResult.error);
      setBarang([]);
    } else {
      setBarang(barangResult.data || []);
    }
    setLoading(false);
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const categoryRows = useMemo(() => {
    const counts = barang.reduce((map, item) => {
      const key = (item.kategori || "").trim().toLocaleLowerCase("id-ID");
      if (key) map[key] = (map[key] || 0) + 1;
      return map;
    }, {});
    return categories.map((category) => ({
      ...category,
      jumlah_barang: counts[(category.nama_kategori || "").trim().toLocaleLowerCase("id-ID")] || 0,
    }));
  }, [categories, barang]);

  const filteredCategories = categoryRows.filter((item) =>
    `${item.nama_kategori} ${item.deskripsi || ""}`.toLocaleLowerCase("id-ID").includes(search.toLocaleLowerCase("id-ID"))
  );

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setShowForm(true);
    setMessage("");
  }

  function openEdit(item) {
    setEditing(item);
    setForm({ nama_kategori: item.nama_kategori || "", deskripsi: item.deskripsi || "" });
    setShowForm(true);
    setMessage("");
  }

  function closeForm() {
    setShowForm(false);
    setEditing(null);
    setForm(EMPTY_FORM);
  }

  async function saveCategory(event) {
    event.preventDefault();
    const name = form.nama_kategori.trim();
    const description = form.deskripsi.trim();
    if (!name) return notify("Nama kategori wajib diisi.", "error");
    if (name.length > 80) return notify("Nama kategori maksimal 80 karakter.", "error");

    const duplicate = categories.some((item) =>
      item.id !== editing?.id && item.nama_kategori.trim().toLocaleLowerCase("id-ID") === name.toLocaleLowerCase("id-ID")
    );
    if (duplicate) return notify("Nama kategori sudah terdaftar.", "error");

    setSaving(true);
    setMessage("");
    try {
      if (editing) {
        const oldName = editing.nama_kategori;
        const { error: categoryError } = await supabase
          .from("kategori")
          .update({ nama_kategori: name, deskripsi: description })
          .eq("id", editing.id);
        if (categoryError) throw categoryError;

        if (oldName !== name) {
          const { error: barangError } = await supabase
            .from("barang")
            .update({ kategori: name })
            .eq("kategori", oldName);
          if (barangError) {
            await supabase.from("kategori").update({ nama_kategori: oldName }).eq("id", editing.id);
            throw new Error("Kategori gagal disinkronkan ke Data Barang: " + barangError.message);
          }
        }
        closeForm();
        notify("Kategori berhasil diperbarui.");
      } else {
        const { error } = await supabase.from("kategori").insert([{ nama_kategori: name, deskripsi: description }]);
        if (error) throw error;
        closeForm();
        notify("Kategori berhasil ditambahkan.");
      }
      await loadData();
    } catch (error) {
      console.error(error);
      notify("Gagal menyimpan kategori: " + error.message, "error");
    } finally {
      setSaving(false);
    }
  }

  async function deleteCategory(item) {
    if (item.jumlah_barang > 0) {
      return notify(`Kategori “${item.nama_kategori}” masih dipakai ${item.jumlah_barang} data barang. Pindahkan kategori barang tersebut sebelum menghapus.`, "error");
    }
    if (!window.confirm(`Hapus kategori “${item.nama_kategori}”?`)) return;
    const { error } = await supabase.from("kategori").delete().eq("id", item.id);
    if (error) return notify("Gagal menghapus kategori: " + error.message, "error");
    notify("Kategori berhasil dihapus.");
    await loadData();
  }

  return (
    <section className="category-page">
      <div className="category-heading">
        <div>
          <span className="settings-eyebrow">MASTER DATA INVENTARIS</span>
          <h2>Manajemen Kategori</h2>
          <p>Kelompokkan aset sekolah agar data inventaris lebih teratur.</p>
        </div>
        <button className="inventory-add-button" onClick={openCreate}>＋ Tambah Kategori</button>
      </div>

      <div className="category-stats">
        <article className="category-stat-card"><span>Total Kategori</span><strong>{categories.length}</strong><small>Kategori terdaftar</small></article>
        <article className="category-stat-card"><span>Barang Terkategori</span><strong>{barang.filter((item) => (item.kategori || "").trim()).length}</strong><small>Data barang memiliki kategori</small></article>
        <article className="category-stat-card"><span>Belum Terkategori</span><strong>{barang.filter((item) => !(item.kategori || "").trim()).length}</strong><small>Perlu dilengkapi</small></article>
      </div>

      {message && <div className={`category-message ${messageType}`} role="status">{message}</div>}

      {showForm && (
        <form className="category-form-card" onSubmit={saveCategory}>
          <div className="category-form-title">
            <div><span className="settings-eyebrow">FORMULIR KATEGORI</span><h3>{editing ? "Ubah Kategori" : "Kategori Baru"}</h3></div>
            <button type="button" className="category-close" onClick={closeForm} aria-label="Tutup formulir">×</button>
          </div>
          <div className="category-form-grid">
            <label className="category-field"><span>Nama kategori <b>*</b></span><input autoFocus maxLength={80} placeholder="Contoh: Elektronik" value={form.nama_kategori} onChange={(e) => setForm({ ...form, nama_kategori: e.target.value })} required /></label>
            <label className="category-field"><span>Deskripsi</span><textarea rows={3} maxLength={300} placeholder="Keterangan singkat kategori (opsional)" value={form.deskripsi} onChange={(e) => setForm({ ...form, deskripsi: e.target.value })} /></label>
          </div>
          <div className="category-form-actions"><button type="button" className="category-cancel" onClick={closeForm}>Batal</button><button type="submit" className="inventory-add-button" disabled={saving}>{saving ? "Menyimpan..." : editing ? "Simpan Perubahan" : "Simpan Kategori"}</button></div>
        </form>
      )}

      <div className="category-table-card">
        <div className="category-toolbar"><div><h3>Daftar Kategori</h3><p>Kelola nama dan deskripsi kategori inventaris.</p></div><input type="search" placeholder="Cari kategori..." value={search} onChange={(e) => setSearch(e.target.value)} /></div>
        {loading ? <div className="category-empty">Memuat data kategori...</div> : filteredCategories.length === 0 ? (
          <div className="category-empty"><span className="category-empty-icon">◫</span><h3>{categories.length ? "Kategori tidak ditemukan" : "Belum ada kategori"}</h3><p>{categories.length ? "Coba kata pencarian lain." : "Tambahkan kategori pertama untuk mengelompokkan inventaris sekolah."}</p>{!categories.length && <button className="inventory-add-button" onClick={openCreate}>＋ Buat Kategori Pertama</button>}</div>
        ) : (
          <div className="category-table-wrap"><table className="category-table"><thead><tr><th>NO.</th><th>NAMA KATEGORI</th><th>DESKRIPSI</th><th>JUMLAH BARANG</th><th>AKSI</th></tr></thead><tbody>{filteredCategories.map((item, index) => (
            <tr key={item.id}><td className="category-number">{String(index + 1).padStart(2, "0")}</td><td><div className="category-name-cell"><span className="category-symbol">◫</span><strong>{item.nama_kategori}</strong></div></td><td className="category-description">{item.deskripsi || "Belum ada deskripsi"}</td><td><span className="category-count">{item.jumlah_barang} barang</span></td><td><div className="category-actions"><button type="button" onClick={() => openEdit(item)}>Edit</button><button type="button" className="danger" onClick={() => deleteCategory(item)}>Hapus</button></div></td></tr>
          ))}</tbody></table></div>
        )}
      </div>
      <p className="category-footnote">Catatan: kategori yang masih digunakan oleh Data Barang tidak dapat dihapus. Saat nama kategori diubah, data barang terkait ikut diperbarui.</p>
    </section>
  );
}
