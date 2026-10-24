document.addEventListener("DOMContentLoaded", () => {
    const loginNav = document.getElementById("loginNav");
    const mainLoginButton = document.getElementById("mainLoginButton");
    const finalLoginButton = document.getElementById("finalLoginButton");
    const logoutButton = document.getElementById("logoutButton");

    const bookStore = document.getElementById("book-store");
    const bookGrid = document.getElementById("bookGrid");
    const bookStatus = document.getElementById("bookStatus");
    const refreshBooksButton = document.getElementById("refreshBooks");

    let allBooks = [];
    let allAuthors = [];
    let bookManager = null;
    let editingBookId = null;

    // =========================
    // LOGIN / LOGOUT
    // =========================

    function getUser() {
        try {
            return JSON.parse(localStorage.getItem("user") || "null");
        } catch (error) {
            console.error("Data user tidak valid:", error);
            return null;
        }
    }

    function getUserName(user) {
        return (
            user?.nama ||
            user?.name ||
            user?.username ||
            user?.email ||
            ""
        );
    }

    function isLoggedIn() {
        return Boolean(
            localStorage.getItem("token") &&
            getUserName(getUser())
        );
    }

    function showLoginMessage() {
        if (bookManager) {
            bookManager.style.display = "none";
        }

        allBooks = [];
        allAuthors = [];

        if (!bookGrid || !bookStatus) return;

        bookGrid.replaceChildren();

        bookStatus.textContent =
            "Login terlebih dahulu untuk melihat koleksi buku.";

        const message = document.createElement("div");
        message.className = "book-empty";

        const text = document.createElement("p");
        text.textContent =
            "Login terlebih dahulu untuk membuka koleksi buku RapliART.";

        const button = document.createElement("a");
        button.href = "login.html";
        button.className = "book-card-link";
        button.textContent = "LOGIN SEKARANG →";

        message.append(text, button);
        bookGrid.appendChild(message);
    }

    function updateLoginStatus() {
        const user = getUser();
        const loggedIn = isLoggedIn();

        if (loginNav) {
            loginNav.textContent = loggedIn
                ? `HALO, ${getUserName(user)}`
                : "LOGIN";

            loginNav.href = loggedIn ? "#home" : "login.html";
            loginNav.title = loggedIn
                ? "Kamu sudah login"
                : "Login akun";
        }

        if (mainLoginButton) {
            mainLoginButton.style.display = loggedIn ? "none" : "";
        }

        if (finalLoginButton) {
            finalLoginButton.style.display = loggedIn ? "none" : "";
        }

        if (logoutButton) {
            logoutButton.style.display = loggedIn
                ? "inline-block"
                : "none";
        }

        if (!loggedIn) {
            showLoginMessage();
        }

        return loggedIn;
    }

    if (logoutButton) {
        logoutButton.addEventListener("click", async (event) => {
            event.preventDefault();
            logoutButton.disabled = true;
            logoutButton.textContent = "LOGGING OUT...";

            try {
                // Hapus sesi Supabase (termasuk sesi Google), bukan hanya token lokal.
                if (window.supabaseClient?.auth) {
                    const { error } = await window.supabaseClient.auth.signOut({ scope: "local" });
                    if (error) console.error("Supabase signOut error:", error);
                }
            } catch (error) {
                console.error("Logout error:", error);
            } finally {
                localStorage.removeItem("token");
                localStorage.removeItem("user");
                updateLoginStatus();
                showLoginMessage();
                logoutButton.disabled = false;
                logoutButton.textContent = "LOGOUT";
                if (bookStore) {
                    bookStore.scrollIntoView({ behavior: "smooth" });
                }
            }
        });
    }

    // =========================
    // ANIMASI HERO
    // =========================

    if (window.gsap) {
        if (window.ScrollTrigger) {
            gsap.registerPlugin(ScrollTrigger);
        }

        gsap.to(".hero-label", {
            opacity: 1,
            duration: 1,
            delay: 0.3
        });

        gsap.to(".hero-title .word", {
            y: "0%",
            duration: 1.2,
            stagger: 0.2,
            ease: "power4.out",
            delay: 0.2
        });

        gsap.to(".hero-bottom", {
            opacity: 1,
            duration: 1,
            delay: 0.9
        });
    }

    // =========================
    // SMOOTH SCROLL
    // =========================

    if (window.Lenis) {
        const lenis = new Lenis({
            duration: 1.05,
            smoothWheel: true,
            wheelMultiplier: 0.9
        });

        function animateScroll(time) {
            lenis.raf(time);
            requestAnimationFrame(animateScroll);
        }

        requestAnimationFrame(animateScroll);

        if (window.ScrollTrigger) {
            lenis.on("scroll", ScrollTrigger.update);
        }
    }

    // =========================
    // NAMA PENULIS
    // =========================

    function getAuthorName(book) {
        const author = allAuthors.find(
            (item) => String(item.id) === String(book.author_id)
        );

        if (author) {
            return (
                author.nama ||
                author.name ||
                author.nama_author ||
                author.full_name ||
                "Penulis"
            );
        }

        if (typeof book.author === "string") {
            return book.author;
        }

        if (book.author && typeof book.author === "object") {
            return book.author.nama || book.author.name || "Penulis";
        }

        return book.nama_author || "Penulis tidak diketahui";
    }

    // =========================
    // DETAIL BUKU
    // =========================

    function showBookDetail(book) {
        document.getElementById("bookDetailModal")?.remove();

        const modal = document.createElement("div");
        modal.id = "bookDetailModal";
        modal.className = "book-detail-modal";

        const panel = document.createElement("div");
        panel.className = "book-detail-panel";

        const close = document.createElement("button");
        close.className = "book-detail-close";
        close.type = "button";
        close.textContent = "×";
        close.setAttribute("aria-label", "Tutup detail buku");

        close.addEventListener("click", () => modal.remove());

        const label = document.createElement("p");
        label.className = "eyebrow";
        label.textContent = "RAPLIART BOOK COLLECTION";

        const title = document.createElement("h2");
        title.textContent =
            book.judul || book.title || "Buku tanpa judul";

        const author = document.createElement("p");
        author.className = "book-detail-author";
        author.textContent = `PENULIS — ${getAuthorName(book)}`;

        const year = document.createElement("p");
        year.className = "book-detail-year";
        year.textContent =
            `TAHUN TERBIT — ${book.tahun_terbit ?? "Belum tersedia"}`;

        const description = document.createElement("p");
        description.className = "book-detail-description";
        description.textContent =
            book.description ||
            book.deskripsi ||
            "Belum ada deskripsi buku.";

        panel.append(
            close,
            label,
            title,
            author,
            year,
            description
        );

        modal.appendChild(panel);

        modal.addEventListener("click", (event) => {
            if (event.target === modal) {
                modal.remove();
            }
        });

        document.body.appendChild(modal);
        close.focus();

        function closeWithEscape(event) {
            if (event.key === "Escape") {
                modal.remove();
                document.removeEventListener(
                    "keydown",
                    closeWithEscape
                );
            }
        }

        document.addEventListener("keydown", closeWithEscape);
    }

    // =========================
    // STYLE CRUD
    // =========================

    function addBookCrudStyles() {
        if (document.getElementById("bookCrudStyles")) return;

        const style = document.createElement("style");
        style.id = "bookCrudStyles";

        style.textContent = `
            .book-crud-panel {
                margin: 24px 0 30px;
                padding: 22px;
                border: 1px solid rgba(255,255,255,.16);
                border-radius: 16px;
                background: rgba(12,12,12,.72);
                color: #f5f5f5;
                backdrop-filter: blur(10px);
            }

            .book-crud-heading {
                margin: 0 0 6px;
                font-size: 1.05rem;
                letter-spacing: .08em;
            }

            .book-crud-help {
                margin: 0 0 18px;
                opacity: .68;
                font-size: .88rem;
            }

            .book-crud-form {
                display: grid;
                grid-template-columns: repeat(2, minmax(0, 1fr));
                gap: 12px;
            }

            .book-crud-field {
                display: flex;
                flex-direction: column;
                gap: 7px;
                min-width: 0;
            }

            .book-crud-field.book-crud-wide {
                grid-column: 1 / -1;
            }

            .book-crud-field label {
                font-size: .75rem;
                letter-spacing: .08em;
                opacity: .8;
            }

            .book-crud-field input,
            .book-crud-field select,
            .book-crud-field textarea {
                box-sizing: border-box;
                width: 100%;
                padding: 12px 13px;
                color: #f5f5f5;
                background: rgba(255,255,255,.06);
                border: 1px solid rgba(255,255,255,.2);
                border-radius: 8px;
                font: inherit;
                outline: none;
            }

            .book-crud-field select option {
                color: #111;
            }

            .book-crud-field textarea {
                min-height: 90px;
                resize: vertical;
            }

            .book-crud-actions,
            .book-card-actions {
                display: flex;
                flex-wrap: wrap;
                gap: 8px;
                margin-top: 14px;
            }

            .book-crud-button,
            .book-card-actions button {
                padding: 10px 13px;
                border: 1px solid rgba(255,255,255,.3);
                border-radius: 8px;
                background: transparent;
                color: inherit;
                cursor: pointer;
                font: inherit;
                font-size: .78rem;
                letter-spacing: .04em;
            }

            .book-crud-button-primary {
                background: #f3f3f3;
                color: #111;
                border-color: #f3f3f3;
            }

            .book-crud-button:disabled,
            .book-card-actions button:disabled {
                opacity: .5;
                cursor: wait;
            }

            .book-crud-status {
                min-height: 1.3em;
                margin: 12px 0 0;
                font-size: .86rem;
                opacity: .85;
            }

            .book-card-actions button:hover,
            .book-crud-button:hover {
                opacity: .78;
            }

            @media (max-width: 620px) {
                .book-crud-panel {
                    padding: 15px;
                }

                .book-crud-form {
                    grid-template-columns: 1fr;
                }

                .book-crud-field.book-crud-wide {
                    grid-column: auto;
                }
            }
        `;

        document.head.appendChild(style);
    }

    // =========================
    // PILIH PENULIS
    // =========================

    function updateAuthorOptions(selectedId = "") {
        if (!bookManager) return;

        const select = bookManager.querySelector("#bookCrudAuthor");
        const authorIdInput =
            bookManager.querySelector("#bookCrudAuthorId");

        if (!select || !authorIdInput) return;

        select.replaceChildren();

        const placeholder = document.createElement("option");
        placeholder.value = "";
        placeholder.textContent = allAuthors.length
            ? "Pilih penulis"
            : "Data penulis belum tersedia";

        select.appendChild(placeholder);

        allAuthors.forEach((author) => {
            const option = document.createElement("option");

            option.value = author.id;
            option.textContent =
                author.nama ||
                author.name ||
                author.nama_author ||
                author.full_name ||
                `Penulis #${author.id}`;

            select.appendChild(option);
        });

        if (allAuthors.length) {
            select.hidden = false;
            select.required = true;

            authorIdInput.hidden = true;
            authorIdInput.required = false;

            select.value = selectedId == null
                ? ""
                : String(selectedId);
        } else {
            select.hidden = true;
            select.required = false;

            authorIdInput.hidden = false;
            authorIdInput.required = true;

            authorIdInput.value = selectedId == null
                ? ""
                : String(selectedId);
        }
    }

    // =========================
    // FORM KELOLA BUKU
    // =========================

    function createBookManager() {
        if (!bookStore || !bookGrid) return null;

        if (bookManager) {
            bookManager.style.display = isLoggedIn() ? "block" : "none";
            updateAuthorOptions();
            return bookManager;
        }

        addBookCrudStyles();

        const panel = document.createElement("section");
        panel.className = "book-crud-panel";
        panel.id = "bookCrudPanel";

        const heading = document.createElement("h3");
        heading.className = "book-crud-heading";
        heading.id = "bookCrudHeading";
        heading.textContent = "KELOLA KOLEKSI BUKU";

        const help = document.createElement("p");
        help.className = "book-crud-help";
        help.textContent =
            "Tambah buku baru, atau pilih Edit/Hapus pada kartu buku yang tersedia.";

        const form = document.createElement("form");
        form.id = "bookCrudForm";
        form.className = "book-crud-form";

        function makeField(labelText, id, type, wide = false) {
            const wrap = document.createElement("div");

            wrap.className = `book-crud-field${
                wide ? " book-crud-wide" : ""
            }`;

            const label = document.createElement("label");
            label.htmlFor = id;
            label.textContent = labelText;

            const input = type === "textarea"
                ? document.createElement("textarea")
                : document.createElement("input");

            if (type !== "textarea") {
                input.type = type;
            }

            input.id = id;
            input.name = id;

            wrap.append(label, input);

            return { wrap, input };
        }

        // Judul buku
        const titleField = makeField(
            "JUDUL BUKU *",
            "bookCrudTitle",
            "text"
        );

        titleField.input.required = true;
        titleField.input.maxLength = 200;
        titleField.input.placeholder = "Masukkan judul buku";

        // Penulis buku
        const authorField = document.createElement("div");
        authorField.className = "book-crud-field";

        const authorLabel = document.createElement("label");
        authorLabel.htmlFor = "bookCrudAuthor";
        authorLabel.textContent = "PENULIS *";

        const authorSelect = document.createElement("select");
        authorSelect.id = "bookCrudAuthor";

        const authorIdInput = document.createElement("input");
        authorIdInput.id = "bookCrudAuthorId";
        authorIdInput.type = "number";
        authorIdInput.min = "1";
        authorIdInput.step = "1";
        authorIdInput.placeholder = "Isi author_id dari database";

        authorField.append(
            authorLabel,
            authorSelect,
            authorIdInput
        );

        // Tahun terbit
        const yearField = makeField(
            "TAHUN TERBIT",
            "bookCrudYear",
            "number"
        );

        yearField.input.min = "0";
        yearField.input.max = "9999";
        yearField.input.placeholder = "Contoh: 2026";

        // Deskripsi
        const descriptionField = makeField(
            "DESKRIPSI",
            "bookCrudDescription",
            "textarea",
            true
        );

        descriptionField.input.placeholder =
            "Tulis deskripsi singkat buku";

        form.append(
            titleField.wrap,
            authorField,
            yearField.wrap,
            descriptionField.wrap
        );

        // Tombol form
        const actions = document.createElement("div");
        actions.className = "book-crud-actions book-crud-wide";

        const submitButton = document.createElement("button");
        submitButton.type = "submit";
        submitButton.id = "bookCrudSubmit";
        submitButton.className =
            "book-crud-button book-crud-button-primary";
        submitButton.textContent = "TAMBAH BUKU +";

        const cancelButton = document.createElement("button");
        cancelButton.type = "button";
        cancelButton.id = "bookCrudCancel";
        cancelButton.className = "book-crud-button";
        cancelButton.textContent = "BATAL EDIT";
        cancelButton.hidden = true;

        actions.append(submitButton, cancelButton);
        form.appendChild(actions);

        // Pesan status
        const status = document.createElement("p");
        status.className = "book-crud-status";
        status.id = "bookCrudStatus";
        status.setAttribute("role", "status");
        status.setAttribute("aria-live", "polite");

        panel.append(heading, help, form, status);

        // Letakkan form sebelum daftar buku.
        bookGrid.parentElement.insertBefore(panel, bookGrid);

        bookManager = panel;

        updateAuthorOptions();

        cancelButton.addEventListener("click", resetBookForm);
        form.addEventListener("submit", saveBook);

        return panel;
    }

    function setCrudStatus(message, isError = false) {
        if (!bookManager) return;

        const status = bookManager.querySelector("#bookCrudStatus");

        if (status) {
            status.textContent = message;
            status.style.color = isError ? "#ff8d8d" : "";
        }
    }

    function resetBookForm() {
        if (!bookManager) return;

        bookManager.querySelector("#bookCrudForm")?.reset();

        editingBookId = null;

        bookManager.querySelector("#bookCrudHeading").textContent =
            "KELOLA KOLEKSI BUKU";

        bookManager.querySelector("#bookCrudSubmit").textContent =
            "TAMBAH BUKU +";

        bookManager.querySelector("#bookCrudCancel").hidden = true;

        updateAuthorOptions();
        setCrudStatus("");
    }

    // =========================
    // EDIT BUKU
    // =========================

    function editBook(book) {
        if (book.id == null) {
            alert("Buku ini tidak memiliki ID, jadi tidak bisa diedit.");
            return;
        }

        createBookManager();

        editingBookId = book.id;

        bookManager.querySelector("#bookCrudTitle").value =
            book.judul || book.title || "";

        bookManager.querySelector("#bookCrudYear").value =
            book.tahun_terbit ?? "";

        bookManager.querySelector("#bookCrudDescription").value =
            book.description || book.deskripsi || "";

        updateAuthorOptions(book.author_id);

        bookManager.querySelector("#bookCrudHeading").textContent =
            "EDIT DATA BUKU";

        bookManager.querySelector("#bookCrudSubmit").textContent =
            "SIMPAN PERUBAHAN";

        bookManager.querySelector("#bookCrudCancel").hidden = false;

        setCrudStatus(`Mengedit buku ID ${book.id}.`);

        bookManager.scrollIntoView({
            behavior: "smooth",
            block: "center"
        });

        bookManager.querySelector("#bookCrudTitle").focus();
    }

    // =========================
    // REQUEST KE BACKEND
    // =========================

    async function sendBookRequest(url, options = {}) {
        const headers = {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
            ...(options.headers || {})
        };

        if (options.body && !headers["Content-Type"]) {
            headers["Content-Type"] = "application/json";
        }

        const response = await fetch(url, {
            ...options,
            headers
        });

        const text = await response.text();

        let data = {};

        if (text) {
            try {
                data = JSON.parse(text);
            } catch {
                data = { pesan: text };
            }
        }

        if (response.status === 401 || response.status === 403) {
            localStorage.removeItem("token");
            localStorage.removeItem("user");

            updateLoginStatus();

            throw new Error(
                "Sesi login berakhir. Silakan login kembali."
            );
        }

        if (!response.ok) {
            throw new Error(
                data.pesan ||
                data.message ||
                data.error ||
                `Permintaan gagal (${response.status}).`
            );
        }

        return data;
    }

    // =========================
    // CREATE + UPDATE BUKU
    // =========================

    async function saveBook(event) {
        event.preventDefault();

        if (!isLoggedIn()) {
            showLoginMessage();
            return;
        }

        const titleInput =
            bookManager.querySelector("#bookCrudTitle");

        const authorSelect =
            bookManager.querySelector("#bookCrudAuthor");

        const authorIdInput =
            bookManager.querySelector("#bookCrudAuthorId");

        const yearInput =
            bookManager.querySelector("#bookCrudYear");

        const descriptionInput =
            bookManager.querySelector("#bookCrudDescription");

        const submitButton =
            bookManager.querySelector("#bookCrudSubmit");

        const authorId = allAuthors.length
            ? authorSelect.value
            : authorIdInput.value;

        if (!titleInput.value.trim()) {
            setCrudStatus("Judul buku wajib diisi.", true);
            titleInput.focus();
            return;
        }

        if (!authorId) {
            setCrudStatus(
                allAuthors.length
                    ? "Pilih penulis terlebih dahulu."
                    : "Isi author_id yang ada di tabel authors.",
                true
            );
            return;
        }

        const payload = {
            judul: titleInput.value.trim(),

            author_id: /^\d+$/.test(String(authorId))
                ? Number(authorId)
                : authorId,

            description: descriptionInput.value.trim() || null,

            tahun_terbit: yearInput.value
                ? Number(yearInput.value)
                : null
        };

        const isEditing = editingBookId !== null;

        const endpoint = isEditing
            ? `/books/${encodeURIComponent(editingBookId)}`
            : "/books";

        const method = isEditing ? "PUT" : "POST";

        submitButton.disabled = true;

        setCrudStatus(
            isEditing
                ? "Menyimpan perubahan buku..."
                : "Menambahkan buku..."
        );

        try {
            await sendBookRequest(endpoint, {
                method,
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(payload)
            });

            resetBookForm();

            await loadBooks();

            setCrudStatus(
                isEditing
                    ? "Perubahan buku berhasil disimpan."
                    : "Buku berhasil ditambahkan."
            );
        } catch (error) {
            console.error("Gagal menyimpan buku:", error);

            setCrudStatus(
                error.message || "Gagal menyimpan data buku.",
                true
            );
        } finally {
            if (submitButton.isConnected) {
                submitButton.disabled = false;
            }
        }
    }

    // =========================
    // DELETE BUKU
    // =========================

    async function deleteBook(book) {
        if (book.id == null) {
            alert("Buku ini tidak memiliki ID, jadi tidak bisa dihapus.");
            return;
        }

        const title = book.judul || book.title || `ID ${book.id}`;

        if (!window.confirm(`Yakin ingin menghapus buku “${title}”?`)) {
            return;
        }

        setCrudStatus(`Menghapus buku ${title}...`);

        try {
            await sendBookRequest(
                `/books/${encodeURIComponent(book.id)}`,
                { method: "DELETE" }
            );

            if (String(editingBookId) === String(book.id)) {
                resetBookForm();
            }

            await loadBooks();

            setCrudStatus(`Buku “${title}” berhasil dihapus.`);
        } catch (error) {
            console.error("Gagal menghapus buku:", error);

            setCrudStatus(
                error.message || "Gagal menghapus buku.",
                true
            );
        }
    }

    // =========================
    // TAMPILKAN BUKU
    // =========================

    function renderBooks(books) {
        if (!bookGrid || !bookStatus) return;

        bookGrid.replaceChildren();

        if (!isLoggedIn()) {
            showLoginMessage();
            return;
        }

        createBookManager();

        if (!books.length) {
            bookStatus.textContent = "Belum ada buku dalam koleksi.";

            const message = document.createElement("p");
            message.className = "book-empty";
            message.textContent =
                "Buku belum tersedia. Tambahkan buku melalui formulir di atas.";

            bookGrid.appendChild(message);
            return;
        }

        bookStatus.textContent = `${books.length} buku ditemukan.`;

        books.forEach((book, index) => {
            const card = document.createElement("article");
            card.className = "book-card";

            // Sampul buku
            const cover = document.createElement("div");
            cover.className = "book-cover";

            const coverLabel = document.createElement("span");
            coverLabel.className = "book-cover-label";
            coverLabel.textContent = "RAPLIART";

            const coverNumber = document.createElement("span");
            coverNumber.className = "book-card-number";
            coverNumber.textContent =
                `BOOK ${String(index + 1).padStart(2, "0")}`;

            cover.append(coverLabel, coverNumber);

            // Isi kartu
            const content = document.createElement("div");
            content.className = "book-card-content";

            const title = document.createElement("h3");
            title.textContent =
                book.judul || book.title || "Buku tanpa judul";

            const author = document.createElement("p");
            author.className = "book-author";
            author.textContent = `PENULIS — ${getAuthorName(book)}`;

            const description = document.createElement("p");
            description.className = "book-description";
            description.textContent =
                book.description ||
                book.deskripsi ||
                "Belum ada deskripsi buku.";

            // Tombol detail
            const detailButton = document.createElement("button");
            detailButton.type = "button";
            detailButton.className = "book-card-link";
            detailButton.textContent = "LIHAT DETAIL ↗";

            detailButton.addEventListener("click", () => {
                showBookDetail(book);
            });

            // Tombol Edit dan Hapus
            const cardActions = document.createElement("div");
            cardActions.className = "book-card-actions";

            const editButton = document.createElement("button");
            editButton.type = "button";
            editButton.textContent = "EDIT";

            editButton.addEventListener("click", () => {
                editBook(book);
            });

            const deleteButton = document.createElement("button");
            deleteButton.type = "button";
            deleteButton.textContent = "HAPUS";

            deleteButton.addEventListener("click", () => {
                deleteBook(book);
            });

            cardActions.append(editButton, deleteButton);

            content.append(
                title,
                author,
                description,
                detailButton,
                cardActions
            );

            card.append(cover, content);
            bookGrid.appendChild(card);
        });

        if (window.gsap && window.ScrollTrigger) {
            gsap.from(bookGrid.querySelectorAll(".book-card"), {
                y: 30,
                opacity: 0,
                duration: 0.6,
                stagger: 0.12,
                ease: "power2.out",
                scrollTrigger: {
                    trigger: bookGrid,
                    start: "top 90%"
                }
            });
        }
    }

    // =========================
    // AMBIL DATA BUKU + PENULIS
    // =========================

    async function loadBooks() {
        if (!isLoggedIn()) {
            showLoginMessage();
            updateLoginStatus();
            return;
        }

        if (!bookGrid || !bookStatus) return;

        const token = localStorage.getItem("token");

        bookStatus.textContent = "Mengambil data buku...";
        bookGrid.replaceChildren();

        // Form tetap tersedia saat koleksi masih kosong.
        createBookManager();

        try {
            const booksResponse = await fetch("/books", {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            if (
                booksResponse.status === 401 ||
                booksResponse.status === 403
            ) {
                localStorage.removeItem("token");
                localStorage.removeItem("user");

                updateLoginStatus();
                return;
            }

            if (!booksResponse.ok) {
                throw new Error(
                    `Endpoint /books merespons ${booksResponse.status}`
                );
            }

            const booksData = await booksResponse.json();

            allBooks = Array.isArray(booksData)
                ? booksData
                : Array.isArray(booksData.data)
                    ? booksData.data
                    : [];

            // Ambil daftar penulis
            try {
                const authorsResponse = await fetch("/authors", {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                });

                if (authorsResponse.ok) {
                    const authorsData = await authorsResponse.json();

                    allAuthors = Array.isArray(authorsData)
                        ? authorsData
                        : Array.isArray(authorsData.data)
                            ? authorsData.data
                            : [];
                } else {
                    console.warn(
                        `Endpoint /authors merespons ${authorsResponse.status}`
                    );

                    allAuthors = [];
                }
            } catch (authorError) {
                console.warn(
                    "Data penulis gagal dimuat:",
                    authorError
                );

                allAuthors = [];
            }

            renderBooks(allBooks);
        } catch (error) {
            console.error("Gagal mengambil buku:", error);

            bookStatus.textContent =
                "Buku gagal dimuat. Periksa endpoint /books dan server Express.";

            const message = document.createElement("div");
            message.className = "book-empty";

            const text = document.createElement("p");
            text.textContent = error.message;

            const retryButton = document.createElement("button");
            retryButton.type = "button";
            retryButton.className = "book-card-link";
            retryButton.textContent = "COBA LAGI ↻";

            retryButton.addEventListener("click", loadBooks);

            message.append(text, retryButton);
            bookGrid.replaceChildren(message);
        }
    }

    // =========================
    // REFRESH BUKU
    // =========================

    if (refreshBooksButton) {
        refreshBooksButton.addEventListener("click", async (event) => {
            event.preventDefault();

            if (!isLoggedIn()) {
                showLoginMessage();
                return;
            }

            await loadBooks();
        });
    }

    // =========================
    // PROTEKSI COMMUNITY & SETTINGS
    // =========================

    document.querySelectorAll(".protected-link").forEach((link) => {
        link.addEventListener("click", (event) => {
            if (!localStorage.getItem("token")) {
                event.preventDefault();

                alert(
                    "Login dulu min untuk mengakses halaman ini!"
                );

                window.location.href = "login.html";
            }
        });
    });

    // =========================
    // MULAI
    // =========================

    if (updateLoginStatus()) {
        loadBooks();
    } else {
        showLoginMessage();
    }
});