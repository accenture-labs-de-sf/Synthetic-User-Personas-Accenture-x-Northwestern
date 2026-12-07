"use strict";

(() => {
  const $ = (id) => document.getElementById(id);
  const VARIANT_ORDER = ["full_description", "short_version_1", "short_version_2"];
  const VARIANT_LABEL = {
    full_description: "Full persona definition",
    short_version_1: "Demographic persona summary",
    short_version_2: "Work-style summary",
  };
  const KEEP_LABEL = {
    1: "Remember last answer",
    2: "Remember last two answers",
    7: "Remember full conversation",
  };
  const state = {
    product: "subscription-management",
    person: (catalogPeople()[0] || {}).id || "filomena",
    variant: "full_description",
    journey: "none",
    detail: "brief",
    timing: "opening",
    keep: 2,
    profileFreq: "once",
    mode: "pair",
    running: false,
    runIds: [],
    status: "Pick a combination and click Generate Interview.",
  };

  function people() { return catalogPeople(); }
  function personaEntries(personId) { return PERSONAS.filter((p) => p.person === personId); }
  function selectedPersonaEntry() {
    return personaEntries(state.person).find((p) => (p.variantId || p.id) === state.variant) || personaEntries(state.person)[0] || PERSONAS[0];
  }
  function selectedPersonaId() { const e = selectedPersonaEntry(); return e ? e.id : "full_description"; }
  const JOURNEY_COPY = {
    C1: { label: "Journey 1: Warms up, then grows frustrated", note: "Starts uneasy, becomes more engaged, then ends frustrated when concerns remain unresolved." },
    C2: { label: "Journey 2: Guarded, then fed up", note: "Remains cautious through most of the interview, then expresses stronger frustration at the end." },
    C3: { label: "Journey 3: Positive, with a brief dip", note: "Starts engaged and positive, becomes less positive briefly, then recovers." },
    C4: { label: "Journey 4: Gradually warms up", note: "Starts somewhat reserved and becomes more positive as the interview progresses." },
  };
  function journeyTitle(id) { return id === "none" ? "No behavioral journey (baseline)" : (JOURNEY_COPY[id] ? JOURNEY_COPY[id].label : (DATA.cycles[id] ? DATA.cycles[id].short_title : id)); }

  function setStatus(msg) {
    state.status = msg;
    $("statusLine").textContent = msg;
  }

  function sharedCfg() {
    return {
      product: state.product,
      persona: selectedPersonaId(),
      profileHash: "seed",
      profileText: null,
      keep: Number(state.keep),
      profileFreq: state.profileFreq,
    };
  }
  function baselineCfg() { return { ...sharedCfg(), arm: "baseline", journey: null, detail: null, timing: null }; }
  function groundedCfg() { return { ...sharedCfg(), arm: "grounded", journey: state.journey, detail: state.detail, timing: state.timing }; }

  function makeRun(cfg, label) {
    const now = new Date().toISOString();
    const id = `demo_ui_${cfg.arm}_${hash(configKey(cfg) + now + Math.random())}`;
    const ptxt = DATA.persona_texts[cfg.persona];
    STORE.liveRuns[id] = {
      id,
      origin: "live",
      label,
      cfg,
      profileText: null,
      replicate: 1,
      createdAt: now,
      system: buildCard(ptxt, rulesFor(cfg)),
      model: { ...launchModel() },
      versions: {
        persona: hash(ptxt),
        pack: hash(JSON.stringify(questionsOf(cfg.product).map((q) => q.question))),
        journey: cfg.journey ? DATA.cycles[cfg.journey].video_id : "none",
        loop: LOOP_VERSION,
      },
      approvedProfile: null,
      turns: questionsOf(cfg.product).map((q, i) => ({ i, status: "pending" })),
    };
    return id;
  }

  function clearDemoRuns() {
    Object.keys(STORE.liveRuns).forEach((id) => { if (id.startsWith("demo_ui_")) delete STORE.liveRuns[id]; });
    Object.keys(STORE.liveStudies).forEach((id) => { if (id.startsWith("demo_ui_")) delete STORE.liveStudies[id]; });
    state.runIds = [];
    persist(true);
    setStatus("Demo runs cleared.");
    renderResults();
  }

  async function startGeneration() {
    if (state.running) return;
    await detectHelper();
    if (!connReady()) {
      setStatus(location.protocol === "file:" ? "Open the demo through the local Experiment Studio server. Double-click Start Experiment Studio.command, then open the demo link shown there." : "The server connection is not ready. Ask the demo administrator to configure the Azure OpenAI key on the server.");
      return;
    }

    const selectedRuns = [];
    if (state.journey === "none") {
      selectedRuns.push({ cfg: baselineCfg(), label: "Baseline interview (no mood journey)" });
    } else if (state.mode === "single") {
      selectedRuns.push({ cfg: groundedCfg(), label: "Mood-guided interview" });
    } else {
      selectedRuns.push({ cfg: baselineCfg(), label: "Baseline interview (no mood journey)" });
      selectedRuns.push({ cfg: groundedCfg(), label: "Mood-guided interview" });
    }

    state.running = true;
    $("runBtn").disabled = true;
    const created = selectedRuns.map((x) => makeRun(x.cfg, x.label));
    state.runIds = [...created, ...state.runIds.filter((id) => STORE.liveRuns[id])];
    persist(true);
    renderResults();
    $("results").scrollIntoView({ behavior: "smooth", block: "start" });

    setStatus(`Generating ${created.length} interview${created.length > 1 ? "s" : ""}...`);
    for (const id of created) await generateRun(id, renderResults);
    state.running = false;
    $("runBtn").disabled = false;
    setStatus(created.some((id) => runProgress(STORE.liveRuns[id]).failed) ? "Some answers could not be generated. Open the interview below for details." : "Generation complete. Open the interviews below to read each answer.");
    renderResults();
  }

  function renderLever(targetId, num, title, note, body) {
    const el = $(targetId);
    el.innerHTML = `<div class="lever-head"><span class="lever-num">${num}</span><h3 class="lever-title">${title}</h3></div><p class="lever-note">${note}</p><div class="lever-content">${body}</div>`;
  }

  function tokenRow(name, options, selected, disabled = false) {
    return `<div class="row" role="group">${options.map((o) => `<button type="button" class="token" data-set="${esc(name)}" data-value="${esc(String(o.value))}" aria-pressed="${String(o.value) === String(selected)}" ${disabled ? "disabled" : ""}><span class="choice-indicator" aria-hidden="true"></span><span><strong>${esc(o.label)}</strong>${o.note ? `<small>${esc(o.note)}</small>` : ""}</span></button>`).join("")}</div>`;
  }
  function questionBlock(title, note, controls) {
    return `<section class="question-box"><h4>${esc(title)}</h4>${note ? `<p>${esc(note)}</p>` : ""}${controls}</section>`;
  }

  function renderLevers() {
    const productDescriptions = {
      "subscription-management": "Manage recurring subscriptions in a banking app.",
      "mental-wellness": "Explore a mental wellness app.",
      "cash-flow-planning": "Plan and manage business cash flow.",
      "sexual-health": "Explore a sexual health app."
    };
    renderLever("lever-product", 1, "Product Scenario", "The product context used to test the persona.",
      questionBlock("Product", "Each scenario includes seven interview questions and product screens.", tokenRow("product", PRODUCTS.filter((p) => !p.missing).map((p) => ({ value: p.id, label: p.name, note: productDescriptions[p.id] || "" })), state.product)));

    const person = people().find((p) => p.id === state.person) || people()[0];
    renderLever("lever-persona", 2, "Persona Design", "How much identity information is provided to the persona.",
      questionBlock("Persona", "Choose who will be interviewed.", tokenRow("person", people().map((p) => ({ value: p.id, label: p.name, note: p.role || "" })), state.person))
      + questionBlock("Identity detail", "Choose the amount of background included.", tokenRow("variant", [
        {value:"full_description", label:VARIANT_LABEL.full_description, note:"The complete persona profile."},
        {value:"short_version_1", label:VARIANT_LABEL.short_version_1, note:"A shorter profile including demographics."},
        {value:"short_version_2", label:VARIANT_LABEL.short_version_2, note:"A shorter profile focused on work style."}
      ], state.variant)));

    const journeys = [{ value: "none", label: "No behavioral journey", note: "Baseline: the persona receives a profile without behavioral guidance." }, ...Object.values(DATA.cycles).map((c) => ({ value: c.id, label: journeyTitle(c.id), note: JOURNEY_COPY[c.id]?.note || c.description || "A behavioral journey derived from a real speaker." }))];
    renderLever("lever-journey", 3, "Journey Selection", "Select the behavioral journey assigned to the persona.",
      questionBlock("Behavioral journey", "Each journey describes how a real speaker's emotions changed over time.", tokenRow("journey", journeys, state.journey)));

    const disabled = state.journey === "none";
    renderLever("lever-design", 4, "Journey Design", "How the behavioral journey is represented in persona instructions.",
      (disabled ? '<p class="inactive-note">Select a behavioral journey to configure these options.</p>' : '')
      + questionBlock("Guidance detail", "Choose how much instruction the persona receives about how to behave. The examples below illustrate the difference; the actual rules depend on the journey.", tokenRow("detail", [
        {value:"brief", label:"Brief cue: General tendencies", note:"A few broad rules. Example: look for what could go wrong before giving a new tool credit."},
        {value:"detailed", label:"Detailed cue: Specific reactions", note:"Includes general rules plus more specific responses. Example: if a screen feels incomplete, trust drops and the persona stays guarded."}
      ], state.detail, disabled))
      + questionBlock("Cue timing", "When should guidance be provided?", tokenRow("timing", [
        {value:"opening", label:"Opening turn only", note:"Set the initial tone and carry state forward."},
        {value:"every", label:"Every turn", note:"Refresh guidance with each question."},
        {value:"full", label:"Every turn + full journey", note:"Also include the complete seven-stage journey."}
      ], state.timing, disabled)));

    renderLever("lever-conversation", 5, "Conversation Design", "How the interview is structured and what it remembers.",
      questionBlock("Memory setup", "Previous answers included with each new question.", tokenRow("keep", [
        {value:1, label:"Last answer"}, {value:2, label:"Last two answers"}, {value:7, label:"Full conversation"}
      ], state.keep))
      + questionBlock("Persona reminders", "How often the persona profile is included.", tokenRow("profileFreq", [
        {value:"once", label:"At the start"}, {value:"each", label:"Every question"}
      ], state.profileFreq)));
  }

  function renderSummary() {
    const person = people().find((p) => p.id === state.person);
    const product = (PRODUCTS.find((p) => p.id === state.product) || {}).name || state.product;
    const journey = journeyTitle(state.journey);
    $("summary").innerHTML = `
      <p class="eyebrow">YOUR EXPERIMENT</p><h2>Ready to generate?</h2>
      <p><b>${esc(product)}</b> with <b>${esc(person ? person.name : "")}</b> · ${esc(journey)}.</p>
      ${state.journey === "none" ? '<p class="summary-help">This creates one baseline interview without behavioral guidance.</p>' : `<div class="output-choice"><span>Interview output</span>${tokenRow("mode", [{value:"pair",label:"Baseline + grounded",note:"Compare the same questions side by side."},{value:"single",label:"Grounded only",note:"Generate the selected journey only."}], state.mode)}</div>`}
    `;
  }

  function runCard(run) {
    const cfg = run.cfg;
    const progress = runProgress(run);
    const done = progress.done || 0;
    const status = done === 7 ? "Complete" : progress.failed ? "Needs retry" : progress.running ? "Running" : "Pending";
    const cls = done === 7 ? "badge ok" : "badge";
    const qs = questionsOf(cfg.product);
    const persona = personaById(cfg.persona);
    const pieces = [];
    const answerText = (t) => {
      if (t.status === "failed") return `Generation failed: ${t.error || "unknown error"}`;
      if (t.status !== "done") return "Not generated yet.";
      const direct = String(t.reply || "").trim();
      if (direct) return direct;
      const raw = String(t.raw || "")
        .replace(/<think>[\s\S]*?<\/think>/gi, "")
        .replace(/<state>[\s\S]*?<\/state>/gi, "")
        .replace(/<\/?reply>/gi, "")
        .trim();
      return raw || "Answer generated, but no readable reply text was returned.";
    };
    function promptView(t, question, i) {
      if (!t.requestMessages) return "";
      const messages = t.requestMessages.map((message) => {
        const content = Array.isArray(message.content) ? message.content.map((part) => {
          if (part.type === "text") return `<pre class="prompt-text">${esc(part.text)}</pre>`;
          if (part.type === "image_url") {
            const uri = question && question.screenshot_data_uri;
            return uri ? `<figure><img src="${esc(uri)}" alt="Product screen sent with question ${i + 1}"><figcaption>Product screen sent to the model</figcaption></figure>` : '<p>Product screen was sent, but the image is unavailable in this copy.</p>';
          }
          return "";
        }).join("") : `<pre class="prompt-text">${esc(message.content)}</pre>`;
        return `<div class="prompt-message"><h5>${esc(message.role)}</h5>${content}</div>`;
      }).join("");
      return `<details class="prompt-view" data-detail="${esc(run.id)}-prompt-${i}"><summary>View exact prompt and images</summary><div class="prompt-content">${messages}</div></details>`;
    }
    for (let i = 0; i < run.turns.length; i++) {
      const t = run.turns[i];
      const label = `Q${i + 1}: ${(qs[i] && qs[i].question) || ""}`;
      const content = answerText(t);
      const rawBlock = t.status === "done" && !String(t.reply || "").trim() && String(t.raw || "").trim()
        ? `<details class="raw-out"><summary>Show raw model output</summary><pre class="answer-text">${esc(String(t.raw || ""))}</pre></details>`
        : "";
      pieces.push(`<details data-detail="${esc(run.id)}-question-${i}" ${i === 0 ? "open" : ""}><summary>${esc(label)}</summary><div class="qa"><pre class="answer-text">${esc(content)}</pre>${promptView(t, qs[i], i)}${rawBlock}</div></details>`);
    }
    return `<article class="run-card">
      <div class="run-head">
        <h3>${esc(run.label || (cfg.arm === "baseline" ? "Baseline interview" : "Mood-guided interview"))}</h3>
        <span class="${cls}">${status}</span>
      </div>
      <p class="run-meta">${esc((PRODUCTS.find((p) => p.id === cfg.product) || {}).name || cfg.product)} · ${esc(persona ? persona.name : "")} · ${esc(persona ? persona.variant : cfg.persona)}</p>
      ${progBar(run)}
      <p class="run-meta">${done}/7 answers generated</p>
      ${pieces.join("")}
    </article>`;
  }

  function renderResults() {
    const ids = state.runIds.filter((id) => STORE.liveRuns[id]);
    if (!ids.length) {
      $("results").innerHTML = "";
      return;
    }
    const openDetails = new Set([...$("results").querySelectorAll("details[data-detail][open]")].map((el) => el.dataset.detail));
    const hadDetails = !!$("results").querySelector("details[data-detail]");
    $("results").innerHTML = ids.map((id) => runCard(STORE.liveRuns[id])).join("");
    if (hadDetails) $("results").querySelectorAll("details[data-detail]").forEach((el) => { el.open = openDetails.has(el.dataset.detail); });
  }

  function applySet(name, value) {
    if (name === "product") state.product = value;
    if (name === "person") {
      state.person = value;
      if (!personaEntries(state.person).some((p) => (p.variantId || p.id) === state.variant)) state.variant = "full_description";
    }
    if (name === "variant") state.variant = value;
    if (name === "journey") { const wasBaseline = state.journey === "none"; state.journey = value; if (wasBaseline && value !== "none") state.mode = "pair"; }
    if (name === "detail") state.detail = value;
    if (name === "timing") state.timing = value;
    if (name === "keep") state.keep = Number(value);
    if (name === "profileFreq") state.profileFreq = value;
    if (name === "mode") state.mode = value;
    if (state.journey === "none") state.mode = "single";
    render();
  }

  function render() {
    renderLevers();
    renderSummary();
    renderResults();
    $("runBtn").disabled = state.running;
    $("statusLine").textContent = state.status;
  }

  async function init() {
    cloudCfg().enabled = false;
    state.runIds = Object.keys(STORE.liveRuns).filter((id) => id.startsWith("demo_ui_")).sort((a, b) => (STORE.liveRuns[b].createdAt || "").localeCompare(STORE.liveRuns[a].createdAt || ""));

    document.body.addEventListener("click", (e) => {
      if (e.target.closest("[data-action=close-layer]")) { closeLayer(); return; }
      const t = e.target.closest("[data-set]");
      if (t) { applySet(t.dataset.set, t.dataset.value); return; }
      if (e.target.id === "runBtn") startGeneration();
      if (e.target.id === "resetBtn") clearDemoRuns();
    });

    await detectHelper();
    if (connReady()) setStatus("Connected. Your selection will generate a full 7-question interview.");
    else setStatus(location.protocol === "file:" ? "To generate interviews, start Experiment Studio and open its local demo URL in your browser." : "Server connection unavailable. The demo administrator needs to configure the Azure OpenAI key.");
    render();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
