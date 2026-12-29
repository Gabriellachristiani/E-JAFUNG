"""Run from the repository root with Python Playwright and Chromium installed."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright

def smoke(browser, mobile, base):
    page = browser.new_page(viewport=dict(width=375 if mobile else 1400, height=812))
    page.set_default_timeout(10000)
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    saved = []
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
        if path=="auth/v1/token":
            return respond({"access_token":"first-step"})
        if path=="rest/v1/rpc/portal_begin_admin":
            assert request.headers["authorization"]=="Bearer first-step"
            return respond("ticket")
        if path=="auth/v1/otp":
            assert request.post_data_json["create_user"]==(request.post_data_json["email"]=="test@example.org")
            return respond({})
        if path=="auth/v1/verify":
            if request.post_data_json["token"]!="007777":
                return respond({},403)
            admin=request.post_data_json["email"]=="admin@example.org"
            return respond({"access_token":"test-admin" if admin else "test-user"})
        if path=="auth/v1/logout":
            return route.fulfill(status=204,headers=headers)
        if path=="rest/v1/rpc/portal_complete_admin":
            assert request.post_data_json["ticket"]=="ticket"
            return respond(True)
        if path=="rest/v1/rpc/portal_role":
            return respond("super_admin" if request.headers["authorization"]=="Bearer test-admin" else "user")
        assert request.headers["authorization"] in ["Bearer test-user","Bearer test-admin"]
        if path=="rest/v1/rpc/ai_history":
            return respond([{"thread_id":saved[0]["thread"],"title":"Uji"}] if saved else [])
        if path=="functions/v1/ai-chat":
            payload=request.post_data_json
            assert payload["position"] == len(saved)+1
            if not saved:
                assert payload["file"]["data"]=="nilai\n100"
            else:
                assert payload["thread"]==saved[0]["thread"] and not payload["file"]
            if payload["question"]=="batas":
                return respond({}, 429)
            answer="<img src=x onerror=alert(1)> contoh"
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
    page.route("https://test.supabase.co/**",supabase)
    page.goto(base+"/ai.html")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.click("#ideas button:nth-child(2)")
    page.set_input_files("#file",dict(name="large.txt",mimeType="text/plain",buffer=b"x"*48001))
    assert "maksimal" in page.inner_text("#status")
    page.set_input_files("#file",dict(name="example.csv",mimeType="text/csv",buffer=b"nilai\n100"))
    page.click("#send")
    page.fill("#accountEmail","test@example.org")
    page.click("#submitAccount")
    page.fill("#accountCode","000000")
    page.click("#submitAccount")
    page.wait_for_selector("#accountFeedback:not(:empty)")
    page.fill("#accountCode","007777")
    page.click("#submitAccount")
    page.wait_for_selector("#send:enabled")
    assert not saved
    page.click("#send")
    page.wait_for_selector("article:nth-child(2)")
    assert page.locator("article:nth-child(2) strong").inner_text().startswith("TAMFUNG")
    assert not page.locator("article img").count()
    page.fill("#question","batas")
    page.press("#question","Enter")
    page.wait_for_selector("#status.error")
    assert page.input_value("#question")=="batas"
    page.fill("#question","lanjut")
    page.press("#question","Enter")
    page.wait_for_selector("article:nth-child(4)")
    history()
    page.click("#fresh")
    assert not page.locator("article").count()
    history()
    page.click("#threads button")
    page.wait_for_selector("article:nth-child(4)")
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
    page.click("#adminMode")
    page.fill("#accountEmail","admin@example.org")
    page.fill("#accountPassword","test")
    page.click("#submitAccount")
    page.wait_for_selector("#accountCode")
    assert page.inner_text("#accountButton")=="Masuk"
    page.fill("#accountCode","007777")
    page.click("#submitAccount")
    page.wait_for_selector("#accountDialog",state="hidden")
    assert page.inner_text("#accountButton")=="Super Admin"
    chat.locator("#send:enabled").wait_for()
    assert chat.locator("#question").input_value()
    assert not saved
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
