(() => {
  "use strict";
  const button = document.getElementById("accountButton");
  // The portal owns the entire session, including its same-origin chat panel.
  if (parent !== window && new URLSearchParams(location.search).get("panel")==="1") {
    button.hidden = true;
    try {
      if (location.origin!=="null" && parent.document.querySelector("#tamfung iframe") === window.frameElement)
        window.portalAuth = parent.portalAuth;
    } catch { /* Never share an account with another origin. */ }
    return;
  }
  const api = createPortalApi(window.chatConfig);
  document.body.insertAdjacentHTML("beforeend", `
    <dialog id="accountDialog" aria-labelledby="accountTitle">
      <div class="auth-top">
        <h2 id="accountTitle">Masuk ke E-JAFUNG</h2>
        <button type="button" id="closeAccount" aria-label="Tutup akun">×</button>
      </div>
      <p id="accountHint"></p>
      <button type="button" id="googleLogin" hidden>Masuk dengan Google</button>
      <form id="portalLogin" method="dialog" hidden>
        <label>Email akun uji<input id="accountEmail" type="email" autocomplete="username" required maxlength="254"></label>
        <label>Kata sandi E-JAFUNG<input id="accountPassword" type="password" autocomplete="current-password" required></label>
        <button id="submitAccount" type="submit">Masuk dengan akun uji</button>
      </form>
      <p id="accountFeedback" role="status" aria-live="polite"></p>
      <section id="signedAccount" hidden>
        <p id="accountAddress"></p>
        <button type="button" id="signOut">Keluar dari akun</button>
      </section>
    </dialog>`);
  const el = id => document.getElementById(id);
  const dialog = el("accountDialog"), email = el("accountEmail"), password = el("accountPassword"),
    feedback = el("accountFeedback"), submit = el("submitAccount"), google=el("googleLogin"),
    form=el("portalLogin"), hint=el("accountHint");
  let session=null, generation=0, expiryTimer, pending;
  const clients=new Set();
  function apply(value) {
    clearTimeout(expiryTimer);
    session=value;
    button.textContent=!value ? "Masuk" : value.role==="super_admin" ? "Super Admin" : "User";
    if (value) expiryTimer=setTimeout(logout,Math.max(0,value.expires-Date.now()));
    for (const notify of clients) notify(value);
  }
  function logout() {
    const old=session;
    apply(null);
    if (dialog.open) dialog.close();
    void api.revoke(old?.access_token);
  }
  function clearPending() {
    generation++;
    pending?.();
    pending=null;
    email.value=password.value=feedback.textContent="";
    google.disabled=submit.disabled=false;
  }
  function fail(error) {
    feedback.textContent=error instanceof TypeError || error instanceof DOMException ?
      "Gagal terhubung. Periksa koneksi dan izin pop-up." : error.message;
  }
  async function open() {
    if (dialog.open) return;
    clearPending();
    const id=generation;
    el("accountTitle").textContent=session ? button.textContent : "Masuk ke E-JAFUNG";
    el("signedAccount").hidden=!session;
    el("accountAddress").textContent=session?.email || "";
    form.hidden=google.hidden=true;
    hint.hidden=!!session;
    hint.textContent="Memeriksa layanan login…";
    dialog.showModal();
    if (session) return;
    try {
      const active=await api.enabled();
      if (id!==generation || !dialog.open) return;
      hint.textContent=active ?
        "Pilih akun Google untuk mulai bertanya ke TAMFUNG. Peran akun ditentukan otomatis." :
        "Login Google belum aktif. Sementara ini hanya akun uji Tata Usaha yang bisa masuk untuk menggunakan TAMFUNG.";
      google.hidden=!active;
      form.hidden=active;
      (active ? google : email).focus();
    } catch (error) {
      if (id===generation) {
        hint.textContent="Layanan login belum tersedia. Materi dan simulasi tetap bisa dibuka.";
        fail(error);
      }
    }
  }
  function googleLogin() {
    if (!window.BroadcastChannel || !window.crypto?.subtle)
      throw new Error("Gunakan peramban terbaru dan buka portal lewat HTTPS.");
    const popup=window.open("about:blank","_blank","popup,width=480,height=640");
    if (!popup) throw new Error("Izinkan pop-up untuk masuk dengan Google, lalu coba lagi.");
    return new Promise((resolve,reject)=>{
      let channel,timer,done=false;
      function finish(error) {
        done=true;
        clearTimeout(timer);
        channel?.close();
        if (error) {
          try { popup.close(); } catch {}
          reject(error);
        }
      }
      pending=()=>finish(new Error("Login dibatalkan."));
      timer=setTimeout(()=>finish(new Error("Waktu masuk habis. Silakan coba lagi.")),300000);
      try {
        popup.opener=null;
        const key=crypto.randomUUID();
        popup.sessionStorage.setItem("ej-google",key);
        channel=new BroadcastChannel("ej-google-"+key);
        api.prepare(location.href).then(flow=>{
          if (done) return;
          channel.onmessage=event=>{
            if (done) return;
            channel.postMessage("received");
            const code=event.data?.code;
            if (typeof code!=="string" || !code) return pending();
            finish();
            pending=null;
            resolve(flow.exchange(code));
          };
          popup.location.replace(flow.authorize);
        }).catch(finish);
      } catch (error) { finish(error); }
    });
  }
  async function signIn(usingGoogle) {
    if (session || google.disabled || !dialog.open || google.hidden===usingGoogle) return;
    const id=generation;
    google.disabled=submit.disabled=true;
    feedback.textContent=usingGoogle ? "Pilih akun di jendela Google. Tutup dialog ini untuk membatalkan." : "Memeriksa akun…";
    try {
      const attempt=usingGoogle ? googleLogin() : api.pilot(email.value.trim(),password.value);
      password.value="";
      const result=await attempt;
      if (id!==generation || !dialog.open) return void api.revoke(result.access_token);
      apply(result);
      dialog.close();
    } catch(error) {
      if (id===generation) fail(error);
    } finally {
      if (id===generation) {
        pending=null;
        google.disabled=submit.disabled=false;
        password.value="";
      }
    }
  }
  form.onsubmit=e=>{e.preventDefault();void signIn(false);};
  google.onclick=()=>signIn(true);
  el("signOut").onclick=logout;
  el("closeAccount").onclick=()=>dialog.close();
  dialog.onclose=()=>{if (!dialog.open) clearPending();};
  button.onclick=open;
  window.addEventListener("pagehide",()=>{clearPending();apply(null);if(dialog.open)dialog.close();});
  window.portalAuth=Object.freeze({
    open,logout,subscribe(callback){ clients.add(callback);callback(session);return ()=>clients.delete(callback); }
  });
})();
