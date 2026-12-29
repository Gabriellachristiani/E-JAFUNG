import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import {createHash,webcrypto} from "node:crypto";
const create=runInNewContext(readFileSync(new URL("../ai/auth-api.js",import.meta.url),"utf8")+"\ncreatePortalApi;",{
  fetch,crypto:webcrypto,AbortSignal,btoa,TextEncoder,URL,URLSearchParams
});
const email="test@example.org";
function setup(role="user",google=true) {
  const calls=[];
  const api=create({url:"https://test.supabase.co",publishableKey:"sb_publishable_dummy"},async(url,options)=>{
    const path=url.split(".co/")[1];
    calls.push({path,token:options.headers.authorization,body:options.body && JSON.parse(options.body)});
    if (path==="auth/v1/settings") return Response.json({external:{google}});
    if (path.startsWith("auth/v1/token?")) return Response.json({
      user:{email,user_metadata:{role:"super_admin"}},access_token:"token",expires_in:3600
    });
    if (path==="rest/v1/rpc/portal_role") return Response.json(role);
    if (path==="auth/v1/logout?scope=local") return new Response(null,{status:204});
    throw new Error(path);
  });
  return {api,calls};
}
test("only an explicit false enables the pilot form",async()=>{
  assert.equal(await setup().api.enabled(),true);
  assert.equal(await setup("user",false).api.enabled(),false);
  await assert.rejects(setup("user",null).api.enabled());
});
test("Google sign-in uses PKCE, the project path and the server role",async()=>{
  const {api,calls}=setup();
  const flow=await api.prepare("https://sample.test/E-JAFUNG/index.html#modul");
  const params=new URL(flow.authorize).searchParams;
  assert.equal(params.get("provider"),"google");
  assert.equal(params.get("redirect_to"),"https://sample.test/E-JAFUNG/google-callback.html");
  assert.equal(params.get("code_challenge_method"),"s256");
  const session=await flow.exchange("code");
  assert.equal(calls[0].path,"auth/v1/token?grant_type=pkce");
  assert.equal(calls[0].body.auth_code,"code");
  const verifier=calls[0].body.code_verifier;
  assert.equal(flow.authorize.includes(verifier),false);
  assert.equal(params.get("code_challenge"),createHash("sha256").update(verifier).digest("base64url"));
  assert.equal(calls[1].token,"Bearer token");
  assert.equal(session.role,"user");
  assert.equal(session.email,email);
  const admin=await setup("super_admin").api.prepare("https://sample.test/ai.html");
  assert.equal((await admin.exchange("code")).role,"super_admin");
});
test("missing roles and admin via password both revoke the new session",async()=>{
  for (const role of [null,"super_admin"]) {
    const {api,calls}=setup(role,false);
    await assert.rejects(api.pilot(email,"example"),/akses/);
    assert.equal(calls.at(-1).path,"auth/v1/logout?scope=local");
  }
});
function portal(google) {
  const elements = new Map();
  const add = id => elements.set(id,{id,value:"",hidden:false,disabled:false,focus(){},
    setAttribute(key,value){this[key]=value;},showModal(){this.open=true;},close(){this.open=false;this.onclose?.();}});
  add("accountButton");
  const el = id=>elements.get(id);
  const document={getElementById:el,body:{insertAdjacentHTML(where,html){
    for (const [,id] of html.matchAll(/id="([^"]+)"/g)) add(id);
  }}};
  const window={addEventListener(){}};
  const {api,calls}=setup("user",google);
  runInNewContext(readFileSync(new URL("../ai/auth.js",import.meta.url),"utf8"),{
    parent:window,window,document,DOMException,createPortalApi:()=>api,setTimeout,clearTimeout,setInterval,clearInterval
  });
  const submit=async()=>{el("portalLogin").onsubmit({preventDefault(){}});await new Promise(r=>setImmediate(r));};
  return {el,calls,submit,auth:window.portalAuth};
}
test("Google hides the pilot form and password login only opens chat as User",async()=>{
  const active=portal(true);
  await active.auth.open();
  assert.equal(active.el("googleLogin").hidden,false);
  assert.equal(active.el("portalLogin").hidden,true);
  const {el,calls,submit,auth}=portal(false);
  await auth.open();
  assert.equal(el("googleLogin").hidden,true);
  assert.equal(el("portalLogin").hidden,false);
  el("accountEmail").value=email;
  el("accountPassword").value="example";
  await submit();
  assert.equal(el("accountPassword").value,"");
  assert.equal(el("accountButton").textContent,"User");
  auth.logout();
  assert.equal(el("accountButton").textContent,"Masuk");
  assert.equal(calls.at(-1).token,"Bearer token");
});
