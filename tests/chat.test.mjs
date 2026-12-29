import {test} from "node:test";
import assert from "node:assert/strict";
import {createHandler} from "../supabase/functions/ai-chat/handler.mjs";

const config = {url:"https://project.example", origin:"https://portal.example", publicKey:"public",
  secret:"sb_secret_test", model:"example-model", apiKey:"example-key"};
const id = "ff30d5a4-539c-4325-bf9d-a56efa51a570";
const thread = "fb1d3577-f0ce-4da0-a7df-a1bb2cad6c62";
const input = {thread, question:"Contoh pertanyaan", position:1};
function setup({history=[], valid=true, role="user", quota=true, modelStatus=200, saveStatus=201, finish="STOP"}={}) {
  const log = [];
  const service = createHandler(config, async (path, init) => {
    log.push({path,headers:init.headers,body:init.body && JSON.parse(init.body)});
    if (path.endsWith("/user")) return Response.json({id,email_confirmed_at:"2026-12-28"},{status:valid?200:401});
    if (path.endsWith("portal_role")) return Response.json(role);
    if (path.includes("ai_turns?")) return Response.json(history);
    if (path.endsWith("ai_reserve")) return Response.json(quota);
    if (path.includes(":generateContent")) return Response.json({
      candidates:[{finishReason:finish, content:{parts:[{thought:true,text:"private"},{text:"Jawaban"}]}}]
    },{status:modelStatus});
    if (path.endsWith("ai_turns")) return new Response(null,{status:saveStatus});
    throw new Error("Unexpected request");
  });
  function send(data=input, origin=config.origin, method="POST") {
    return service(new Request(config.url, {method, headers:{origin,
      authorization:"Bearer demo","Content-Type":"application/json"},
      body:method==="POST"?JSON.stringify(data):undefined}));
  }
  return {send,log};
}

test("preflight, method and origin checks precede network access",async()=>{
  const {send,log}=setup();
  assert.equal((await send(input,config.origin,"OPTIONS")).status,204);
  assert.equal((await send(input,config.origin,"GET")).status,405);
  assert.equal((await send(input,"https://other.example")).status,403);
  assert.equal(log.length,0);
});
test("a rejected session cannot load history or call the model",async()=>{
  const {send,log}=setup({valid:false});
  assert.equal((await send()).status,401);
  assert.equal(log.length,1);
});
test("invalid inputs never consume quota",async()=>{
  const {send,log}=setup();
  for (const patch of [{thread:"bad"},{position:0},{question:" "},{question:"a".repeat(4001)},
    {file:{type:"pdf",data:"YQ=="}},{file:{type:"txt",data:"x".repeat(48001)}},
    {file:{type:"exe",data:"x"}},{file:{type:"pdf",data:"z".repeat(1510000)}}]) {
    assert.equal((await send({...input,...patch})).status,400);
  }
  assert.ok(log.every(call=>call.path.endsWith("/user")));
});
test("the server derives the owner and history, sends a PDF only to the model",async()=>{
  const history=[{position:2,question:"kedua",answer:"2"},{position:1,question:"pertama",answer:"1"}];
  const {send,log}=setup({history});
  const file={type:"pdf",data:btoa("%PDF-fake")};
  const result=await send({...input,position:3,owner_id:thread,history:["ignored"],file});
  assert.equal(result.status,200);
  assert.deepEqual(await result.json(),{answer:"Jawaban"});
  const [,access,read,reserve,model,save]=log;
  assert.equal(access.headers.authorization,"Bearer demo");
  assert.ok(read.path.includes("owner_id=eq."+id));
  assert.equal(read.headers.authorization,"Bearer demo");
  assert.deepEqual(reserve.body,{account:id});
  assert.equal(model.headers["x-goog-api-key"],config.apiKey);
  assert.ok(!JSON.stringify(model).includes(config.secret));
  assert.ok(model.body.systemInstruction.parts[0].text.includes("TAMFUNG (Tanya Masalah Jafung)"));
  assert.equal(model.body.contents[0].parts[0].text,"pertama");
  assert.equal(model.body.contents[4].parts[0].inlineData.data,file.data);
  assert.deepEqual(save.body,{owner_id:id,thread_id:thread,position:3,question:input.question,answer:"Jawaban",attachment:"pdf"});
});
test("CSV data only appears in the current model input",async()=>{
  const {send,log}=setup();
  assert.equal((await send({...input,file:{type:"csv",data:"DATA-CSV"}})).status,200);
  assert.deepEqual(log.filter(call=>JSON.stringify(call).includes("DATA-CSV")),[log[4]]);
});
test("failed requests never report success",async()=>{
  for (const [opts,status,calls] of [
    [{quota:false},429,3],[{history:[{position:1}]},409,2],[{modelStatus:500},502,4],
    [{finish:"MAX_TOKENS"},422,4],[{saveStatus:409},409,5],[{saveStatus:500},503,5]
  ]) {
    const {send,log}=setup(opts);
    assert.equal((await send()).status,status);
    assert.equal(log.length,calls+1);
  }
});

test("a password-only or incomplete session cannot reach Gemini or chat history",async()=>{
  const {send,log}=setup({role:null});
  assert.equal((await send()).status,403);
  assert.equal(log.length,2);
});
