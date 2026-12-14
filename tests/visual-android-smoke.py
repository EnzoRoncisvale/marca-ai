"""Confere o ponto de entrada Android e o fluxo visual sem usar produção."""
import functools
import http.server
import json
import os
from pathlib import Path
import threading


from playwright.sync_api import sync_playwright

repo = Path(__file__).resolve().parents[1]
assets = repo / "android/app/src/main/assets"
root = assets / "public"
config = json.loads((assets / "capacitor.config.json").read_text())
assert config["server"]["appStartPath"] == "/explorar.html"
handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(root))
with http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
    threading.Thread(target=server.serve_forever, daemon=True).start()
    origin = f"http://127.0.0.1:{server.server_port}"
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH", "/usr/bin/chromium"), args=["--no-sandbox"])
        page = browser.new_page(viewport={"width": 320, "height": 568}, color_scheme="dark", is_mobile=True, has_touch=True)
        errors = []
        api = []
        page.set_default_timeout(7000)
        page.on("pageerror", lambda error: errors.append(str(error)))
        def route_request(route):
            url = route.request.url
            if "/api/" in url:
                api.append(route.request.method)
                route.abort()
            elif url.startswith(origin + "/"):
                route.continue_()
            else:
                route.abort()
        page.route("**/*", route_request)
        page.goto(origin + config["server"]["appStartPath"])
        assert page.get_by_role("heading", name="Quem tá a fim de jogar?").is_visible()
        assert page.locator(".logo-original").evaluate("(el) => el.naturalWidth") > 0
        assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
        page.get_by_role("button", name="Vôlei", exact=True).click()
        assert page.get_by_role("heading", name="Praça do Cerrado").count() == 0
        page.get_by_role("button", name="Tô a fim também").first.click()
        page.get_by_label("Sua mensagem (não é enviada)").fill("Levo a bola")
        page.get_by_role("button", name="Simular envio").click()
        assert page.get_by_text("Levo a bola").is_visible()
        assert page.get_by_text("Envio simulado. Nada foi enviado.").count() == 1
        page.get_by_role("button", name="Meu Ritmo").click()
        page.get_by_label("Minutos jogados").fill("45")
        page.get_by_role("button", name="Registrar atividade de teste").click()
        assert page.get_by_text("45 min jogados").is_visible()
        page.get_by_role("button", name="Mapa", exact=True).click()
        page.wait_for_function("window.marcaApp?.courtMarkers?.['df-ipedf-2129']")
        assert page.evaluate("window.marcaApp.publicCourts.length") == 64
        assert page.locator(".mapa-topo").is_visible()
        assert not page.locator(".navbar").is_visible()
        busca = page.get_by_role("searchbox", name="Buscar quadra ou bairro")
        page.locator("#mapa-rede").wait_for()
        assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
        busca.fill("sem resultados xyz")
        assert page.get_by_text("Nenhuma quadra encontrada.", exact=False).is_visible()
        busca.fill("ceilandia")
        assert page.get_by_role("list", name="", exact=True).count() >= 1
        assert page.locator("#mapa-lista li").count() == 3
        assert not page.locator("#create-match-modal.active").count()
        page.locator("#mapa-lista button").first.click()
        page.get_by_role("button", name="Marcar Partida Nesta Quadra").wait_for(timeout=5000)
        assert not page.locator(".modal-backdrop.active").count()
        page.get_by_role("button", name="Marcar Partida Nesta Quadra").click()
        assert page.locator(".modal-backdrop.active").count() == 1
        assert page.locator("#form-preset-court").input_value().startswith("df-ipedf-")
        assert page.locator("#form-address").input_value() == "QNO 5/7, Ceilândia - DF"
        assert page.locator("#form-sport").input_value() == ""
        assert page.locator("#form-lighting").evaluate("e => e.indeterminate")
        assert page.get_by_text("Simular sem enviar").is_visible()
        page.locator("#create-match-form").get_by_text("Cancelar").click()
        assert not page.locator(".modal-backdrop.active").count()
        busca.fill("qno")
        busca.press("Enter")
        page.locator("#map").get_by_text("Iluminação não informada", exact=True).wait_for()
        page.get_by_role("button", name="Marcar Partida Nesta Quadra").click()
        page.keyboard.press("Escape")
        assert not page.locator(".modal-backdrop.active").count()
        if page.locator(".leaflet-popup").count():
            page.keyboard.press("Escape")
            page.locator(".leaflet-popup").wait_for(state="hidden")
        page.get_by_role("button", name="Limpar busca").click()
        assert busca.input_value() == ""
        page.get_by_role("button", name="Filtros", exact=True).click()
        page.get_by_label("Iluminação", exact=True).select_option("incerta")
        page.get_by_role("button", name="Filtros", exact=True).click()
        assert page.locator("#mapa-lista li").count() >= 36
        page.get_by_role("button", name="Limpar busca").click()
        assert page.locator("#mapa-resultados").is_hidden()
        page.get_by_role("button", name="Filtros", exact=True).click()
        page.get_by_label("Iluminação", exact=True).select_option("")
        access = page.get_by_label("Tipo de local", exact=True)
        access.select_option("quadra")
        assert page.locator("#mapa-lista li").count() == 62
        access.select_option("centro")
        page.get_by_role("button", name="Filtros", exact=True).click()
        assert page.locator("#mapa-lista li").count() == 2
        page.locator("#mapa-lista button", has_text="CIEF").click()
        page.get_by_text("Aulas por matrícula", exact=True).wait_for()
        assert page.get_by_role("link", name="Agência Brasília · programação e matrícula").is_visible()
        assert page.locator(".leaflet-popup-content").filter(has_text="Aulas por matrícula").get_by_role("button", name="Marcar Partida Nesta Quadra").count() == 0
        page.get_by_role("link", name="Voltar para Explorar").click()
        assert page.get_by_role("heading", name="Quem tá a fim de jogar?").is_visible()
        page.get_by_role("button", name="Mapa", exact=True).click()
        busca.fill("ceilandia")
        busca.press("Escape")
        assert page.locator("#mapa-resultados").is_hidden()
        page.keyboard.press("Escape")
        page.get_by_role("heading", name="Quem tá a fim de jogar?").wait_for()
        assert not api, api
        assert not errors, errors
        browser.close()
    server.shutdown()
print("OK: entrada Android, logo, filtro, chat simulado, Meu Ritmo e mapa real (64 quadras).")
