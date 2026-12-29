import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
const create=runInNewContext(readFileSync(new URL("../ai/auth-api.js",import.meta.url),"utf8")+"\ncreatePortalApi;", {fetch,AbortSignal});
const email="person@example.org";
function setup(role="user",ticket=null,complete=false,invalid=false) {
  const calls=[];
  const api=create({url:"https://test.supabase.co",publishableKey:"sb_publishable_test"},async (url,options)=>{
    const path=new URL(url).pathname.split("/").at(-1);
    calls.push({path,token:options.headers.authorization,data:JSON.parse(options.body)});
    if(path==="verify" && invalid) return Response.json({}, {status:403});
    return Response.json(({token:{access_token:"first"},portal_begin_admin:ticket,otp:{},verify:{access_token:"verified"},
      portal_complete_admin:complete,portal_role:role,logout:{}})[path]);
  });
  return {api,calls};
}
test("user requests an email code and signs in without password",async()=>{
  const {api,calls}=setup();
  await api.send(email,false);
  const result=await api.verify(email,"001234",null);
  assert.equal(result.role,"user");
  assert.deepEqual(calls[0].data,{email,create_user:true});
  assert.deepEqual(calls[1].data,{email,token:"001234",type:"email"});
  assert.equal(calls[2].token,"Bearer verified");
});
test("a password cannot open an admin session on its own",async()=>{
  const {api,calls}=setup("super_admin","challenge",true);
  const pending=await api.begin(email,"sample");
  assert.equal(pending.role,undefined);
  await api.send(email,true);
  assert.deepEqual(calls[2].data,{email,create_user:false});
  const result=await api.verify(email,"12345678",pending);
  assert.equal(result.role,"super_admin");
  assert.equal(result.access_token,"verified");
  assert.equal(calls[1].token,"Bearer first");
  assert.deepEqual(calls[4],{path:"portal_complete_admin",token:"Bearer verified",data:{ticket:"challenge"}});
});
test("a non-admin password fails before OTP delivery",async()=>{
  const {api,calls}=setup();
  await assert.rejects(api.begin(email,"sample"),/ditolak/);
  assert.deepEqual(calls.map(c=>c.path),["token","portal_begin_admin","logout"]);
});
test("expired or wrong code and mismatched roles cannot start a portal session",async()=>{
  await assert.rejects(setup("user",null,false,true).api.verify(email,"000000",null),/Kode salah/);
  await assert.rejects(setup("super_admin").api.verify(email,"000000",null),/ditolak/);
  await assert.rejects(setup("super_admin").api.verify(email,"000000",{ticket:"expired"}),/berakhir/);
  await assert.rejects(setup("user","challenge",true).api.verify(email,"000000",{ticket:"challenge"}),/ditolak/);
});

function portal() {
  const elements = new Map();
  const add = id => elements.set(id,{id,value:"",hidden:false,disabled:false,focus(){},
    setAttribute(key,value){this[key]=value;},showModal(){this.open=true;},close(){this.open=false;this.onclose?.();}});
  add("accountButton");
  const el = id=>elements.get(id);
  const document={getElementById:el,body:{insertAdjacentHTML(where,html){
    for (const [,id] of html.matchAll(/id="([^"]+)"/g)) add(id);
  }}};
  const window={addEventListener(){}};
  const {api,calls}=setup("super_admin","ticket",true);
  runInNewContext(readFileSync(new URL("../ai/auth.js",import.meta.url),"utf8"),{
    parent:window,window,document,createPortalApi:()=>api,setTimeout,clearTimeout,setInterval,clearInterval
  });
  const submit=async()=>{el("portalLogin").onsubmit({preventDefault(){}});await new Promise(r=>setImmediate(r));};
  return {el,calls,submit,auth:window.portalAuth};
}
test("the header stays signed out until both steps pass and clears the password on close",async()=>{
  const {el,calls,submit,auth}=portal();
  const updates=[];
  auth.subscribe(session=>updates.push(session?.role));
  auth.open();
  assert.equal(el("passwordField").hidden,true);
  el("adminMode").onclick();
  el("accountEmail").value=email;
  el("accountPassword").value="example";
  await submit();
  assert.equal(el("accountPassword").value,"");
  assert.equal(el("codeField").hidden,false);
  assert.equal(el("resendCode").disabled,true);
  assert.deepEqual(updates,[undefined]);
  el("accountCode").value="001234";
  await submit();
  assert.deepEqual(updates,[undefined,"super_admin"]);
  assert.equal(el("accountButton").textContent,"Super Admin");
  assert.equal(calls.at(-1).token,"Bearer first");
  auth.logout();
  assert.equal(el("accountButton").textContent,"Masuk");
  assert.equal(calls.at(-1).token,"Bearer verified");
});
