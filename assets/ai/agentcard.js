// Compact agent card built on Agent steps (agent.js). Load after icons.js and agent.js.
//   <section class="agent-card" aria-label="Coding agent">
//     <script type="application/json">{ "name": "Coding agent", "task": "Ship dark mode toggle", "workspace": "Living Ink", "meta": "4.3k tokens · 0:06", "step": 2, "steps": [...], "tools": [...] }</script>
//   </section>
// Or call inkAgentCard(el, config) programmatically.
// Helpers on the card: card.advance(), card.selectTool(idOrIndex), card.setMeta(text).
(() => {
  const make = (tag, className = "", text = "") => {
    const one = document.createElement(tag);
    if (className) one.className = className;
    if (text) one.textContent = text;
    return one;
  };

  function build(card, config) {
    const state = {
      name: config.name || "Coding agent",
      task: config.task || config.title || "Agent task",
      workspace: config.workspace || "",
      meta: config.meta || "",
      steps: (config.steps || []).map((s) => ({ ...s })),
      tools: (config.tools || []).map((t) => ({ ...t })),
      step: typeof config.step === "number" ? config.step : (config.steps || []).filter((s) => s.state === "done").length,
      overrideTool: null,
      paused: Boolean(config.paused),
    };

    card.replaceChildren();
    card.classList.add("panel");

    const head = make("div", "agent-card-head");
    const titleWrap = make("div", "agent-card-title");
    const taskEl = make("h4", "", state.task);
    const subEl = make("p", "quiet agent-card-sub");
    titleWrap.append(taskEl, subEl);
    const phaseEl = make("span", "agent-card-phase quiet");
    head.append(titleWrap, phaseEl);

    const stepsHost = make("div", "agent");
    stepsHost.setAttribute("role", "group");
    stepsHost.setAttribute("aria-label", state.task);

    const toolsWrap = make("div", "agent-card-tools");
    const filterEl = make("div", "filter");
    filterEl.setAttribute("role", "group");
    filterEl.setAttribute("aria-label", "Tools");
    const previewEl = make("div", "agent-card-preview");
    toolsWrap.append(filterEl, previewEl);

    const foot = make("div", "agent-card-foot");
    const metaEl = make("span", "quiet agent-card-meta");
    const pauseBtn = make("button", "button secondary", "Pause");
    pauseBtn.type = "button";
    foot.append(metaEl, pauseBtn);

    card.append(head, stepsHost, ...(state.tools.length ? [toolsWrap] : []), foot);

    function renderPreview(tool) {
      previewEl.replaceChildren();
      if (!tool) return;
      const top = make("div", "agent-card-preview-head");
      const primary = make("strong", "", tool.title || tool.query || tool.name || "");
      const secondary = make("span", "quiet", tool.note || tool.badge || "");
      top.append(primary, ...(secondary.textContent ? [secondary] : []));
      previewEl.append(top);
      if (tool.lines?.length) {
        const pre = make("pre", "agent-card-lines");
        pre.textContent = tool.lines.join("\n");
        previewEl.append(pre);
      } else if (tool.rows?.length) {
        const list = make("ul", "agent-card-rows");
        for (const [left, right] of tool.rows) {
          const li = make("li");
          li.append(make("span", "", left), make("span", "quiet", right));
          list.append(li);
        }
        previewEl.append(list);
      } else if (tool.output) {
        previewEl.append(make("p", "quiet", tool.output));
      }
    }

    function renderSteps(allDone) {
      if (!window.inkAgent) return;
      const run = window.inkAgent(stepsHost);
      const count = state.steps.length;
      if (allDone) {
        run.show(state.steps.map((s) => ({
          title: s.label,
          note: s.note || "",
          state: "done",
          detail: s.detail,
        })), { open: true });
        return;
      }
      state.steps.forEach((s, i) => {
        if (i < state.step) {
          const api = run.step(s.label);
          if (s.detail) api.detail(s.detail);
          api.done(s.note || "");
        } else if (i === state.step) {
          const api = run.step(s.label);
          if (s.detail) api.detail(s.detail);
          if (state.paused) run.stop();
        }
      });
      // Remaining queued steps are listed quietly below the running step
      const ol = stepsHost.querySelector("ol");
      for (let i = state.step + 1; i < count; i++) {
        const li = make("li", "agent-step");
        li.dataset.state = "queued";
        li.innerHTML = '<svg class="agent-line" viewBox="0 0 12 100" preserveAspectRatio="none" aria-hidden="true"><path d="M6 0L6 100"/></svg><i class="agent-dot" aria-hidden="true"></i>';
        const body = make("div", "agent-body");
        const rowHead = make("div", "agent-head");
        rowHead.append(make("span", "agent-name", state.steps[i].label));
        body.append(rowHead);
        li.append(body);
        ol?.append(li);
      }
    }

    function render() {
      const total = state.steps.length;
      const done = Math.min(state.step, total);
      const allDone = total > 0 && done >= total;
      const cur = state.steps[Math.min(state.step, Math.max(0, total - 1))] || {};
      const activeId = state.overrideTool || cur.tool || state.tools[0]?.id;
      const tool = state.tools.find((t) => t.id === activeId) || state.tools[0];

      card.toggleAttribute("data-paused", state.paused);
      card.toggleAttribute("data-done", allDone);

      taskEl.textContent = state.task;
      subEl.textContent = [state.name, state.workspace].filter(Boolean).join(" · ");
      phaseEl.textContent = allDone ? "Done" : state.paused ? "Paused" : `${done} of ${total}`;
      metaEl.textContent = state.meta;
      pauseBtn.textContent = state.paused ? "Resume" : "Pause";
      pauseBtn.disabled = allDone;

      renderSteps(allDone);

      if (state.tools.length) {
        const existing = [...filterEl.querySelectorAll(":scope > button")];
        if (existing.length !== state.tools.length) {
          filterEl.replaceChildren(...state.tools.map((t) => {
            const btn = make("button", "", t.name);
            btn.type = "button";
            btn.dataset.tool = t.id;
            btn.setAttribute("aria-pressed", String(t.id === tool?.id));
            btn.addEventListener("click", () => { state.overrideTool = t.id; render(); });
            return btn;
          }));
        } else {
          for (const btn of existing) btn.setAttribute("aria-pressed", String(btn.dataset.tool === tool?.id));
        }
        renderPreview(tool);
      }
    }

    pauseBtn.addEventListener("click", () => {
      state.paused = !state.paused;
      render();
      card.dispatchEvent(new CustomEvent("agentpause", { bubbles: true, detail: { paused: state.paused } }));
    });

    card.advance = () => {
      state.overrideTool = null;
      state.paused = false;
      state.step = (state.step + 1) % (state.steps.length + 1);
      render();
    };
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
