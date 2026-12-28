// Замок: розшифровує застосунок кодовим словом. Вводиться один раз на пристрої.
(async () => {
  const KEY = "prava-word", box = document.getElementById("app");
  const norm = w => w.trim().toLowerCase();
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");

  async function open(word) {
    const data = new Uint8Array(await (await fetch("app.bin")).arrayBuffer());
    const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(word), "PBKDF2", false, ["deriveBits"]);
    const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: data.slice(8, 16), iterations: 600000 }, base, 384));
    const key = await crypto.subtle.importKey("raw", bits.slice(0, 32), "AES-CBC", false, ["decrypt"]);
    const text = new TextDecoder("utf-8", { fatal: true }).decode(await crypto.subtle.decrypt({ name: "AES-CBC", iv: bits.slice(32) }, key, data.slice(16)));
    if (!text.startsWith("//ok")) throw new Error("word");
    const s = document.createElement("script");
    s.textContent = text;
    document.body.appendChild(s);
  }

  function ask() {
    box.innerHTML = `<main class="center"><div class="emoji">🔑</div><p class="big">Введи кодове слово</p>
      <form><input type="text" lang="ru" spellcheck="false" autocapitalize="none" autocorrect="off" autocomplete="off" aria-label="Кодове слово">
      <button class="main">Відкрити</button></form><p class="muted"></p></main>`;
    const form = box.querySelector("form"), msg = box.querySelector(".muted"), button = box.querySelector("button");
    form.onsubmit = async e => {
      e.preventDefault();
      const word = norm(form.querySelector("input").value);
      if (!word) return;
      button.disabled = true; msg.textContent = "Відкриваю…";
      try {
        await open(word);
        try { localStorage.setItem(KEY, word); } catch (err) {}
      } catch (err) {
        button.disabled = false; msg.textContent = "Не підходить. Спробуй ще раз.";
      }
    };
  }

  let saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) {}
  if (!saved) return ask();
  try { await open(saved); } catch (e) { ask(); }
})();
