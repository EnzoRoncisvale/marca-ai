"""Verifica os atalhos regionais e as quadras sem usar o backend de produção.
Requer Python Playwright e Chromium. Rode da raiz: python tests/mapa-df-smoke.py.
"""
import functools
import http.server
from pathlib import Path
import os
import threading

from playwright.sync_api import sync_playwright

public_dir = Path(__file__).resolve().parents[1] / "public"
handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(public_dir))
with http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    origin = f"http://127.0.0.1:{server.server_port}"
    with sync_playwright() as pw:
        chromium = os.environ.get("CHROMIUM_PATH", "/usr/bin/chromium")
        browser = pw.chromium.launch(executable_path=chromium, args=["--no-sandbox"])
        page = browser.new_page(viewport={"width": 390, "height": 844})
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        def route_static_or_stub(route):
            if route.request.url.startswith(origin + "/api/"):
                route.fulfill(status=200, json=[])
            elif route.request.url.startswith(origin + "/"):
                route.continue_()
            else:
                route.abort()
        page.route("**/*", route_static_or_stub)
        page.goto(origin, wait_until="domcontentloaded")
        page.wait_for_function("window.marcaApp?.courtMarkers?.['df-ipedf-2129']")
        assert page.evaluate("window.marcaApp.publicCourts.length") == 64
        assert page.locator("#public-court-count").inner_text() == "64"
        assert page.locator("#df-region-select option").count() == 13
        assert page.locator("#form-preset-court option[value^='df-ipedf-']").count() == 36
        page.locator("#btn-toggle-courts").click()
        assert page.locator("#btn-toggle-courts").get_attribute("aria-pressed") == "false"
        page.locator("#df-region-select").select_option("Ceilândia")
        assert page.locator("#btn-toggle-courts").get_attribute("aria-pressed") == "true"
        page.evaluate("window.marcaApp.courtMarkers['df-ipedf-2129'].openPopup()")
        popup = page.locator(".leaflet-popup-content")
        assert "Iluminação não informada" in popup.inner_text()
        assert popup.get_by_role("link", name="IPEDF").count() == 1
        popup.get_by_role("button", name="Marcar Partida Nesta Quadra").click()
        assert page.locator("#form-preset-court").input_value() == "df-ipedf-2129"
        assert "Ceilândia" in page.locator("#form-address").input_value()
        assert abs(float(page.locator("#form-lat").input_value()) - (-15.78664)) < 0.00001
        assert not page.locator("#form-lighting").is_checked()
        assert not errors, errors
        browser.close()
    server.shutdown()
print("OK: 64 quadras, 12 regiões novas, seletor, popup e formulário no viewport móvel.")
