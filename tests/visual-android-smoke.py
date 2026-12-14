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
        page = browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        def route_request(route):
            url = route.request.url
            if url.startswith(origin + "/api/"):
                route.fulfill(status=200, json=[])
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
        page.locator("#df-region-select").select_option("Ceilândia")
        page.get_by_role("link", name="Voltar para Explorar").click()
        assert page.get_by_role("heading", name="Quem tá a fim de jogar?").is_visible()
        assert not errors, errors
        browser.close()
    server.shutdown()
print("OK: entrada Android, logo, filtro, chat simulado, Meu Ritmo e mapa real (64 quadras).")
