// Demo panel: forms and action buttons show a notice instead of saving.
{
  const toast = document.createElement("div");
  toast.setAttribute("role", "status");
  toast.style.cssText = "position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:200;background:#1c2117;color:#f7f1e6;font:500 14px/1.4 system-ui,sans-serif;padding:12px 18px;border-radius:999px;box-shadow:0 10px 30px rgba(0,0,0,.25);opacity:0;transition:opacity .3s;pointer-events:none;max-width:92vw;text-align:center";
  document.body.append(toast);
  let timer;
  const say = (text) => {
    toast.textContent = text;
    toast.style.opacity = "1";
    clearTimeout(timer);
    timer = setTimeout(() => (toast.style.opacity = "0"), 2600);
  };
  const msg = "Demostración: en el panel real este cambio se guardaría al momento.";
  document.addEventListener("submit", (e) => { e.preventDefault(); say(msg); }, true);
  document.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b || b.closest("details > summary")) return;
    if (b.type === "submit" || b.closest("form")) { e.preventDefault(); say(msg); }
  }, true);
  document.querySelectorAll('a[href="#"]').forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); say("Esta pantalla no está incluida en la demostración."); }));
}
