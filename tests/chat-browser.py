"""Run from the repository root with Python Playwright and Chromium installed."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright

FORMULA = '=SUMIFS(C2:C5; A2:A5; "Unit A"; B2:B5; "P01")'
EXAMPLE = f"""### Rekap anggaran

Gunakan **SUMIFS** untuk `Unit A`.

| Unit | Program | Anggaran |
| :--- | :--- | ---: |
| Unit A | P01 | 5.000.000 |
| Unit A | P01 | 1.000.000 |

---

1. Tentukan rentang
   * Pilih kolom C
2. Salin rumus

```excel
{FORMULA}
```

Total **6.000.000**. Angka 88, Rp100 dan 2 * 3 tetap ada.

<img src=x onerror=alert(1)> contoh
[contoh](javascript:alert(1))
"""

def check_answer(container):
    reply=container.locator("article:nth-child(2) .answer")
    assert reply.locator("h2").inner_text()=="Rekap anggaran"
    assert reply.locator("p strong").first.inner_text()=="SUMIFS"
    assert reply.locator("tbody tr").count()==2
    assert reply.locator("ol li ul li").inner_text()=="Pilih kolom C"
    assert reply.locator("pre code").text_content()==FORMULA
    assert not reply.locator("img,a,script,iframe").count()
    displayed=reply.inner_text()
    assert "88, Rp100 dan 2 * 3" in displayed
    assert all(marker not in displayed for marker in ["###","**","`","---","|"])
    assert container.locator("#scroll").evaluate("el=>el.scrollWidth <= el.clientWidth + 1")

def smoke(browser, mobile, base):
    page = browser.new_page(viewport=dict(width=375 if mobile else 1400, height=812))
    page.set_default_timeout(10000)
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    saved = []
    logins = []
    def supabase(route):
        request = route.request
        path = request.url.split(".co/")[1].split("?")[0]
        headers = {"Access-Control-Allow-Origin":base,
                   "Access-Control-Allow-Headers":"apikey,authorization,content-type",
                   "Access-Control-Allow-Methods":"POST,GET,DELETE,OPTIONS"}
        def respond(body, status=200):
            route.fulfill(status=status, headers=headers, json=body)
        if request.method=="OPTIONS":
            return respond({})
        if path=="auth/v1/settings":
            return respond({"external":{"google":True}})
        if path=="auth/v1/authorize":
            assert "code_challenge=" in request.url and "provider=google" in request.url
            return route.fulfill(status=302,headers={"Location":base+"/google-callback.html?code=example"})
        if path=="auth/v1/token":
            assert request.post_data_json["auth_code"]=="example"
            assert len(request.post_data_json["code_verifier"])==64
            logins.append(True)
            admin=len(logins)==2
            return respond({"access_token":"test-admin" if admin else "test-user","expires_in":3600,
                            "user":{"email":"admin@example.org" if admin else "test@example.org"}})
        if path=="auth/v1/logout":
            return route.fulfill(status=204,headers=headers)
        if path=="rest/v1/rpc/portal_role":
            return respond("super_admin" if request.headers["authorization"]=="Bearer test-admin" else "user")
        assert request.headers["authorization"] in ["Bearer test-user","Bearer test-admin"]
        if path=="rest/v1/rpc/ai_history":
            return respond([{"thread_id":saved[0]["thread"],"title":"Uji"}] if saved else [])
        if path=="functions/v1/ai-chat":
            payload=request.post_data_json
            assert payload["position"] == len(saved)+1
            if not saved and len(logins)==1:
                assert payload["file"]["data"]=="nilai\n100"
            elif saved:
                assert payload["thread"]==saved[0]["thread"] and not payload["file"]
            if payload["question"]=="batas":
                return respond({}, 429)
            answer=EXAMPLE
            saved.append(dict(**payload,answer=answer,attachment=(payload["file"] or {}).get("type")))
            return respond({"answer":answer})
        if path=="rest/v1/ai_turns":
            if request.method=="DELETE":
                saved.clear()
                return route.fulfill(status=204,headers=headers)
            return respond(saved)
        raise AssertionError(path)
    def history():
        if mobile:
            page.click("#menu")
    page.goto(base+"/index.html#pembelajaran")
    page.wait_for_selector("#learnJob")
    page.select_option("#learnJob","B")
    page.context.route("**/ai/config.js",lambda route:route.fulfill(
        content_type="application/javascript",
        body='window.chatConfig={url:"",publishableKey:""}'))
    original_url=page.url
    page.click("#chat")
    chat=page.frame_locator("#tamfung iframe")
    chat.locator("#ideas").wait_for()
    assert len(page.context.pages)==1 and page.url==original_url
    panel=page.locator("#tamfung")
    box=panel.bounding_box()
    assert box["width"]<=396 and box["height"]<page.viewport_size["height"]*0.8
    assert box["x"]+box["width"]>=page.viewport_size["width"]-24
    assert box["y"]+box["height"]>=page.viewport_size["height"]-24
    assert not panel.evaluate("el=>el.matches(':modal')")
    assert page.get_attribute("#chat","aria-expanded")=="true"
    assert not page.is_visible("#chat")
    assert chat.locator("header b").inner_text()=="TAMFUNG"
    assert chat.locator("header span").inner_text()=="Tanya Masalah Jafung"
    assert chat.locator("#send").is_disabled()
    assert "belum terhubung" in chat.locator("#status").inner_text()
    chat.locator("#ideas button").first.click()
    draft=chat.locator("#question").input_value()
    if not mobile:
        page.get_by_role("link",name="Simulasi Pengajuan",exact=True).click()
        page.wait_for_selector("#simJob")
        assert panel.is_visible() and chat.locator("#question").input_value()==draft
        page.get_by_role("link",name="Pusat Pembelajaran",exact=True).click()
        page.wait_for_selector("#learnJob")
    page.click("#closeChat")
    assert page.get_attribute("#chat","aria-expanded")=="false"
    page.wait_for_selector("#tamfung",state="hidden")
    assert page.input_value("#learnJob")=="B"
    page.click("#chat")
    assert draft and chat.locator("#question").input_value()==draft
    chat.locator("#question").press("Escape")
    page.wait_for_selector("#tamfung",state="hidden")
    assert page.input_value("#learnJob")=="B"
    page.click("#chat")
    chat.locator("#menu").click()
    chat.locator('a[href$="#simulasi-pengajuan"]').click()
    page.wait_for_selector("#tamfung",state="hidden")
    page.wait_for_selector("#simJob")
    assert page.url==base+"/index.html#simulasi-pengajuan" and len(page.context.pages)==1
    page.context.unroute("**/ai/config.js")
    page.route("**/ai/config.js",lambda route:route.fulfill(
        content_type="application/javascript",
        body='window.chatConfig={url:"https://test.supabase.co",publishableKey:"sb_publishable_dummy"}'))
    page.context.route("https://test.supabase.co/**",supabase)
    page.goto(base+"/ai.html")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.click("#ideas button:nth-child(2)")
    page.set_input_files("#file",dict(name="large.txt",mimeType="text/plain",buffer=b"x"*48001))
    assert "maksimal" in page.inner_text("#status")
    page.set_input_files("#file",dict(name="example.csv",mimeType="text/csv",buffer=b"nilai\n100"))
    page.click("#send")
    page.click("#googleLogin")
    page.wait_for_selector("#accountDialog",state="hidden")
    assert page.inner_text("#accountButton")=="User"
    page.wait_for_selector("#send:enabled")
    assert not saved
    page.click("#send")
    page.wait_for_selector("article:nth-child(2)")
    assert page.locator("article:nth-child(2) > strong").inner_text().startswith("TAMFUNG")
    check_answer(page)
    page.context.grant_permissions(["clipboard-read","clipboard-write"],origin=base)
    page.click("article:nth-child(2) .snippet button")
    assert page.evaluate("navigator.clipboard.readText()")==FORMULA
    page.fill("#question","batas")
    page.press("#question","Enter")
    page.wait_for_selector("#status.error")
    assert page.input_value("#question")=="batas"
    page.fill("#question","**lanjut**")
    page.press("#question","Enter")
    page.wait_for_selector("article:nth-child(4)")
    history()
    page.click("#fresh")
    assert not page.locator("article").count()
    history()
    page.click("#threads button")
    page.wait_for_selector("article:nth-child(4)")
    check_answer(page)
    assert "**lanjut**" in page.locator("article:nth-child(3)").inner_text()
    page.on("dialog",lambda d:d.accept())
    page.click("#remove")
    page.wait_for_selector("#welcome")
    assert not saved
    page.click("#accountButton")
    page.click("#signOut")
    page.goto(base+"/index.html#pembelajaran")
    page.click("#chat")
    chat=page.frame_locator("#tamfung iframe")
    chat.locator("#ideas button").first.click()
    assert not chat.locator("#accountButton").is_visible()
    chat.locator("#send").click()
    page.click("#googleLogin")
    page.wait_for_selector("#accountDialog",state="hidden")
    assert page.inner_text("#accountButton")=="Super Admin"
    chat.locator("#send:enabled").wait_for()
    assert chat.locator("#question").input_value()
    assert not saved
    chat.locator("#send").click()
    chat.locator("article:nth-child(2)").wait_for()
    check_answer(chat)
    assert chat.locator("article:nth-child(2)").evaluate("el=>Math.abs(el.getBoundingClientRect().top-document.getElementById('scroll').getBoundingClientRect().top)<30")
    page.click("#accountButton")
    page.click("#signOut")
    assert not chat.locator("#question").input_value()
    assert not errors,errors
    page.close()

if __name__=="__main__":
    server = ThreadingHTTPServer(("127.0.0.1",0),partial(SimpleHTTPRequestHandler,directory="."))
    Thread(target=server.serve_forever,daemon=True).start()
    with sync_playwright() as p:
        browser = p.chromium.launch()
        for mobile in (False,True):
            smoke(browser,mobile,"http://127.0.0.1:"+str(server.server_port))
            print("OK", "mobile" if mobile else "desktop")
        browser.close()
    server.shutdown()
