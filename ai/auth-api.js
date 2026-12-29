"use strict";
// Only the publishable key lives in the site. Keep the verifier and all tokens in memory.
function createPortalApi({url, publishableKey}, request = fetch) {
  const ready = /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url) &&
    /^sb_publishable_[\w-]+$/.test(publishableKey);
  const denied = "Akun belum memiliki akses. Coba masuk lagi dengan akun yang sesuai.";
  async function call(path, body, token) {
    if (!ready) throw new Error("Login belum dikonfigurasi.");
    const headers = {apikey:publishableKey};
    if (token) headers.authorization = "Bearer " + token;
    if (body) headers["Content-Type"]="application/json";
    const response = await request(url+path, {
      method:body ? "POST" : "GET", headers, body:JSON.stringify(body),
      signal:AbortSignal.timeout(20000), cache:"no-store", credentials:"omit", redirect:"error"
    });
    if (response.status===429) throw new Error("Terlalu banyak permintaan. Tunggu sebentar.");
    if (!response.ok) throw new Error(response.status>=500 ? "Layanan login sedang terganggu." : denied);
    return response.status===204 ? null : response.json();
  }
  async function enabled() {
    const settings=await call("/auth/v1/settings");
    if (typeof settings?.external?.google!=="boolean") throw new Error("Status Google belum tersedia.");
    return settings.external.google;
  }
  async function revoke(token) {
    if (token) await call("/auth/v1/logout?scope=local",{},token).catch(()=>{});
  }
  async function login(grant, body) {
    const result=await call("/auth/v1/token?grant_type="+grant, body);
    const token=result?.access_token;
    if (!token) throw new Error(denied);
    try {
      const role=await call("/rest/v1/rpc/portal_role",{},token);
      const email=result.user?.email;
      const expires=result.expires_at*1000 || Date.now()+Number(result.expires_in)*1000;
      if (!email || !Number.isFinite(expires) || expires<=Date.now() ||
          !(role==="user" || grant==="pkce" && role==="super_admin")) throw new Error(denied);
      return {role,email,access_token:token,expires};
    } catch (error) {
      await revoke(token);
      throw error;
    }
  }
  const encode=bytes=>btoa(String.fromCharCode(...bytes)).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
  async function prepare(page) {
    if (!ready) throw new Error("Login belum dikonfigurasi.");
    const verifier=encode(crypto.getRandomValues(new Uint8Array(48)));
    const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(verifier));
    const params=new URLSearchParams({
      provider:"google",redirect_to:new URL("google-callback.html",page).href,
      code_challenge:encode(new Uint8Array(digest)),code_challenge_method:"s256",
      prompt:"select_account",scopes:"openid email profile"
    });
    return {
      authorize:url+"/auth/v1/authorize?"+params,
      exchange:code=>login("pkce",{auth_code:code,code_verifier:verifier})
    };
  }
  return {enabled,prepare,revoke,pilot:(email,password)=>login("password",{email,password})};
}
