/**
 * Mock de ambiente NUI (FiveM) para rodar a garagem no navegador durante o dev.
 *
 * Fora do jogo não existe `GetParentResourceName`, o `fetch` para
 * `https://<resource>/<callback>` não resolve, e o client nunca dispara os
 * `SendNUIMessage`. Este módulo simula tudo isso. Todo o corpo fica atrás de
 * `import.meta.env.DEV && isBrowser()`, então em produção (`vite build`) vira
 * código morto e some do bundle, e dentro do CEF do FiveM não ativa.
 */
import isBrowser from "@utils/isBrowser";

if (import.meta.env.DEV && isBrowser()) {
  const THEME_URL = "https://atmusbr.github.io/theme.json";
  const BACKGROUND_URL = "https://atmusbr.github.io/background.jpg";
  const FAVICON_URL = "https://atmusbr.github.io/favicon.png";

  // 1) Stub do resource name (usado por fetchNui/registerTheme).
  if (typeof window.GetParentResourceName !== "function") {
    window.GetParentResourceName = () => "garages";
  }

  // 2) Intercepta as chamadas NUI (https://<resource>/<callback>).
  const realFetch = window.fetch.bind(window);
  let themeCache = null;

  const getTheme = async () => {
    if (themeCache) return themeCache;
    try {
      const res = await realFetch(THEME_URL);
      themeCache = await res.json();
    } catch (err) {
      console.warn("[mock] falha ao buscar theme.json, usando defaults", err);
      themeCache = {};
    }
    return themeCache;
  };

  const callbacks = {
    Theme: () => getTheme(),
    Close: (body) => {
      console.log("[mock] Close", body);
      return {};
    },
    Tax: (body) => {
      console.log("[mock] Tax", body);
      return {};
    },
    Sell: (body) => {
      console.log("[mock] Sell", body);
      return {};
    },
    Transfer: (body) => {
      console.log("[mock] Transfer", body);
      return {};
    },
    Delete: (body) => {
      console.log("[mock] Delete (guardar)", body);
      return {};
    },
    Spawn: (body) => {
      console.log("[mock] Spawn (pegar)", body);
      return {};
    },
  };

  window.fetch = async (input, init) => {
    const url = typeof input === "string" ? input : (input?.url ?? "");
    const match = /^https?:\/\/(?:garages|vrp|nui-fallback)\/(.+)$/.exec(url);
    if (!match) return realFetch(input, init);

    const method = match[1];
    let body = {};
    try {
      if (init?.body) body = JSON.parse(init.body);
    } catch {
      /* corpo não-JSON, ignora */
    }
    const handler = callbacks[method];
    const data = handler ? await handler(body) : {};
    return new Response(JSON.stringify(data ?? {}), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  };

  // 3) Favicon + fundo (simula a cena do jogo atrás da NUI transparente).
  const applyAssets = () => {
    let icon = document.querySelector("link[rel~='icon']");
    if (!icon) {
      icon = document.createElement("link");
      icon.rel = "icon";
      document.head.appendChild(icon);
    }
    icon.href = FAVICON_URL;

    const s = document.body.style;
    s.backgroundImage = `url("${BACKGROUND_URL}")`;
    s.backgroundSize = "cover";
    s.backgroundPosition = "center";
    s.backgroundRepeat = "no-repeat";
  };
  if (document.body) applyAssets();
  else document.addEventListener("DOMContentLoaded", applyAssets);

  // 4) Seed: veículos de exemplo enviados como o client mandaria (Open Payload).
  const vehicles = [
    {
      Model: "sultanrs",
      Plate: "ABCD1234",
      Name: "Karin Sultan RS",
      Weight: 12500,
      Tax: 1500,
      TaxTime: null,
      RentalTime: null,
      Engine: 100,
      Body: 100,
      Fuel: 80,
    },
    {
      Model: "sultanrs",
      Plate: "EFGH0001",
      Name: "Karin Sultan RS",
      Weight: 12500,
      Tax: 1500,
      TaxTime: null,
      RentalTime: null,
      Engine: 100,
      Body: 100,
      Fuel: 80,
    },
    {
      Model: "kuruma2",
      Plate: "ABCD5678",
      Name: "Karin Kuruma",
      Weight: 8000,
      Tax: 3200,
      TaxTime: "2h 14m",
      RentalTime: "Vencido",
      Engine: 64,
      Body: 47,
      Fuel: 32,
    },
    {
      Model: "elegy",
      Plate: false,
      Name: "Annis Elegy RH8",
      Weight: 5400,
      Tax: 850,
      TaxTime: null,
      RentalTime: "1d 6h",
      Engine: 92,
      Body: 88,
      Fuel: 15,
    },
  ];

  const send = (Action, Payload) =>
    window.postMessage({ Action, Payload }, "*");

  window.nui = {
    send,
    open: (list) => send("Open", list ?? vehicles),
    close: () => send("Close"),
  };

  const seed = () => {
    send("Open", vehicles);

    console.log(
      [
        "%c[mock] Helpers de teste (window.nui):",
        "  nui.open()                          // abre a garagem com veículos de exemplo",
        "  nui.open([...])                     // abre com sua própria lista",
        "  nui.close()                         // fecha",
        "  nui.send('Open', [...])             // evento customizado",
      ].join("\n"),
      "font-weight:bold",
    );
  };

  // Espera o mount/listeners (useNuiEvent registra no onMounted).
  setTimeout(seed, 50);
}
