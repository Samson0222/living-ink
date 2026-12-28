// Coding Agent Card: recessed vertical tray, 4-bar equalizer, full-bleed 2px hairline progress bar,
// two stacked inner cards (task checklist + morphing tool activity card), tool switcher pills, and telemetry footer.
//   <section class="agent-card" aria-label="Coding agent">
//     <script type="application/json">{ "name": "Coding Agent", "task": "Ship dark mode toggle", "workspace": "Living Ink", "meta": "• 4.3k tokens · 0:06", "step": 2, "steps": [...], "tools": [...] }</script>
//   </section>
// Or call inkAgentCard(el, config) programmatically.
(() => {
  const toneFor = (tone) => (tone === "info" ? "var(--info)" : tone === "ok" ? "var(--ok)" : tone === "warn" ? "var(--warn)" : "var(--live)");
  const stepSvg = (st) => {
    if (st === "done") return '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7" fill="currentColor"/><path d="M5 8.2l2 2 4-4.2" fill="none" stroke="var(--ground)" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    if (st === "run") return '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6" fill="none" stroke="var(--line)" stroke-width="1.6"/><path d="M8 2a6 6 0 0 1 6 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
    return '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6" fill="none" stroke="var(--line-strong)" stroke-width="1.4"/></svg>';
  };

  function build(card, config) {
    const state = {
      name: config.name || "Coding Agent",
      task: config.task || config.title || "Agent task",
      workspace: config.workspace || "",
      meta: config.meta || "",
      steps: (config.steps || []).map((s) => ({ ...s })),
      tools: (config.tools || []).map((t) => ({ ...t })),
      step: typeof config.step === "number" ? config.step : (config.steps || []).filter((s) => s.state === "done").length,
      overrideTool: null,
      paused: Boolean(config.paused),
    };

    card.innerHTML = `
      <div class="ag-head">
        <span class="ag-brand">
          <span class="ag-eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
          <span data-brand></span>
        </span>
        <span class="ag-phase">
          <span data-phase></span>
          <span class="ag-phase-dot" aria-hidden="true"></span>
        </span>
      </div>
      <div class="ag-hairline" aria-hidden="true"><i></i></div>
      <div class="ag-body">
        <div class="ag-card">
          <div class="ag-card-head"><span data-task></span><span class="ag-card-frac" data-frac></span></div>
          <ul class="ag-steps"></ul>
        </div>
        <div class="ag-card" data-activity></div>
      </div>
      <div class="ag-tools">
        <div class="ag-tool-pills" role="group" aria-label="Tools"></div>
        <span class="ag-workspace" data-workspace></span>
      </div>
      <div class="ag-foot">
        <span data-meta></span>
        <div class="ag-foot-acts">
          <button class="button light" type="button" data-next>Next step</button>
          <button class="button secondary" type="button" data-pause>Pause</button>
        </div>
      </div>`;

    const brandEl = card.querySelector("[data-brand]");
    const phaseEl = card.querySelector("[data-phase]");
    const barEl = card.querySelector(".ag-hairline > i");
    const taskEl = card.querySelector("[data-task]");
    const fracEl = card.querySelector("[data-frac]");
    const stepsEl = card.querySelector(".ag-steps");
    const actEl = card.querySelector("[data-activity]");
    const pillsEl = card.querySelector(".ag-tool-pills");
    const wsEl = card.querySelector("[data-workspace]");
    const metaEl = card.querySelector("[data-meta]");
    const nextBtn = card.querySelector("[data-next]");
    const pauseBtn = card.querySelector("[data-pause]");

    function renderActivity(tool) {
      actEl.replaceChildren();
      if (!tool) return;
      if (tool.kind === "file") {
        const head = document.createElement("div");
        head.className = "ag-act-head";
        head.innerHTML = `<span class="ag-act-mono"></span><span class="quiet"></span>`;
        head.firstElementChild.textContent = tool.title || "";
        head.lastElementChild.textContent = tool.note || "";
        const wrap = document.createElement("div");
        wrap.className = "ag-skel-wrap";
        for (const w of tool.bars || [82, 64, 91]) {
          const bar = document.createElement("div");
          bar.className = "ag-skel";
          bar.style.width = `${w}%`;
          wrap.append(bar);
        }
        actEl.append(head, wrap);
      } else if (tool.kind === "search") {
        const query = document.createElement("div");
        query.className = "ag-act-tone";
        query.textContent = tool.query || "";
        const rows = document.createElement("div");
        rows.className = "ag-act-rows";
        for (const [left, right] of tool.rows || []) {
          const row = document.createElement("div");
          row.className = "ag-act-row";
          row.innerHTML = `<span></span><span class="quiet ag-workspace"></span>`;
          row.firstElementChild.textContent = left;
          row.lastElementChild.textContent = right;
          rows.append(row);
        }
        actEl.append(query, rows);
      } else {
        const head = document.createElement("div");
        head.className = "ag-act-head";
        head.innerHTML = `<span class="ag-act-mono"></span><span class="ag-act-tone"></span>`;
        head.firstElementChild.textContent = tool.title || "";
        head.lastElementChild.textContent = tool.badge || "";
        const note = document.createElement("div");
        note.className = "ag-workspace";
        note.textContent = tool.note || tool.output || "";
        actEl.append(head, note);
      }
    }

    function render() {
      const total = state.steps.length || 1;
      const done = Math.min(state.step, total);
      const cur = state.steps[Math.min(state.step, total - 1)] || {};
      const activeId = state.overrideTool || cur.tool || state.tools[0]?.id;
      const tool = state.tools.find((t) => t.id === activeId) || state.tools[0];
      const allDone = state.steps.length > 0 && done >= state.steps.length;

      card.style.setProperty("--ag-tone", toneFor(tool?.tone || cur.tone));
      card.toggleAttribute("data-paused", state.paused);
      card.toggleAttribute("data-done", allDone);
      barEl.style.setProperty("--progress", Math.round((done / total) * 100));

      brandEl.textContent = state.name;
      phaseEl.textContent = allDone ? "Complete" : state.paused ? "Paused" : (cur.phase || "Working");
      taskEl.textContent = state.task;
      fracEl.textContent = `${done} / ${state.steps.length}`;
      wsEl.textContent = state.workspace;
      metaEl.textContent = state.meta;
      pauseBtn.textContent = state.paused ? "Resume" : "Pause";
      pauseBtn.disabled = allDone;

      stepsEl.replaceChildren(...state.steps.map((s, i) => {
        const st = i < state.step ? "done" : i === state.step ? "run" : "wait";
        const li = document.createElement("li");
        li.dataset.state = st;
        li.innerHTML = `${stepSvg(st)}<span></span>`;
        li.querySelector("span").textContent = s.label;
        return li;
      }));

      pillsEl.replaceChildren(...state.tools.map((t) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "ag-tool-pill";
        btn.setAttribute("aria-pressed", String(t.id === tool?.id));
        btn.textContent = t.name;
        btn.addEventListener("click", () => { state.overrideTool = t.id; render(); });
        return btn;
      }));

      renderActivity(tool);
    }

    nextBtn.addEventListener("click", () => {
      state.overrideTool = null;
      state.step = (state.step + 1) % (state.steps.length + 1);
      render();
    });
    pauseBtn.addEventListener("click", () => {
      state.paused = !state.paused;
      render();
      card.dispatchEvent(new CustomEvent("agentpause", { bubbles: true, detail: { paused: state.paused } }));
    });

    card.advance = () => nextBtn.click();
    card.selectTool = (idOrIndex) => {
      const t = typeof idOrIndex === "number" ? state.tools[idOrIndex] : state.tools.find((x) => x.id === idOrIndex);
      if (t) { state.overrideTool = t.id; render(); }
    };
    card.setMeta = (text) => { state.meta = text; render(); };

    render();
    return card;
  }

  function set(card) {
    const json = card.querySelector(':scope > script[type="application/json"]');
    if (!json) return;
    let config = {};
    try { config = JSON.parse(json.textContent); } catch { return; }
    build(card, config);
  }

  window.inkReady(".agent-card", set);
  window.inkAgentCard = (card, config) => (config ? build(card, config) : card);
})();
