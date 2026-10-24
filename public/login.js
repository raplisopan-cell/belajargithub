(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  let mode = 'login';
  let busy = false;
  let supabaseClient = null;
  const copy = {
    login: { title: 'Selamat datang.', subtitle: 'Masuk untuk melanjutkan ke ruang kreatif lo.', submit: 'MASUK KE RAPLIART', switch: 'Belum punya akun?', switchButton: 'Buat akun' },
    register: { title: 'Mulai perjalanan lo.', subtitle: 'Buat akun dan jadi bagian dari RAPLIART.', submit: 'BUAT AKUN SEKARANG', switch: 'Sudah punya akun?', switchButton: 'Masuk' },
    forgot: { title: 'Pulihkan akun.', subtitle: 'Kami akan mengirim link pemulihan ke email lo.', submit: 'KIRIM LINK RESET', switch: 'Ingat kata sandi?', switchButton: 'Kembali masuk' },
    reset: { title: 'Buat password baru.', subtitle: 'Gunakan kata sandi baru untuk mengamankan akun lo.', submit: 'SIMPAN PASSWORD BARU', switch: 'Sudah ingat password?', switchButton: 'Kembali masuk' }
  };
  function message(text, kind = 'error') {
    const el = $('authMessage'); el.textContent = text; el.className = `auth-message visible ${kind}`;
  }
  function clearMessage() { $('authMessage').textContent = ''; $('authMessage').className = 'auth-message'; }
  function initSupabase() {
    const url = window.RAPLIART_SUPABASE_URL;
    const key = window.RAPLIART_SUPABASE_ANON_KEY;
    if (!window.supabase?.createClient || !url || !key || url.includes('YOUR-PROJECT') || key.includes('YOUR_SUPABASE')) return null;
    try { return window.supabase.createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } }); }
    catch (e) { console.error('Supabase config error', e); return null; }
  }
  function setBusy(value) {
    busy = value; $('submitButton').disabled = value; $('googleButton').disabled = value;
    $('submitButton').querySelector('span').textContent = value ? 'MEMPROSES...' : copy[mode].submit;
  }
  function setMode(next) {
    mode = next; const c = copy[next];
    $('authTitle').textContent = c.title; $('authSubtitle').textContent = c.subtitle;
    $('nameField').hidden = next !== 'register';
    $('confirmField').hidden = next !== 'register';
    $('resetConfirmField').hidden = next !== 'reset';
    $('passwordField').hidden = next === 'forgot' || next === 'reset';
    $('forgotButton').hidden = next !== 'login';
    $('password').required = next === 'login' || next === 'register';
    $('confirmPassword').required = next === 'register';
    $('resetPassword').required = next === 'reset';
    $('password').autocomplete = next === 'register' ? 'new-password' : 'current-password';
    $('loginTab').classList.toggle('active', next === 'login');
    $('registerTab').classList.toggle('active', next === 'register');
    $('loginTab').setAttribute('aria-selected', String(next === 'login'));
    $('registerTab').setAttribute('aria-selected', String(next === 'register'));
    $('loginTab').hidden = next === 'forgot' || next === 'reset';
    $('registerTab').hidden = next === 'forgot' || next === 'reset';
    $('submitButton').querySelector('span').textContent = c.submit;
    $('switchCopy').firstChild.textContent = c.switch + ' ';
    $('switchMode').textContent = c.switchButton;
    $('googleButton').hidden = next === 'forgot' || next === 'reset';
    clearMessage();
  }
  function persistSession(session, userOverride) {
    if (!session?.access_token) return false;
    localStorage.setItem('token', session.access_token);
    const u = userOverride || session.user;
    if (u) localStorage.setItem('user', JSON.stringify({ id: u.id, email: u.email, name: u.user_metadata?.display_name || u.user_metadata?.full_name || u.email }));
    return true;
  }
  async function goToMemberArea() {
    const { data: { session } } = await supabaseClient.auth.getSession();
    if (session) persistSession(session);
    location.replace('community.html');
  }
  $('loginTab').addEventListener('click', () => setMode('login'));
  $('registerTab').addEventListener('click', () => setMode('register'));
  $('switchMode').addEventListener('click', () => setMode(mode === 'register' ? 'login' : 'login'));
  $('forgotButton').addEventListener('click', () => setMode('forgot'));
  $('togglePassword').addEventListener('click', () => {
    const input = $('password'); const showing = input.type === 'text'; input.type = showing ? 'password' : 'text';
    $('togglePassword').textContent = showing ? 'LIHAT' : 'SEMBUNYIKAN';
    $('togglePassword').setAttribute('aria-label', showing ? 'Tampilkan kata sandi' : 'Sembunyikan kata sandi');
  });
  $('authForm').addEventListener('submit', async event => {
    event.preventDefault(); if (busy) return; clearMessage();
    if (!supabaseClient) return message('Autentikasi belum dikonfigurasi. Isi supabase-config.js dengan Project URL dan anon/public key Supabase terlebih dahulu.');
    const email = $('email').value.trim(); const password = $('password').value; const name = $('name').value.trim();
    if (!email) return message('Masukkan alamat email yang valid.');
    if ((mode === 'login' || mode === 'register') && password.length < 8) return message('Kata sandi minimal 8 karakter.');
    if (mode === 'register' && password !== $('confirmPassword').value) return message('Konfirmasi kata sandi belum cocok.');
    if (mode === 'reset' && $('resetPassword').value.length < 8) return message('Kata sandi baru minimal 8 karakter.');
    setBusy(true);
    try {
      if (mode === 'login') {
        const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });
        if (error) throw error;
        persistSession(data.session, data.user); location.replace('community.html');
      } else if (mode === 'register') {
        const { data, error } = await supabaseClient.auth.signUp({ email, password, options: { data: { display_name: name || email.split('@')[0] }, emailRedirectTo: location.href.split('?')[0] } });
        if (error) throw error;
        if (data.session) { persistSession(data.session, data.user); location.replace('community.html'); }
        else { setMode('login'); $('email').value = email; message('Pendaftaran berhasil dikirim. Cek email untuk verifikasi akun sebelum masuk.', 'success'); }
      } else if (mode === 'forgot') {
        const redirectTo = location.href.split('?')[0] + '?mode=reset';
        const { error } = await supabaseClient.auth.resetPasswordForEmail(email, { redirectTo });
        if (error) throw error;
        message('Jika email terdaftar, link reset sudah dikirim. Cek inbox dan folder spam.', 'success');
      } else if (mode === 'reset') {
        const { error } = await supabaseClient.auth.updateUser({ password: $('resetPassword').value });
        if (error) throw error;
        setMode('login'); message('Password berhasil diperbarui. Sekarang lo bisa login dengan password baru.', 'success');
      }
    } catch (error) {
      message(error?.message || 'Terjadi kesalahan. Coba lagi.');
    } finally { setBusy(false); }
  });
  $('googleButton').addEventListener('click', async () => {
    if (!supabaseClient) return message('Login Google belum dikonfigurasi. Isi supabase-config.js dan aktifkan Google Provider di Supabase.');
    setBusy(true);
    try {
      const { error } = await supabaseClient.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.href.split('?')[0] } });
      if (error) throw error;
    } catch (error) { message(error?.message || 'Login Google gagal.'); setBusy(false); }
  });
  function playIntro() {
    const overlay = $('introOverlay');
    if (!overlay) return;

    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      overlay.remove();
      return;
    }

    document.body.classList.add('intro-playing');

    // Keep Lenis off unless the page actually needs scrolling.
    // No blur filters, no parallax, and no permanent animation loops.
    const startLenisIfNeeded = () => {
      const needsScroll = document.documentElement.scrollHeight > window.innerHeight + 8;
      if (!needsScroll || !window.Lenis || window.rapliartLenis) return;
      try {
        const lenis = new Lenis({
          duration: 0.75,
          smoothWheel: true,
          wheelMultiplier: 0.8,
          touchMultiplier: 1,
          syncTouch: false
        });
        window.rapliartLenis = lenis;
        if (window.gsap) {
          const tick = time => lenis.raf(time * 1000);
          gsap.ticker.add(tick);
          gsap.ticker.lagSmoothing(1000, 16);
          lenis.on('destroy', () => gsap.ticker.remove(tick));
        } else {
          let rafId = 0;
          const raf = time => {
            lenis.raf(time);
            rafId = requestAnimationFrame(raf);
          };
          rafId = requestAnimationFrame(raf);
          window.addEventListener('pagehide', () => {
            cancelAnimationFrame(rafId);
            lenis.destroy();
          }, { once: true });
        }
      } catch (_) {
        // Smooth scrolling is progressive enhancement; the page remains usable.
      }
    };

    const finish = () => {
      overlay.remove();
      document.body.classList.remove('intro-playing');
      startLenisIfNeeded();
    };

    if (!window.gsap) {
      window.setTimeout(finish, 950);
      return;
    }

    const symbol = overlay.querySelector('.intro-symbol');
    const kicker = overlay.querySelector('.intro-kicker');
    const wordmark = overlay.querySelector('.intro-wordmark');
    const rule = overlay.querySelector('.intro-rule i');
    const caption = overlay.querySelector('.intro-caption');
    const counter = $('introCounter');
    const count = { value: 0 };

    gsap.set([symbol, kicker, wordmark, caption], { y: 14, opacity: 0 });
    gsap.set(rule, { scaleX: 0, transformOrigin: 'left center' });

    const timeline = gsap.timeline({
      defaults: { ease: 'power2.out' },
      onComplete: () => gsap.to(overlay, {
        opacity: 0,
        duration: 0.35,
        ease: 'power1.out',
        onComplete: finish
      })
    });

    timeline
      .to(symbol, { y: 0, opacity: 1, duration: 0.35 })
      .to(kicker, { y: 0, opacity: 1, duration: 0.28 }, '-=0.15')
      .to(wordmark, { y: 0, opacity: 1, duration: 0.48, ease: 'power3.out' }, '-=0.08')
      .to(rule, { scaleX: 1, duration: 0.38 }, '-=0.16')
      .to(caption, { y: 0, opacity: 1, duration: 0.25 }, '-=0.14')
      .to(count, {
        value: 100,
        duration: 0.8,
        ease: 'none',
        onUpdate: () => {
          if (counter) counter.textContent = String(Math.round(count.value)).padStart(2, '0');
        }
      }, 0.1)
      .to({}, { duration: 0.28 });
  }

  supabaseClient = initSupabase();
  setMode('login');
  const params = new URLSearchParams(location.search);
  if (params.get('mode') === 'reset' || location.hash.includes('type=recovery')) setMode('reset');
  if (params.has('error') || params.has('error_description')) message(params.get('error_description') || params.get('error') || 'Login tidak berhasil. Coba lagi.');
  if (supabaseClient) {
    const loggedOut = params.get('logged_out') === '1';
    // Logout links back with ?logged_out=1. Explicitly clear any leftover
    // Supabase session before allowing the login page to redirect members.
    if (loggedOut) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      supabaseClient.auth.signOut({ scope: 'local' }).catch(error => {
        console.warn('Could not clear leftover Supabase session:', error);
      });
      history.replaceState(null, '', location.pathname);
    }
    supabaseClient.auth.getSession().then(async ({ data }) => {
      const { data: latest } = await supabaseClient.auth.getSession();
      if (!loggedOut && latest.session) {
        persistSession(latest.session);
        if (params.get('mode') !== 'reset' && !location.hash.includes('type=recovery')) location.replace('community.html');
      }
    }).catch(error => console.error('Supabase getSession error:', error));
    supabaseClient.auth.onAuthStateChange((event, session) => {
      if (session) persistSession(session);
      if (event === 'PASSWORD_RECOVERY') setMode('reset');
    });
  }
  playIntro();
})();
