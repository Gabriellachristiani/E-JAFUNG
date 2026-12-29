(() => {
  "use strict";
  const el = id => document.getElementById(id);
  const dialog = document.querySelector("dialog");
  const {url, publishableKey} = window.chatConfig;
  const configured = /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url) &&
    /^sb_publishable_[\w-]+$/.test(publishableKey);
  const offline = "TAMFUNG belum terhubung. Anda bisa menyiapkan pertanyaan di sini tanpa mengirimnya.";
  const errors = {
    400:"Periksa pertanyaan dan lampiran.",
    401:"Sesi berakhir. Masuk kembali untuk melanjutkan.",
    403:"Akses ditolak. Periksa konfirmasi email dan alamat portal.",
    409:"Riwayat berubah. Buka kembali percakapan sebelum mengirim.",
    422:"Jawaban belum lengkap. Coba persempit pertanyaan atau ringkas lampiran.",
    429:"Batas 20 permintaan per jam tercapai. Coba lagi pada jam berikutnya.",
    502:"Model gagal memberi jawaban. Coba lagi atau hubungi pengelola.",
    503:"Layanan belum siap atau sedang sibuk. Coba lagi nanti.",
    504:"Waktu tunggu habis. Periksa riwayat sebelum mencoba lagi."
  };
  let session = null;
  let active = null;
  let position = 1;
  let busy = false;
  let threads = [];

  function notice(text, error = false) {
    el("status").textContent = text;
    el("status").classList.toggle("error", error);
  }

  function sync() {
    el("login").hidden = !configured || !!session;
    el("logout").hidden = !session;
    el("remove").hidden = !active;
    el("send").disabled = busy || !configured || !el("question").value.trim() || position > 100;
    el("attach").disabled = busy || !configured;
    el("question").readOnly = busy;
    for (const node of document.querySelectorAll("#threads button,#ideas button,#fresh,#remove,#detach,#logout,#submitLogin,#login")) {
      node.disabled = busy;
    }
  }

  function sidebar(open) {
    el("side").classList.toggle("open", open);
    el("overlay").hidden = !open;
    el("menu").setAttribute("aria-expanded", String(open));
    document.querySelector("main").inert = open;
    if (open) el("fresh").focus();
  }
  el("menu").onclick = () => sidebar(true);
  el("overlay").onclick = () => sidebar(false);
  const embedded = window.parent !== window && new URLSearchParams(location.search).get("panel") === "1";
  function closePanel(hash = "") {
    parent.postMessage({type:"tamfung-close", hash}, location.origin === "null" ? "*" : location.origin);
  }
  if (embedded) {
    document.body.classList.add("embedded");
    for (const link of document.querySelectorAll("#side a")) {
      link.onclick = event => {
        event.preventDefault();
        closePanel(link.hash);
      };
    }
    window.addEventListener("message", event => {
      if (event.source !== parent || event.origin !== location.origin || event.data !== "tamfung-closed") return;
      dialog.close();
      sidebar(false);
    });
  }
  window.addEventListener("resize", () => { if (window.innerWidth > 760) sidebar(false); });
  document.addEventListener("keydown", event => {
    if (event.key !== "Escape" || dialog.open) return;
    if (!el("overlay").hidden) {
      event.preventDefault();
      sidebar(false);
      el("menu").focus();
    } else if (embedded) {
      event.preventDefault();
      closePanel();
    }
  });

  function renderThreads() {
    const list = el("threads");
    list.replaceChildren();
    if (!threads.length) {
      const p = document.createElement("p");
      p.textContent = session ? "Belum ada percakapan." : configured ?
        "Masuk untuk melanjutkan chat." : "Riwayat tersedia saat AI aktif.";
      list.append(p);
    }
    for (const item of threads) {
      const button = document.createElement("button");
      button.textContent = item.title || "Percakapan";
      button.title = button.textContent;
      if (active === item.thread_id) button.setAttribute("aria-current", "true");
      button.onclick = () => run(() => openThread(item.thread_id));
      list.append(button);
    }
  }

  function message(mine, text, attachment) {
    el("welcome").hidden = true;
    const row = document.createElement("article");
    row.classList.toggle("mine", mine);
    const author = document.createElement("strong");
    author.textContent = (mine ? "Anda" : "TAMFUNG") +
      (attachment ? " · " + attachment.toUpperCase() + " (isi tidak disimpan)" : "");
    row.append(author, document.createTextNode(text));
    el("messages").append(row);
    el("scroll").scrollTop = el("scroll").scrollHeight;
  }

  function detach() {
    el("file").value = "";
    el("detach").hidden = true;
    el("formats").hidden = false;
  }
  function reset() {
    sidebar(false);
    active = null;
    position = 1;
    el("question").value = "";
    detach();
    el("messages").replaceChildren();
    el("welcome").hidden = false;
    renderThreads();
    notice(!configured ? offline : session ? "" : "Masuk untuk mengirim pertanyaan.");
    sync();
  }
  function forget() {
    session = null;
    threads = [];
    el("access").reset();
    reset();
  }

  async function api(path, options = {}) {
    const headers = {apikey:publishableKey, "Content-Type":"application/json"};
    if (session) headers.authorization = "Bearer " + session.access_token;
    const response = await fetch(url + path, {...options, headers,
      cache:"no-store", signal:AbortSignal.timeout(95000)});
    if (!response.ok) {
      if (response.status === 401 && session) forget();
      throw new Error(errors[response.status] || "Permintaan gagal. Hubungi pengelola.");
    }
    return response.status === 204 ? null : response.json();
  }
  const post = (path, body) => api(path, {method:"POST", body:JSON.stringify(body)});
  async function run(action) {
    if (busy) return;
    busy = true;
    sync();
    try { await action(); }
    catch (err) {
      notice(err instanceof TypeError || err.name === "TimeoutError" ?
        "Koneksi terputus. Periksa riwayat sebelum mencoba lagi." : err.message, true);
    } finally { busy = false; sync(); }
  }

  function showLogin() {
    el("authError").textContent = "";
    dialog.showModal();
  }
  el("login").onclick = showLogin;
  el("closeLogin").onclick = () => dialog.close();
  dialog.onclose = () => { el("password").value = ""; };
  el("access").onsubmit = event => {
    event.preventDefault();
    if (!configured) return;
    run(async () => {
      el("authError").textContent = "Memeriksa akun…";
      try {
        const result = await post("/auth/v1/token?grant_type=password", {
          email:el("email").value.trim(), password:el("password").value
        });
        if (!result.access_token) throw new Error();
        session = {access_token:result.access_token};
      } catch {
        el("authError").textContent = "Gagal masuk. Periksa akun dan koneksi Anda.";
        return;
      }
      dialog.close();
      notice("Memuat riwayat…");
      threads = await post("/rest/v1/rpc/ai_history", {});
      renderThreads();
      notice("Akun terhubung. Tekan Kirim untuk mengajukan pertanyaan.");
    });
  };
  el("logout").onclick = () => run(async () => {
    try { await api("/auth/v1/logout?scope=local", {method:"POST"}); }
    finally { forget(); }
  });
  window.addEventListener("pagehide", () => { if (session) forget(); });

  async function openThread(id) {
    sidebar(false);
    notice("Memuat percakapan…");
    const rows = await api("/rest/v1/ai_turns?select=question,answer,attachment,position&thread_id=eq." +
      encodeURIComponent(id) + "&order=position.asc");
    reset();
    if (!rows.length) {
      threads = threads.filter(t => t.thread_id !== id);
      renderThreads();
      return;
    }
    active = id;
    for (const row of rows) {
      message(true, row.question, row.attachment);
      message(false, row.answer);
    }
    position = rows.at(-1).position + 1;
    renderThreads();
    notice(position > 100 ? "Percakapan penuh. Mulai chat baru." : "");
  }
  el("fresh").onclick = () => { reset(); el("question").focus(); };
  el("remove").onclick = () => {
    if (!active || !confirm("Hapus seluruh percakapan ini dari akun Anda?")) return;
    run(async () => {
      await api("/rest/v1/ai_turns?thread_id=eq." + encodeURIComponent(active), {method:"DELETE"});
      threads = threads.filter(t => t.thread_id !== active);
      reset();
    });
  };

  function validate(file) {
    const type = file.name.split(".").pop().toLowerCase();
    if (!file.size || !["pdf","txt","md","csv"].includes(type))
      throw new Error("Pilih berkas PDF, TXT, MD, atau CSV yang tidak kosong.");
    if (file.size > (type === "pdf" ? 1048576 : 48000))
      throw new Error("Ukuran maksimal PDF 1 MiB, teks dan CSV 48 KB.");
    return type;
  }
  async function attachment(file) {
    if (!file) return null;
    const type = validate(file);
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (type === "pdf") {
      if (String.fromCharCode(...bytes.slice(0,5)) !== "%PDF-") throw new Error("PDF tidak valid.");
      let raw = "";
      for (let i=0; i<bytes.length; i+=8192) raw += String.fromCharCode(...bytes.subarray(i,i+8192));
      return {type, data:btoa(raw)};
    }
    try {
      const data = new TextDecoder("utf-8", {fatal:true}).decode(bytes);
      if (data.includes("\0")) throw new Error();
      return {type, data};
    } catch { throw new Error("Simpan teks atau CSV dengan pengodean UTF-8."); }
  }
  el("attach").onclick = () => el("file").click();
  el("detach").onclick = () => { detach(); notice(""); };
  el("file").onchange = () => {
    const file = el("file").files[0];
    if (!file) return detach();
    try {
      validate(file);
      el("formats").hidden = true;
      el("detach").hidden = false;
      el("detach").textContent = "× Hapus " + file.name;
      notice("Lampiran hanya dibaca untuk pertanyaan ini. Jawaban dapat memuat kutipan.");
    } catch (err) { detach(); notice(err.message, true); }
  };
  for (const button of document.querySelectorAll("#ideas button")) {
    button.onclick = () => {
      el("question").value = button.dataset.prompt;
      el("question").focus();
      sync();
    };
  }
  el("question").oninput = sync;
  el("question").onkeydown = event => {
    if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      if (!el("send").disabled) el("composer").requestSubmit();
    }
  };
  el("composer").onsubmit = event => {
    event.preventDefault();
    if (el("send").disabled) return;
    if (!session) return showLogin();
    run(async () => {
      const question = el("question").value.trim();
      const thread = active || crypto.randomUUID();
      const file = await attachment(el("file").files[0]);
      notice("Menunggu jawaban Gemini…");
      const {answer} = await post("/functions/v1/ai-chat", {question, thread, position, file});
      active = thread;
      position++;
      message(true, question, file?.type);
      message(false, answer);
      const item = threads.find(t => t.thread_id === thread);
      threads = [item || {thread_id:thread, title:question.slice(0,64)},
        ...threads.filter(t => t !== item)];
      renderThreads();
      el("question").value = "";
      detach();
      notice(position > 100 ? "Percakapan penuh. Mulai chat baru." : "");
      el("question").focus();
    });
  };
  reset();
})();
