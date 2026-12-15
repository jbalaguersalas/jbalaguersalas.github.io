// "Copy email" button.

import { $ } from "./dom.js";

const EMAIL = "paysecuredev@protonmail.com";

/* ---------- Copy email ---------- */
export function setupCopyEmail() {
  const button = $("#copy-email"), notice = $("#notice");
  if (!button) return;
  let resetTimer;
  button.addEventListener("click", async () => {
    clearTimeout(resetTimer);
    try {
      await navigator.clipboard.writeText(EMAIL);
      notice.textContent = "Correo copiado.";
      button.textContent = "Copiado";
    } catch {
      notice.textContent = `No he podido copiarlo. El correo es ${EMAIL}`;
    }
    resetTimer = setTimeout(() => { notice.textContent = ""; button.textContent = "Copiar correo"; }, 2500);
  });
}
