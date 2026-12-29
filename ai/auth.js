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
      <form id="portalLogin" method="dialog">
        <div id="accountModes" role="group" aria-label="Jenis akun">
          <button type="button" id="userMode" aria-pressed="true">User</button>
          <button type="button" id="adminMode" aria-pressed="false">Super Admin</button>
        </div>
        <p id="accountHint"></p>
        <label>Email<input id="accountEmail" type="email" autocomplete="username" required maxlength="254" placeholder="nama@email.com"></label>
        <label id="passwordField" hidden>Kata sandi E-JAFUNG<input id="accountPassword" type="password" autocomplete="current-password" required disabled></label>
        <label id="codeField" hidden>Kode verifikasi<input id="accountCode" type="text" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6,10}" maxlength="10" required disabled></label>
        <p id="accountFeedback" role="status" aria-live="polite"></p>
        <button id="submitAccount" type="submit">Kirim kode</button>
        <div id="codeActions" hidden>
          <button type="button" id="changeAccount">Mulai ulang</button>
          <button type="button" id="resendCode">Kirim ulang</button>
        </div>
      </form>
      <section id="signedAccount" hidden>
        <p id="accountAddress"></p>
        <button type="button" id="signOut">Keluar dari akun</button>
      </section>
    </dialog>`);
  const el = id => document.getElementById(id);
  const dialog = el("accountDialog"), email = el("accountEmail"), password = el("accountPassword"),
    code = el("accountCode"), feedback = el("accountFeedback"), submit = el("submitAccount");
  let session=null, adminMode=false, pending=null, verifying=false, busy=false, generation=0;
  let expiryTimer, resendTimer, retryAt=0;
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
    clearInterval(resendTimer);
    void api.revoke(pending?.token);
    pending=null;
    password.value=code.value="";
    verifying=busy=false;
    feedback.textContent="";
  }
  function retry() {
    const seconds=Math.max(0,Math.ceil((retryAt-Date.now())/1000));
    el("resendCode").textContent=seconds ? "Kirim ulang ("+seconds+" dtk)" : "Kirim ulang";
    el("resendCode").disabled=busy || seconds>0;
    if (!seconds) clearInterval(resendTimer);
  }
  function render() {
    el("accountTitle").textContent=session ? button.textContent : verifying ? "Verifikasi email" : "Masuk ke E-JAFUNG";
    el("signedAccount").hidden=!session;
    el("portalLogin").hidden=!!session;
    el("accountAddress").textContent=session?.email || "";
    el("accountModes").hidden=verifying;
    el("userMode").setAttribute("aria-pressed",String(!adminMode));
    el("adminMode").setAttribute("aria-pressed",String(adminMode));
    el("accountHint").textContent=verifying ?
      "Masukkan kode dari email E-JAFUNG. Cek folder spam jika belum terlihat." :
      adminMode ? "Khusus akun Tata Usaha. Setelah kata sandi diperiksa, kode dikirim ke email terdaftar." :
      "Gunakan email pribadi atau kantor. Kami akan mengirim kode sekali pakai. Akun baru dibuat saat pertama kali masuk.";
    email.readOnly=verifying || busy;
    el("passwordField").hidden=password.disabled=!adminMode || verifying;
    el("codeField").hidden=code.disabled=!verifying;
    el("codeActions").hidden=!verifying;
    submit.textContent=busy ? "Memproses…" : verifying ? "Verifikasi dan masuk" : adminMode ? "Lanjut dan kirim kode" : "Kirim kode";
    for (const control of [el("userMode"),el("adminMode"),submit,el("changeAccount")]) control.disabled=busy;
    code.readOnly=password.readOnly=busy;
    retry();
  }
  function selectMode(admin) {
    clearPending();
    adminMode=admin;
    email.value="";
    render();
    email.focus();
  }
  function open() {
    if(dialog.open) return;
    render();
    dialog.showModal();
    if(!session) email.focus();
  }
  async function submitForm(resend=false) {
    if(busy || session || (resend && Date.now()<retryAt)) return;
    busy=true;
    const attempt=generation, address=email.value.trim();
    feedback.textContent="";
    render();
    try {
      if (verifying && !resend) {
        const result=await api.verify(address,code.value.trim(),pending);
        if(attempt!==generation) return void api.revoke(result.access_token);
        apply(result);
        dialog.close();
        return;
      }
      if (adminMode && !resend) {
        const started=await api.begin(address,password.value);
        if(attempt!==generation) return void api.revoke(started.token);
        pending=started;
      }
      await api.send(address,adminMode);
      if(attempt!==generation) return;
      verifying=true;
      code.value="";
      retryAt=Date.now()+60000;
      clearInterval(resendTimer);
      resendTimer=setInterval(retry,1000);
      if(resend) feedback.textContent="Gunakan kode terbaru dari email.";
    } catch(err) {
      if(attempt!==generation) return;
      if(!verifying) { void api.revoke(pending?.token); pending=null; }
      feedback.textContent=err instanceof TypeError || err.name==="TimeoutError" ?
        "Koneksi terputus. Coba lagi." : err.message;
      code.value="";
    } finally {
      if(attempt===generation) {
        password.value="";
        busy=false;
        render();
        if(verifying && dialog.open) code.focus();
      }
    }
  }
  el("portalLogin").onsubmit=e=>{e.preventDefault();void submitForm();};
  el("resendCode").onclick=()=>submitForm(true);
  el("changeAccount").onclick=()=>selectMode(adminMode);
  el("userMode").onclick=()=>selectMode(false);
  el("adminMode").onclick=()=>selectMode(true);
  el("signOut").onclick=logout;
  el("closeAccount").onclick=()=>dialog.close();
  dialog.onclose=()=>{clearPending();email.value="";adminMode=false;};
  button.onclick=open;
  window.addEventListener("pagehide",()=>{clearPending();apply(null);if(dialog.open)dialog.close();});
  window.portalAuth=Object.freeze({
    open,logout,subscribe(callback){ clients.add(callback);callback(session);return ()=>clients.delete(callback); }
  });
})();
