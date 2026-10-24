(async function protectPage() {
    const token = localStorage.getItem("token");

    if (!token) {
        alert("Login dulu untuk mengakses halaman ini!");
        window.location.replace("login.html");
        return;
    }

    try {
        const response = await fetch("/me", {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        if (!response.ok) {
            localStorage.removeItem("token");
            localStorage.removeItem("user");
            window.location.replace("login.html");
        }
    } catch (error) {
        console.error("Gagal memverifikasi login:", error);
        alert("Server tidak dapat dihubungi. Coba lagi nanti.");
    }
})();

(() => {
  const API_URL = window.location.origin;
  const token = () => localStorage.getItem('token');
  const $ = (id) => document.getElementById(id);
  const state = { posts: [], mediaUrl: null };
  const prefs = (() => { try { return JSON.parse(localStorage.getItem('rapliart.settings') || '{}'); } catch { return {}; } })();
  document.body.classList.toggle('theme-light', prefs.theme === 'light' || (prefs.theme === 'system' && matchMedia('(prefers-color-scheme: light)').matches));
  document.body.classList.toggle('reduce-motion', prefs.animations === false);

  function readUser() { try { return JSON.parse(localStorage.getItem('user') || 'null'); } catch { return null; } }
  function userName(user) { return user?.name || user?.nama || user?.username || user?.email || 'Member'; }
  const LOCAL_POSTS_KEY = 'rapliart.community.posts.v1';
  let localMode = false;
  function getLocalPosts() { try { const value = JSON.parse(localStorage.getItem(LOCAL_POSTS_KEY) || '[]'); return Array.isArray(value) ? value : []; } catch { return []; } }
  function saveLocalPosts(posts) { localStorage.setItem(LOCAL_POSTS_KEY, JSON.stringify(posts)); }
  function localCommunityRequest(path, options = {}) {
    const method = (options.method || 'GET').toUpperCase();
    const posts = getLocalPosts(); const user = readUser() || {}; const uid = String(user.id || user.email || user.username || 'local-member');
    const name = userName(user); const body = options.body ? JSON.parse(options.body) : {};
    if (path === '/community/posts' && method === 'GET') return { posts };
    if (path === '/community/posts' && method === 'POST') {
      const post = { id: `local-${Date.now()}-${Math.random().toString(36).slice(2,8)}`, user_id: uid, user: { id: uid, name }, author_name: name, content: String(body.content || ''), created_at: new Date().toISOString(), likes_count: 0, liked_by: [], comments: [] };
      posts.unshift(post); saveLocalPosts(posts); return { post, posts };
    }
    const match = path.match(/^\/community\/posts\/([^/]+)(?:\/(like|comments))?$/);
    if (!match) throw new Error('Endpoint Community tidak tersedia di backend.');
    const id = decodeURIComponent(match[1]); const action = match[2]; const index = posts.findIndex(post => String(post.id) === id);
    if (index < 0) throw new Error('Postingan tidak ditemukan.');
    if (action === 'like' && method === 'POST') {
      const likedBy = Array.isArray(posts[index].liked_by) ? posts[index].liked_by : [];
      const at = likedBy.indexOf(uid); if (at >= 0) likedBy.splice(at, 1); else likedBy.push(uid);
      posts[index].liked_by = likedBy; posts[index].likes_count = likedBy.length; saveLocalPosts(posts); return { post: posts[index] };
    }
    if (action === 'comments' && method === 'POST') {
      posts[index].comments = Array.isArray(posts[index].comments) ? posts[index].comments : [];
      posts[index].comments.push({ id: `comment-${Date.now()}`, user_id: uid, user_name: name, content: String(body.content || ''), created_at: new Date().toISOString() });
      saveLocalPosts(posts); return { post: posts[index] };
    }
    if (!action && method === 'DELETE') { if (String(posts[index].user_id) !== uid) throw new Error('Kamu hanya bisa menghapus postingan milik sendiri.'); posts.splice(index, 1); saveLocalPosts(posts); return { success: true }; }
    throw new Error('Aksi Community tidak didukung.');
  }
  async function api(path, options = {}) {
    if (localMode && path.startsWith('/community/')) return localCommunityRequest(path, options);
    const response = await fetch(`${API_URL}${path}`, { ...options, headers: { ...(options.headers || {}), Authorization: `Bearer ${token()}`, ...(options.body ? { 'Content-Type': 'application/json' } : {}) } });
    if (response.status === 401 || response.status === 403) { localStorage.removeItem('token'); localStorage.removeItem('user'); location.replace('login.html'); throw new Error('Sesi login habis. Silakan login kembali.'); }
    if (response.status === 404 && path.startsWith('/community/')) { localMode = true; $('status').textContent = 'Mode lokal aktif: backend Community belum tersedia. Postingan tersimpan di browser ini.'; return localCommunityRequest(path, options); }
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.message || `Permintaan gagal (${response.status})`);
    return data;
  }
  async function requireLogin() {
    if (!token()) { location.replace('login.html'); return false; }
    try {
      const data = await api('/me');
      const user = data.user || readUser();
      if (!user) throw new Error('Data akun tidak ditemukan');
      localStorage.setItem('user', JSON.stringify(user));
      $('userName').textContent = userName(user).toUpperCase(); $('profileName').textContent = userName(user); $('profileEmail').textContent = user.email || '';
      return true;
    } catch (error) { $('status').textContent = error.message; return false; }
  }
  function esc(value) { return String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
  function dateLabel(value) { if (!value) return 'BARU SAJA'; const date = new Date(value); const lang = prefs.language === 'en' ? 'en-US' : 'id-ID'; return Number.isNaN(date.getTime()) ? '' : date.toLocaleString(lang, { dateStyle:'medium', timeStyle:'short' }).toUpperCase(); }
  function normalize(data) { return Array.isArray(data) ? data : Array.isArray(data.posts) ? data.posts : Array.isArray(data.data) ? data.data : []; }
  function renderPosts() {
    const list = $('postList'); list.replaceChildren();
    if (!state.posts.length) { list.innerHTML = '<div class="empty">Belum ada postingan. Jadilah yang pertama berbagi karya!</div>'; return; }
    for (const post of state.posts) {
      const id = post.id; const author = post.user?.name || post.author?.name || post.author_name || post.user_name || 'Member';
      const content = post.content || post.body || post.text || ''; const comments = Array.isArray(post.comments) ? post.comments : [];
      const currentUser = readUser() || {}; const currentId = String(currentUser.id || currentUser.email || currentUser.username || 'local-member'); const liked = Array.isArray(post.liked_by) && post.liked_by.map(String).includes(currentId);
      const article = document.createElement('article'); article.className = 'post';
      article.innerHTML = `<div class="post-meta"><div><div class="post-author">${esc(author)}</div><div class="post-date">${esc(dateLabel(post.created_at || post.createdAt))}</div></div>${String(post.user_id ?? post.user?.id ?? '') === String((readUser() || {}).id || (readUser() || {}).email || (readUser() || {}).username || 'local-member') ? `<button class="action delete-post" data-action="delete" data-id="${esc(id)}">HAPUS</button>` : ''}</div><p class="post-body">${esc(content)}</p><div class="post-actions"><button class="action ${liked?'liked':''}" data-action="like" data-id="${esc(id)}">♥ ${Number(post.likes_count ?? post.likes ?? 0)} LIKE</button><button class="action" data-action="toggle-comments" data-id="${esc(id)}">☰ ${comments.length} KOMENTAR</button></div><div class="comments" id="comments-${esc(id)}">${comments.map(c=>`<div class="comment"><strong>${esc(c.user?.name || c.author_name || c.user_name || 'Member')}</strong><p>${esc(c.content || c.body || '')}</p></div>`).join('')}<form class="comment-form" data-post-id="${esc(id)}"><input name="content" maxlength="500" placeholder="Tulis komentar..." required aria-label="Tulis komentar"><button type="submit">KIRIM</button></form></div>`;
      list.appendChild(article);
    }
  }
  async function loadPosts() { $('status').textContent = 'Memuat postingan...'; try { const data = await api('/community/posts'); state.posts = normalize(data); renderPosts(); $('status').textContent = `${state.posts.length} postingan dimuat.${localMode ? ' Mode lokal: data hanya tersimpan di browser ini.' : ''}`; } catch (error) { $('status').textContent = `${error.message} Pastikan endpoint GET /community/posts tersedia di backend.`; } }
  $('postContent').addEventListener('input', e => $('charCount').textContent = `${e.target.value.length} / 1200`);
  $('postMedia').addEventListener('change', e => {
    const file = e.target.files && e.target.files[0]; const preview = $('mediaPreview');
    if (state.mediaUrl) URL.revokeObjectURL(state.mediaUrl); state.mediaUrl = null; preview.replaceChildren();
    if (!file) { preview.hidden = true; $('mediaName').textContent = 'Belum ada media dipilih'; return; }
    if (file.size > 15 * 1024 * 1024) { e.target.value = ''; $('mediaName').textContent = 'Ukuran maksimal 15 MB'; preview.hidden = true; return; }
    state.mediaUrl = URL.createObjectURL(file); $('mediaName').textContent = `${file.name} · ${(file.size / 1024 / 1024).toFixed(1)} MB`;
    const media = document.createElement(file.type.startsWith('video/') ? 'video' : 'img'); media.src = state.mediaUrl; media.className = 'preview-item';
    if (media.tagName === 'VIDEO') { media.controls = true; media.muted = true; }
    media.alt = 'Pratinjau media postingan'; preview.appendChild(media); preview.hidden = false;
    $('status').textContent = 'Media hanya dipratinjau di browser. Backend upload media belum tersedia.';
  });
  $('postForm').addEventListener('submit', async e => { e.preventDefault(); const button = e.currentTarget.querySelector('button[type="submit"]'); const content = $('postContent').value.trim(); if (!content) return; if ($('postMedia').files.length) { $('status').textContent = 'Backend saat ini belum mendukung penyimpanan media. Hapus media pilihan atau lanjutkan dengan teks saja.'; return; } button.disabled = true; try { await api('/community/posts', { method:'POST', body:JSON.stringify({ content }) }); $('postContent').value = ''; $('charCount').textContent = '0 / 1200'; await loadPosts(); } catch (error) { $('status').textContent = `${error.message} Pastikan endpoint POST /community/posts tersedia.`; } finally { button.disabled = false; } });
  $('refreshPosts').addEventListener('click', loadPosts);
  $('postList').addEventListener('click', async e => { const button = e.target.closest('[data-action]'); if (!button) return; const id = button.dataset.id; const action = button.dataset.action; if (action === 'toggle-comments') { const box = $(`comments-${id}`); box.hidden = !box.hidden; return; } try { if (action === 'like') await api(`/community/posts/${encodeURIComponent(id)}/like`, { method:'POST' }); if (action === 'delete' && confirm('Hapus postingan ini?')) await api(`/community/posts/${encodeURIComponent(id)}`, { method:'DELETE' }); await loadPosts(); } catch (error) { $('status').textContent = `${error.message} Pastikan route ${action} tersedia di backend.`; } });
  $('postList').addEventListener('submit', async e => { const form = e.target.closest('.comment-form'); if (!form) return; e.preventDefault(); const content = new FormData(form).get('content')?.toString().trim(); if (!content) return; const id = form.dataset.postId; const button = form.querySelector('button'); button.disabled = true; try { await api(`/community/posts/${encodeURIComponent(id)}/comments`, { method:'POST', body:JSON.stringify({ content }) }); await loadPosts(); } catch (error) { $('status').textContent = `${error.message} Pastikan endpoint komentar tersedia di backend.`; } finally { button.disabled = false; } });
  // Navigation panels: feed, profile, messages, and account search.
  const views = ['feed', 'profile', 'messages', 'search'];
  function showView(view) {
    for (const name of views) {
      const panel = $(`${name}Panel`);
      if (panel) panel.hidden = name !== view;
    }
    document.querySelectorAll('[data-view]').forEach(link => link.classList.toggle('active', link.dataset.view === view));
    if (view === 'profile') {
      const user = readUser() || {};
      $('profilePanelName').textContent = userName(user);
      $('profilePanelEmail').textContent = user.email || '';
    }
    if (view === 'feed') loadPosts();
  }
  document.querySelectorAll('[data-view]').forEach(link => link.addEventListener('click', e => {
    e.preventDefault(); showView(link.dataset.view); history.replaceState(null, '', `#${link.dataset.view}`);
  }));
  $('profileFeedButton').addEventListener('click', () => { showView('feed'); document.getElementById('postForm').scrollIntoView({ behavior: 'smooth', block: 'start' }); });

  $('accountSearchForm').addEventListener('submit', async e => {
    e.preventDefault();
    const query = $('accountSearch').value.trim();
    const results = $('accountResults');
    if (!query) { results.innerHTML = '<p class="hint">Masukkan nama atau username untuk mencari.</p>'; return; }
    results.innerHTML = '<p class="hint">Mencari akun...</p>';
    try {
      const response = await fetch(`${API_URL}/community/users/search?q=${encodeURIComponent(query)}`, {
        headers: { Authorization: `Bearer ${token()}` }
      });
      if (response.ok) {
        const data = await response.json();
        const users = Array.isArray(data) ? data : (data.users || data.results || []);
        if (users.length) {
          results.replaceChildren();
          users.forEach(user => {
            const card = document.createElement('div'); card.className = 'account-result';
            const name = document.createElement('strong'); name.textContent = user.name || user.username || user.nama || 'Member';
            const detail = document.createElement('span'); detail.textContent = user.username ? `@${user.username}` : (user.email || 'Anggota RAPLIART');
            card.append(name, detail); results.appendChild(card);
          });
          return;
        }
      }
    } catch (err) { /* use safe local fallback below */ }
    const current = readUser() || {};
    const name = userName(current);
    if (`${name} ${current.username || ''} ${current.email || ''}`.toLowerCase().includes(query.toLowerCase())) {
      results.innerHTML = '';
      const card = document.createElement('div'); card.className = 'account-result';
      const strong = document.createElement('strong'); strong.textContent = name;
      const detail = document.createElement('span'); detail.textContent = current.username ? `@${current.username}` : (current.email || 'Akun lo');
      card.append(strong, detail); results.appendChild(card);
    } else {
      results.innerHTML = '<p class="hint">Akun tidak ditemukan di data lokal. Pencarian semua anggota perlu endpoint GET /community/users/search?q=... di backend.</p>';
    }
  });

  const MESSAGE_KEY = 'rapliart.local.messages.v1';
  function renderLocalMessages() {
    let messages = []; try { messages = JSON.parse(localStorage.getItem(MESSAGE_KEY) || '[]'); } catch { messages = []; }
    const log = $('messageLog'); log.replaceChildren();
    if (!messages.length) { log.innerHTML = '<div class="empty">Belum ada catatan pesan.</div>'; return; }
    messages.forEach(item => { const bubble = document.createElement('div'); bubble.className = 'message-bubble'; const label = document.createElement('strong'); label.textContent = item.author; const body = document.createElement('p'); body.textContent = item.text; const time = document.createElement('small'); time.textContent = new Date(item.created_at).toLocaleString(prefs.language === 'en' ? 'en-US' : 'id-ID'); bubble.append(label, body, time); log.appendChild(bubble); });
  }
  $('messageForm').addEventListener('submit', e => {
    e.preventDefault(); const text = $('messageInput').value.trim(); if (!text) return;
    let messages = []; try { messages = JSON.parse(localStorage.getItem(MESSAGE_KEY) || '[]'); } catch { messages = []; }
    messages.push({ author: userName(readUser() || {}), text, created_at: new Date().toISOString() });
    localStorage.setItem(MESSAGE_KEY, JSON.stringify(messages)); $('messageInput').value = ''; renderLocalMessages();
  });
  renderLocalMessages();

  // Local music player: audio is selected from the member's own device.
  const audio = $('musicAudio'); let audioUrl = null;
  $('musicFile').addEventListener('change', e => {
    const file = e.target.files && e.target.files[0]; if (!file) return;
    if (!file.type.startsWith('audio/')) { $('musicTrackName').textContent = 'File harus berupa audio.'; return; }
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    audioUrl = URL.createObjectURL(file); audio.src = audioUrl; audio.load();
    $('musicTrackName').textContent = `${file.name} · Musik lokal`;
    $('musicToggle').disabled = false; $('musicToggle').textContent = '▶ PLAY';
  });
  $('musicToggle').addEventListener('click', async () => {
    if (!audio.src) return;
    if (audio.paused) { try { await audio.play(); $('musicToggle').textContent = 'Ⅱ PAUSE'; } catch { $('musicTrackName').textContent = 'Browser menolak pemutaran. Klik PLAY lagi.'; } }
    else { audio.pause(); $('musicToggle').textContent = '▶ PLAY'; }
  });
  audio.addEventListener('ended', () => $('musicToggle').textContent = '▶ PLAY');
  audio.addEventListener('pause', () => { if (audio.src) $('musicToggle').textContent = '▶ PLAY'; });
  audio.addEventListener('play', () => $('musicToggle').textContent = 'Ⅱ PAUSE');
  $('musicMute').addEventListener('click', () => { audio.muted = !audio.muted; $('musicMute').textContent = audio.muted ? 'UNMUTE' : 'MUTE'; });
  $('musicVolume').addEventListener('input', e => { audio.volume = Number(e.target.value); if (audio.volume > 0) { audio.muted = false; $('musicMute').textContent = 'MUTE'; } });
  audio.volume = Number($('musicVolume').value);

  // Stories are local to this browser and expire after 24 hours.
  const STORY_KEY = 'rapliart.community.stories.v1'; let selectedStoryFile = null;
  function getStories() {
    let all = []; try { all = JSON.parse(localStorage.getItem(STORY_KEY) || '[]'); } catch { all = []; }
    all = all.filter(story => Date.now() - story.createdAt < 24 * 60 * 60 * 1000);
    try { localStorage.setItem(STORY_KEY, JSON.stringify(all)); } catch {}
    return all;
  }
  function renderStories() {
    const list = $('storiesList'); list.replaceChildren();
    const add = document.createElement('button'); add.type = 'button'; add.className = 'story story-add'; add.innerHTML = '<span class="story-ring"><span>＋</span></span><small>Story lo</small>'; add.addEventListener('click', () => $('storyMedia').click()); list.appendChild(add);
    getStories().forEach(story => {
      const button = document.createElement('button'); button.type = 'button'; button.className = 'story';
      const ring = document.createElement('span'); ring.className = 'story-ring';
      if (story.type.startsWith('image/')) { const img = document.createElement('img'); img.src = story.data; img.alt = ''; ring.appendChild(img); }
      else { const label = document.createElement('span'); label.textContent = '▶'; ring.appendChild(label); }
      const name = document.createElement('small'); name.textContent = story.author || 'Member'; button.append(ring, name);
      button.addEventListener('click', () => openStory(story)); list.appendChild(button);
    });
  }
  function openStory(story) {
    const viewer = $('storyViewerMedia'); viewer.replaceChildren();
    const media = document.createElement(story.type.startsWith('video/') ? 'video' : 'img'); media.src = story.data; media.className = 'story-viewer-media';
    if (media.tagName === 'VIDEO') { media.controls = true; media.autoplay = true; media.playsInline = true; }
    else media.alt = 'Story'; viewer.appendChild(media);
    $('storyViewerCaption').textContent = story.caption || '';
    const hours = Math.max(1, Math.ceil((24 * 60 * 60 * 1000 - (Date.now() - story.createdAt)) / 3600000));
    $('storyViewerMeta').textContent = `${story.author} · tersisa sekitar ${hours} jam`;
    $('storyViewer').hidden = false;
  }
  $('storyMedia').addEventListener('change', e => { selectedStoryFile = e.target.files && e.target.files[0] || null; });
  $('storyForm').addEventListener('submit', e => {
    e.preventDefault(); if (!selectedStoryFile) { $('storyMedia').click(); return; }
    if (!selectedStoryFile.type.startsWith('image/') && !selectedStoryFile.type.startsWith('video/')) { alert('Pilih foto atau video.'); return; }
    if (selectedStoryFile.size > 2 * 1024 * 1024) { alert('Untuk story lokal, pilih file maksimal 2 MB agar penyimpanan browser tidak penuh.'); return; }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const stories = getStories(); stories.unshift({ id: `story-${Date.now()}`, author: userName(readUser() || {}), type: selectedStoryFile.type, data: reader.result, caption: $('storyCaption').value.trim(), createdAt: Date.now() });
        localStorage.setItem(STORY_KEY, JSON.stringify(stories)); selectedStoryFile = null; $('storyMedia').value = ''; $('storyCaption').value = ''; renderStories(); $('status').textContent = 'Story berhasil ditambahkan di browser ini.';
      } catch { alert('Penyimpanan browser penuh. Hapus beberapa story atau pilih file lebih kecil.'); }
    };
    reader.readAsDataURL(selectedStoryFile);
  });
  $('storyClose').addEventListener('click', () => { const video = $('storyViewerMedia').querySelector('video'); if (video) video.pause(); $('storyViewer').hidden = true; $('storyViewerMedia').replaceChildren(); });
  renderStories();

  const initialView = location.hash.replace('#', '');
  if (views.includes(initialView)) showView(initialView);

  $('logoutButton').addEventListener('click', async () => { const button = $('logoutButton'); if (button) button.disabled = true; try { if (window.supabaseClient?.auth) await window.supabaseClient.auth.signOut({ scope: "local" }); } catch (error) { console.error('Supabase signOut error:', error); } finally { localStorage.removeItem('token'); localStorage.removeItem('user'); location.replace('login.html?logged_out=1'); } });
  requireLogin().then(ok => { if (ok) loadPosts(); });
})();
