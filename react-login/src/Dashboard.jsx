import { useEffect, useState } from "react";
import "./Dashboard.css";

const formatNumber = (value) => Number(value || 0).toLocaleString("id-ID");

export default function Dashboard({
  profileName,
  profileRoleLabel,
  schoolName,
  academicYear,
  barang = [],
  loading = false,
  totalUnit = 0,
  kategoriList = [],
  lokasiList = [],
  barangRusak = 0,
  barangPerhatian = [],
  recentBarang = [],
  formatTanggal,
  pindahMenu,
  setFilterKondisi,
  refreshBarang,
  refreshing,
  connectionStatus,
  lastUpdated,
  categoryChart = [],
  maxCategoryValue = 1,
  donutSegments = [],
  donutBackground,
  BarangTable,
}) {
  const [clock, setClock] = useState(new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setClock(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const today = clock.toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const time = clock.toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  });
  const connectionOk = connectionStatus === "Terhubung";
  const itemsNeedingAttention = barangPerhatian.length;
  const [trendPeriod, setTrendPeriod] = useState("mingguan");
  const trendData = (() => {
    const now = new Date();
    const points = [];
    if (trendPeriod === "mingguan") {
      for (let i = 6; i >= 0; i--) {
        const d = new Date(now); d.setHours(0,0,0,0); d.setDate(d.getDate() - i);
        points.push({ date: d, label: d.toLocaleDateString("id-ID", { weekday: "short" }), total: 0 });
      }
    } else if (trendPeriod === "bulanan") {
      for (let i = 29; i >= 0; i--) {
        const d = new Date(now); d.setHours(0,0,0,0); d.setDate(d.getDate() - i);
        points.push({ date: d, label: String(d.getDate()), total: 0 });
      }
    } else {
      for (let i = 11; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        points.push({ date: d, label: d.toLocaleDateString("id-ID", { month: "short" }), total: 0 });
      }
    }
    (barang || []).forEach((item) => {
      if (!item.created_at) return;
      const created = new Date(item.created_at);
      if (Number.isNaN(created.getTime())) return;
      const match = points.find((point) => trendPeriod === "tahunan"
        ? point.date.getFullYear() === created.getFullYear() && point.date.getMonth() === created.getMonth()
        : point.date.getFullYear() === created.getFullYear() && point.date.getMonth() === created.getMonth() && point.date.getDate() === created.getDate());
      if (match) match.total += Number(item.jumlah || 1);
    });
    return points;
  })();
  const trendMax = Math.max(1, ...trendData.map((point) => point.total));
  const chartWidth = 700, chartHeight = 190, chartPad = 18;
  const trendCoords = trendData.map((point, index) => ({
    x: chartPad + (trendData.length <= 1 ? 0 : index * (chartWidth - chartPad * 2) / (trendData.length - 1)),
    y: chartHeight - chartPad - (point.total / trendMax) * (chartHeight - chartPad * 2),
  }));
  const trendPolyline = trendCoords.map((point) => `${point.x},${point.y}`).join(" ");


  return (
    <div className="dashboard-content sisma-dashboard">
      <section className="sd-hero">
        <div className="sd-hero-copy">
          <span className="sd-eyebrow"><i /> SISTEM INFORMASI MANAJEMEN INVENTARIS</span>
          <h1>Selamat datang, <em>{profileName || "Pengguna"}</em></h1>
          <p>Kelola dan pantau seluruh aset sekolah dengan lebih mudah, rapi, dan terukur.</p>
          <div className="sd-hero-meta">
            <span>▦ &nbsp;{today}</span>
            <b />
            <span>◷ &nbsp;{time} WIB</span>
            <b />
            <span>Tahun ajaran {academicYear}</span>
          </div>
        </div>
        <div className="sd-hero-art" aria-hidden="true">
          <div className="sd-orbit sd-orbit-one" />
          <div className="sd-orbit sd-orbit-two" />
          <div className="sd-school-mark"><span> S </span><small>{schoolName || "Sekolah"}</small></div>
          <div className="sd-glow" />
        </div>
        <div className="sd-hero-foot">{profileRoleLabel || "Pengguna"} <span>•</span> Panel administrasi SISMA</div>
      </section>

      <section className="sd-stats-grid" aria-label="Ringkasan inventaris">
        <article className="sd-stat sd-stat-blue">
          <div className="sd-stat-top"><span className="sd-stat-icon">▤</span><span className="sd-stat-kicker">INVENTARIS</span></div>
          <span className="sd-stat-label">Total Jenis Barang</span>
          <strong>{loading ? "—" : formatNumber(barang.length)}</strong>
          <small>Data barang terdaftar</small>
          <div className="sd-stat-line" />
        </article>
        <article className="sd-stat sd-stat-green">
          <div className="sd-stat-top"><span className="sd-stat-icon">▦</span><span className="sd-stat-kicker">KUANTITAS</span></div>
          <span className="sd-stat-label">Total Unit Barang</span>
          <strong>{loading ? "—" : formatNumber(totalUnit)}</strong>
          <small>Akumulasi seluruh unit</small>
          <div className="sd-stat-line" />
        </article>
        <article className="sd-stat sd-stat-purple">
          <div className="sd-stat-top"><span className="sd-stat-icon">◫</span><span className="sd-stat-kicker">PENGELOMPOKAN</span></div>
          <span className="sd-stat-label">Kategori</span>
          <strong>{loading ? "—" : formatNumber(kategoriList.length)}</strong>
          <small>Kategori inventaris aktif</small>
          <div className="sd-stat-line" />
        </article>
        <article className="sd-stat sd-stat-orange">
          <div className="sd-stat-top"><span className="sd-stat-icon">⚠</span><span className="sd-stat-kicker">PEMANTAUAN</span></div>
          <span className="sd-stat-label">Unit Perlu Perhatian</span>
          <strong>{loading ? "—" : formatNumber(barangRusak)}</strong>
          <small>Selain kondisi baik</small>
          <div className="sd-stat-line" />
        </article>
      </section>

      <section className="sd-panel sd-trend-panel">
        <div className="sd-panel-heading sd-heading-row">
          <div><span className="sd-panel-overline">PERKEMBANGAN INVENTARIS</span><h2>Grafik Tren Barang</h2><p>Jumlah unit yang tercatat berdasarkan tanggal penambahan data</p></div>
          <div className="sd-trend-tabs" role="group" aria-label="Periode grafik">
            {[ ["mingguan", "Minggu"], ["bulanan", "Bulan"], ["tahunan", "Tahun"] ].map(([value, label]) => <button key={value} type="button" className={trendPeriod === value ? "active" : ""} onClick={() => setTrendPeriod(value)}>{label}</button>)}
          </div>
        </div>
        {loading ? <div className="sd-empty">Memuat data tren...</div> : (
          <div className="sd-trend-chart">
            <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} role="img" aria-label={`Grafik tren ${trendPeriod} inventaris`} preserveAspectRatio="none">
              {[0,1,2,3].map((line) => <line key={line} x1="18" x2="682" y1={18 + line * 51} y2={18 + line * 51} className="sd-trend-gridline" />)}
              <polyline points={trendPolyline} className="sd-trend-line" />
              {trendCoords.map((point, index) => <circle key={index} cx={point.x} cy={point.y} r="4" className="sd-trend-point"><title>{trendData[index].label}: {formatNumber(trendData[index].total)} unit</title></circle>)}
            </svg>
            <div className="sd-trend-labels">{trendData.map((point, index) => <span key={`${point.label}-${index}`}>{point.label}</span>)}</div>
          </div>
        )}
        <div className="sd-trend-foot"><span>Total pada periode grafik</span><strong>{formatNumber(trendData.reduce((sum, point) => sum + point.total, 0))} unit</strong><small>Data bersumber dari created_at inventaris Supabase</small></div>
      </section>

      <section className="sd-main-grid">
        <article className="sd-panel sd-category-panel">
          <div className="sd-panel-heading">
            <div><span className="sd-panel-overline">ANALISIS INVENTARIS</span><h2>Inventaris per Kategori</h2><p>Jumlah unit barang pada setiap kategori</p></div>
            <span className="sd-panel-symbol">▥</span>
          </div>
          {loading ? <div className="sd-empty">Memuat data inventaris...</div> : categoryChart.length ? (
            <div className="sd-category-list">
              {categoryChart.slice(0, 7).map((item, index) => (
                <div className="sd-category-row" key={item.name}>
                  <div className="sd-category-label"><span className={`sd-category-dot dot-${index % 4}`} />{item.name}</div>
                  <div className="sd-track"><span style={{ width: `${Math.max(2, (item.total / maxCategoryValue) * 100)}%` }} className={`sd-fill fill-${index % 4}`} /></div>
                  <strong>{formatNumber(item.total)}</strong>
                </div>
              ))}
            </div>
          ) : <div className="sd-empty">Belum ada kategori inventaris untuk ditampilkan.</div>}
          <button className="sd-inline-link" type="button" onClick={() => pindahMenu("Kategori")}>Kelola kategori <span>↗</span></button>
        </article>

        <article className="sd-panel sd-condition-panel">
          <div className="sd-panel-heading">
            <div><span className="sd-panel-overline">KONDISI ASET</span><h2>Kondisi Barang</h2><p>Distribusi unit berdasarkan kondisi</p></div>
            <span className="sd-panel-symbol">◉</span>
          </div>
          <div className="sd-condition-content">
            <div className="sd-donut" style={{ background: donutBackground || "conic-gradient(#26314d 0 100%)" }}>
              <div><strong>{formatNumber(totalUnit)}</strong><span>Total unit</span></div>
            </div>
            <div className="sd-legend">
              {donutSegments.map((item) => (
                <div className="sd-legend-row" key={item.name}>
                  <span className="sd-legend-name"><i style={{ background: item.color }} />{item.name}</span>
                  <strong>{formatNumber(item.units)}</strong>
                  <small>{item.percentage.toFixed(1)}%</small>
                </div>
              ))}
            </div>
          </div>
          <button className="sd-inline-link" type="button" onClick={() => { setFilterKondisi("Semua"); pindahMenu("Data Barang"); }}>Lihat data barang <span>↗</span></button>
        </article>
      </section>

      <section className="sd-lower-grid">
        <article className="sd-panel sd-recent-panel">
          <div className="sd-panel-heading sd-heading-row">
            <div><span className="sd-panel-overline">PEMBARUAN TERAKHIR</span><h2>Barang Terbaru</h2><p>Lima data inventaris terakhir ditambahkan</p></div>
            <button className="sd-view-button" type="button" onClick={() => pindahMenu("Data Barang")}>Lihat semua ↗</button>
          </div>
          {loading ? <div className="sd-empty">Memuat daftar barang...</div> : BarangTable ? <BarangTable data={recentBarang} compact /> : null}
        </article>

        <div className="sd-side-stack">
          <article className="sd-panel sd-alert-panel">
            <div className="sd-panel-heading sd-heading-row">
              <div><span className="sd-panel-overline">PUSAT INFORMASI</span><h2>Notifikasi</h2></div>
              <span className="sd-notification-count">{itemsNeedingAttention}</span>
            </div>
            <div className="sd-alert-item">
              <span className="sd-alert-icon alert-orange">!</span>
              <div><strong>{itemsNeedingAttention ? `${itemsNeedingAttention} jenis barang perlu diperiksa` : "Tidak ada peringatan kondisi"}</strong><small>{itemsNeedingAttention ? "Periksa kondisi inventaris yang tercatat" : "Semua data kondisi tercatat baik"}</small></div>
            </div>
            <div className="sd-alert-item">
              <span className="sd-alert-icon alert-blue">i</span>
              <div><strong>{loading ? "Sedang memuat data" : `${formatNumber(barang.length)} jenis barang tercatat`}</strong><small>Ringkasan berdasarkan database inventaris</small></div>
            </div>
          </article>

          <article className="sd-panel sd-system-panel">
            <div className="sd-panel-heading sd-heading-row"><div><span className="sd-panel-overline">PEMANTAUAN</span><h2>Status Sistem</h2></div><span className={`sd-online ${connectionOk ? "is-online" : "is-offline"}`}><i />{connectionStatus || "Memeriksa"}</span></div>
            <div className="sd-system-row"><span className="sd-system-icon">◈</span><div><strong>Koneksi database</strong><small>{connectionOk ? "Terhubung ke Supabase" : connectionStatus || "Memeriksa koneksi"}</small></div></div>
            <div className="sd-system-row"><span className="sd-system-icon">◷</span><div><strong>Pembaruan terakhir</strong><small>{lastUpdated ? lastUpdated.toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" }) : "Belum tersedia"}</small></div></div>
            <div className="sd-system-row"><span className="sd-system-icon">⌖</span><div><strong>Lokasi terdata</strong><small>{formatNumber(lokasiList.length)} lokasi inventaris</small></div></div>
            <button className="sd-refresh-button" type="button" onClick={refreshBarang} disabled={refreshing}>{refreshing ? "Memperbarui data..." : "↻  Perbarui data sekarang"}</button>
          </article>
        </div>
      </section>

      <section className="sd-footer-note"><span>✦</span><div><strong>{schoolName || "SISMA"}</strong><small>Data inventaris yang rapi membantu pengelolaan aset sekolah lebih terarah.</small></div><span className="sd-footer-version">SISMA · 1.2.0</span></section>
    </div>
  );
}
