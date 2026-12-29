"use strict";
// Credentials and access tokens are never persisted. The database decides the role.
function createPortalApi({url, publishableKey}, request = fetch) {
  const ready = /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url) &&
    /^sb_publishable_[\w-]+$/.test(publishableKey);
  const denied = "Akses ditolak. Periksa jenis akun dan masuk kembali.";
  async function post(path, body, token) {
    if (!ready) throw new Error("Login belum dikonfigurasi.");
    const headers = {apikey: publishableKey, "Content-Type":"application/json"};
    if (token) headers.authorization = "Bearer " + token;
    const response = await request(url + path, {
      method:"POST", headers, body:JSON.stringify(body), cache:"no-store",
      signal:AbortSignal.timeout(20000)
    });
    const data = await response.json().catch(() => null);
    if (response.ok) return data;
    if (response.status === 429) throw new Error("Terlalu banyak permintaan. Tunggu sebelum mencoba lagi.");
    if (["signup_disabled","email_provider_disabled","email_address_not_authorized"].includes(data?.error_code))
      throw new Error("Pengiriman kode belum tersedia untuk alamat ini. Hubungi pengelola.");
    if (response.status >= 500) throw new Error("Layanan login belum tersedia. Coba lagi nanti.");
    if (path === "/auth/v1/verify") throw new Error("Kode salah atau sudah kedaluwarsa. Periksa email terbaru.");
    if (path === "/auth/v1/otp") throw new Error("Kode belum bisa dikirim. Periksa alamat email atau hubungi pengelola.");
    throw new Error(denied);
  }
  const revoke = token => token ? post("/auth/v1/logout?scope=local",{},token).catch(()=>{}) : Promise.resolve();
  async function begin(email,password) {
    const result = await post("/auth/v1/token?grant_type=password",{email,password});
    const token = result?.access_token;
    if (!token) throw new Error(denied);
    try {
      const ticket = await post("/rest/v1/rpc/portal_begin_admin",{},token);
      if (typeof ticket !== "string" || !ticket) throw new Error(denied);
      return {token,ticket};
    } catch (err) { void revoke(token); throw err; }
  }
  async function send(email,admin) {
    await post("/auth/v1/otp",{email,create_user:!admin});
  }
  async function verify(email,code,admin) {
    const result = await post("/auth/v1/verify",{email,token:code,type:"email"});
    const token = result?.access_token;
    if (!token) throw new Error(denied);
    try {
      if (admin && await post("/rest/v1/rpc/portal_complete_admin",{ticket:admin.ticket},token)!==true)
        throw new Error("Verifikasi admin berakhir. Ulangi dari langkah pertama.");
      const role = await post("/rest/v1/rpc/portal_role",{},token);
      if (role !== (admin ? "super_admin" : "user")) throw new Error(denied);
      return Object.freeze({access_token:token,role,email,expires:result.expires_at*1000 || Date.now()+3600000});
    } catch (err) { void revoke(token); throw err; }
  }
  return {begin,send,verify,revoke};
}
