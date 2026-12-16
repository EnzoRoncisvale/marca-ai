(() => {
  if (!document.documentElement.classList.contains("mapa-app")) return;
  document.addEventListener("DOMContentLoaded", () => {
    const app = window.marcaApp;
    const byId = id => document.getElementById(id);
    const field = byId("mapa-termo"), clear = byId("mapa-limpar");
    const filters = byId("mapa-filtros"), options = byId("mapa-opcoes");
    const sport = byId("mapa-esporte"), light = byId("mapa-luz"), access = byId("mapa-acesso");
    const results = byId("mapa-resultados"), status = byId("mapa-estado"), list = byId("mapa-lista");
    const normalize = value => String(value ?? "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
    const entries = app.publicCourts.map(court => ({court, index: normalize([court.name, court.address, court.region, court.venue, ...(court.aliases ?? [])].join(" "))}));
    const sports = [...new Set(entries.flatMap(({court}) => court.sports ?? []))].sort((a,b) => a.localeCompare(b, "pt-BR"));
    for (const value of sports) sport.add(new Option(value, value));
    byId("btn-submit-partida").textContent = "Simular sem enviar";
    byId("create-match-modal").querySelector(".modal-title span").textContent = "Teste · sem envio ou reserva";
    byId("form-court-type").prepend(new Option("Acesso não confirmado", ""));
    byId("form-sport").prepend(new Option("Escolha o esporte do encontro", ""));
    let hits = [];
    function close() {
      const wasOpen = !results.hidden || !options.hidden;
      results.hidden = options.hidden = true;
      filters.setAttribute("aria-expanded", "false");
      if (document.activeElement === field) field.blur();
      return wasOpen;
    }
    window.marcaFecharBusca = close;
    // A WebView muda de tamanho durante o fechamento do teclado virtual.
    let adjust;
    function fitPopup() {
      clearTimeout(adjust);
      adjust = setTimeout(() => {
        const popup = document.querySelector('.leaflet-popup');
        if (!popup || !app.map) return;
        app.map.invalidateSize({pan:false, animate:false});
        const top = document.querySelector('.mapa-topo').getBoundingClientRect().bottom + 8;
        const rect = popup.getBoundingClientRect();
        const dy = Math.min(0, rect.top - top);
        if (dy < -1) app.map.panBy([0, Math.floor(dy)], {animate:false});
      }, 750);
    }
    window.visualViewport?.addEventListener('resize', fitPopup);
    window.addEventListener('resize', fitPopup);
    app.map?.on('popupopen', fitPopup);
    app.map?.on('dragstart popupclose', () => clearTimeout(adjust));
    function focusCourt(court) {
      const marker = app.courtMarkers[court.id];
      if (!marker) {
        status.textContent = "A quadra ainda não apareceu no mapa. Tente novamente.";
        return;
      }
      close();
      app.map.setView([court.lat, court.lng], 16, {animate:false});
      marker.openPopup();
    }
    function render() {
      const pieces = normalize(field.value).trim().split(/\s+/).filter(Boolean);
      const filtered = Boolean(sport.value || light.value || access.value);
      hits = entries.filter(({court, index}) => pieces.every(piece => index.includes(piece)) &&
        (!sport.value || court.sports?.includes(sport.value)) &&
        (!access.value || (access.value === "centro") === Boolean(courtAccess(court))) &&
        (!light.value || (light.value === "sim" ? court.hasLighting === true : light.value === "nao" ? court.hasLighting === false : court.hasLighting == null)));
      clear.hidden = !field.value && !filtered;
      list.replaceChildren();
      const open = pieces.length > 0 || filtered;
      results.hidden = !open || !options.hidden;
      status.textContent = !hits.length ? "Nenhuma quadra encontrada. Tente outro bairro ou limpe os filtros." :
        hits.length === 1 ? "1 quadra encontrada" : hits.length + " quadras encontradas";
      for (const {court} of hits) {
        const li = document.createElement("li"), button = document.createElement("button"), subtitle = document.createElement("small");
        button.type = "button";
        button.textContent = court.name;
        subtitle.textContent = [court.region, courtAccess(court)?.access].filter(Boolean).join(" · ");
        button.append(subtitle);
        button.addEventListener("click", () => focusCourt(court));
        li.append(button);
        list.append(li);
      }
    }
    filters.addEventListener("click", () => {
      options.hidden = !options.hidden;
      filters.setAttribute("aria-expanded", String(!options.hidden));
      render();
      if (!options.hidden) sport.focus();
    });
    sport.addEventListener("change", render);
    light.addEventListener("change", render);
    access.addEventListener("change", render);
    field.addEventListener("input", () => {options.hidden = true; filters.setAttribute("aria-expanded", "false"); render();});
    field.addEventListener("focus", render);
    clear.addEventListener("click", () => {field.value = ""; sport.value = ""; light.value = ""; access.value = ""; field.focus(); render();});
    byId("mapa-busca").addEventListener("submit", event => {
      event.preventDefault();
      if (hits.length === 1) focusCourt(hits[0].court);
      else if (hits.length > 1 && field.value.trim()) {
        close();
        app.map.fitBounds(hits.map(({court}) => [court.lat, court.lng]), {padding:[36,76], maxZoom:16});
      }
    });
    window.marcaVoltar = () => {
      if (document.querySelector(".modal-backdrop.active")) app.closeAllModals();
      else if (close()) return true;
      else if (document.querySelector(".leaflet-popup")) app.map.closePopup();
      else location.replace("./explorar.html");
      return true;
    };
    document.addEventListener("keydown", event => {
      if (event.key === "Escape" && !event.repeat) {
        event.preventDefault();
        window.marcaVoltar();
      }
    }, true);
    byId("mapa-busca").closest("header").querySelector(".mapa-voltar").onclick = event => {
      event.preventDefault();
      location.replace("./explorar.html");
    };
    app.map?.on("click", close);
    // O campo pode receber texto antes de o Leaflet terminar de iniciar.
    if (field.value.trim()) render();
  });
})();
