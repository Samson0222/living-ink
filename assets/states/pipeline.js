// Pipeline progress bar: interlocking chevrons or dotted checkmark-to-number stepper. Load after icons.js.
//   <ol class="pipeline" aria-label="Release pipeline">
//     <li data-state="done">Spec</li>
//     <li data-state="run">Build</li>
//     <li>Review</li>
//     <li>Ship</li>
//   </ol>
// Add .stepper on the <ol> for circular nodes joined by dotted lines.
// States: done, run, fail, or omitted (waiting).
// Programmatic helpers on the <ol>: el.set(index, state), el.advance(), el.reset().
(() => {
  const icon = (name) => `<svg class="glyph" aria-hidden="true"><use href="#icon-${name}"/></svg>`;

  function renderItem(li, index, stepper) {
    const state = li.dataset.state || "wait";
    if (!li.dataset.label) {
      const note = li.querySelector("small")?.textContent.trim() ?? "";
      li.dataset.label = [...li.childNodes].filter((n) => n.nodeType === 3 || n.tagName === "SPAN").map((n) => n.textContent).join("").trim();
      if (note) li.dataset.note = note;
    }
    const label = li.dataset.label;
    const note = li.dataset.note || "";
    if (state === "run") li.setAttribute("aria-current", "step");
    else li.removeAttribute("aria-current");
    if (stepper) {
      const badge = state === "done" ? icon("check") : state === "fail" ? icon("warning") : String(index + 1);
      li.innerHTML = `<span class="pipe-node" aria-hidden="true">${badge}</span><span class="pipe-label"></span>${note ? '<small class="pipe-note"></small>' : ""}`;
      li.querySelector(".pipe-label").textContent = label;
      if (note) li.querySelector(".pipe-note").textContent = note;
    } else {
      const mark = state === "done" ? icon("check") : state === "fail" ? icon("warning") : "";
      li.innerHTML = `${mark}<span></span>`;
      li.querySelector("span").textContent = label;
    }
  }

  function set(list) {
    const stepper = list.classList.contains("stepper");
    const items = () => [...list.children].filter((el) => el.matches("li"));
    const draw = () => items().forEach((li, i) => renderItem(li, i, stepper));

    list.set = (index, state = "wait") => {
      const all = items();
      if (!all[index]) return;
      if (state === "wait") delete all[index].dataset.state;
      else all[index].dataset.state = state;
      draw();
    };
    list.advance = () => {
      const all = items();
      const running = all.findIndex((li) => li.dataset.state === "run" || li.dataset.state === "fail");
      if (running >= 0) {
        all[running].dataset.state = "done";
        if (all[running + 1]) all[running + 1].dataset.state = "run";
      } else {
        const next = all.findIndex((li) => li.dataset.state !== "done");
        if (next >= 0) all[next].dataset.state = "run";
      }
      draw();
    };
    list.reset = (active = 0) => {
      items().forEach((li, i) => {
        if (i < active) li.dataset.state = "done";
        else if (i === active) li.dataset.state = "run";
        else delete li.dataset.state;
      });
      draw();
    };
    draw();
  }

  window.inkPipeline = window.inkReady(".pipeline", set);
})();
