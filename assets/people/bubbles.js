// Bubble chat: human-to-human messaging with clean asymmetric bubbles and typing indicator. Load after icons.js and fields.js.
//   <section class="bubbles" aria-label="Messages with Farid">
//     <div class="bubbles-log" role="log" aria-live="polite">
//       <div class="bubble-row"><span class="avatar small" aria-hidden="true">FH</span><div class="bubble-body"><span class="bubble-meta">Farid · 09:12</span><div class="bubble-msg">…</div></div></div>
//       <div class="bubble-row" data-mine><div class="bubble-body"><span class="bubble-meta">You · 09:14</span><div class="bubble-msg">…</div></div></div>
//     </div>
//     <form class="bubbles-form"><input class="input" placeholder="Write a message" aria-label="Message"><button class="button" type="submit">Send</button></form>
//   </section>
// Helpers on the section: el.add({ text, mine, name, initials, time }), el.typing(on, { initials, name }).
// Submitting fires a "send" CustomEvent with detail: { text, reply(text, meta) }.
(() => {
  const now = () => new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" }).format(new Date());

  function set(box) {
    const log = box.querySelector(".bubbles-log");
    const form = box.querySelector(".bubbles-form");
    if (!log) return;

    const scrollBottom = () => { log.scrollTop = log.scrollHeight; };

    box.typing = (on, { initials = "..", name = "" } = {}) => {
      log.querySelector(".bubble-row[data-typing]")?.remove();
      if (!on) return;
      const row = document.createElement("div");
      row.className = "bubble-row";
      row.dataset.typing = "";
      row.innerHTML = `<span class="avatar small" aria-hidden="true"></span><div class="bubble-body"><div class="bubble-msg"><span class="bubble-typing" aria-label="${name ? `${name} is typing` : "Typing"}"><i></i><i></i><i></i></span></div></div>`;
      row.querySelector(".avatar").textContent = initials;
      log.append(row);
      scrollBottom();
    };

    box.add = ({ text, mine = false, name = "", initials = "", time = now() }) => {
      box.typing(false);
      const row = document.createElement("div");
      row.className = "bubble-row";
      if (mine) row.dataset.mine = "";
      const meta = [name || (mine ? "You" : ""), time].filter(Boolean).join(" · ");
      row.innerHTML = mine
        ? `<div class="bubble-body"><span class="bubble-meta"></span><div class="bubble-msg"></div></div>`
        : `<span class="avatar small" aria-hidden="true"></span><div class="bubble-body"><span class="bubble-meta"></span><div class="bubble-msg"></div></div>`;
      if (!mine) row.querySelector(".avatar").textContent = initials || "TM";
      row.querySelector(".bubble-meta").textContent = meta;
      row.querySelector(".bubble-msg").textContent = text;
      log.append(row);
      scrollBottom();
      return row;
    };

    form?.addEventListener("submit", (event) => {
      event.preventDefault();
      const input = form.querySelector("input, textarea");
      const text = input?.value.trim() ?? "";
      if (!text) return;
      box.add({ text, mine: true });
      input.value = "";
      input.focus();
      box.dispatchEvent(new CustomEvent("send", {
        bubbles: true,
        detail: {
          text,
          reply: (replyText, meta = {}) => box.add({ text: replyText, mine: false, ...meta }),
        },
      }));
    });
  }

  window.inkBubbles = window.inkReady(".bubbles", set);
})();
