/*
 * MRI question guide — rule-based FAQ assistant.
 * Answers come only from MRI_DATA.faqs via simple keyword matching.
 * Feedback is acknowledged on screen only. In this demo it is not sent or stored.
 */
window.QuestionGuide = (function () {
  "use strict";
  const { esc, toast } = window.MRIUtil;
  const DATA = window.MRI_DATA;

  const STOPWORDS = new Set("a an the i me my is am are was be do does did can could will would should to of in on at for and or it its this that what how why with you your about any have has get".split(" "));
  const DOWN_REASONS = [
    "It didn't answer my question",
    "It was hard to understand",
    "It seems incorrect or out of date",
    "Something else"
  ];

  const THANKS = "Thanks for your feedback. (Demo: feedback isn't sent anywhere.)";
  let launcher, panel, log, form, input;
  let seq = 0;

  /* ---------- Matching ---------- */
  function tokenize(text) {
    return text
      .toLowerCase()
      .replace(/[^a-z0-9\s'-]/g, " ")
      .split(/\s+/)
      .map((t) => t.replace(/^['-]+|['-]+$/g, ""))
      .filter((t) => t && !STOPWORDS.has(t));
  }

  /** Returns { faq, score, hits } for the best FAQ, or null when nothing matches. */
  function match(question) {
    const normalized = " " + question.toLowerCase().replace(/[^a-z0-9\s-]/g, " ").replace(/\s+/g, " ") + " ";
    const tokens = new Set();
    tokenize(question).forEach((t) => {
      tokens.add(t);
      if (t.length > 3 && t.endsWith("s")) tokens.add(t.slice(0, -1));
    });

    let best = null;
    DATA.faqs.forEach((faq) => {
      const hits = faq.keywords.filter((kw) =>
        kw.includes(" ") ? normalized.includes(" " + kw + " ") : tokens.has(kw)
      );
      const score = hits.reduce((sum, kw) => sum + (kw.includes(" ") ? 2 : 1), 0);
      if (score > 0 && (!best || score > best.score)) best = { faq, score, hits };
    });
    return best;
  }

  /* ---------- Rendering ---------- */
  function addMessage(html, who) {
    const wrap = document.createElement("div");
    wrap.className = `msg msg-${who}`;
    wrap.innerHTML = html;
    log.appendChild(wrap);
    log.scrollTop = log.scrollHeight;
    return wrap;
  }

  function chipsHtml() {
    return `<div class="chips" role="group" aria-label="Suggested questions">${DATA.faqs
      .filter((f) => f.suggested)
      .map((f) => `<button type="button" class="chip" data-faq="${esc(f.id)}">${esc(f.chip)}</button>`)
      .join("")}</div>`;
  }

  function showIntro() {
    addMessage(`<div class="bubble"><p>What would you like to know before your scan?</p></div>`, "bot");
    addMessage(chipsHtml(), "bot");
  }

  function answerHtml(faq, id) {
    return `
      <div class="bubble">
        <span class="msg-label"><svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="M7 3h7l4 4v14H7z"/></svg>From this site's FAQ</span>
        <p class="msg-q">${esc(faq.question)}</p>
        <p>${esc(faq.answer)}</p>
        <p class="msg-source">Source: Common questions on this site › “${esc(faq.question)}”</p>
        <div class="feedback" role="group" aria-label="Was this answer helpful?">
          <span>Helpful?</span>
          <button type="button" class="icon-btn" data-fb="up" aria-pressed="false" aria-label="Yes, helpful">
            <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10v11H4V10zM7 10l4-7c1.5 0 2.5 1 2.2 2.6L12.6 9H19a2 2 0 0 1 2 2.3l-1.3 7.6A2.5 2.5 0 0 1 17.2 21H7"/></svg>
          </button>
          <button type="button" class="icon-btn" data-fb="down" aria-pressed="false" aria-label="No, not helpful">
            <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 14V3H4v11zM7 14l4 7c1.5 0 2.5-1 2.2-2.6L12.6 15H19a2 2 0 0 0 2-2.3l-1.3-7.6A2.5 2.5 0 0 0 17.2 3H7"/></svg>
          </button>
        </div>
        <div class="feedback-slot" id="fb-slot-${id}"></div>
      </div>`;
  }

  function showAnswer(faq, question) {
    const id = ++seq;
    const msg = addMessage(answerHtml(faq, id), "bot");
    msg.dataset.faqId = faq.id;
    msg.dataset.question = question;
    msg.dataset.seq = String(id);
  }

  function showFallback(question) {
    const msg = addMessage(`
      <div class="bubble">
        <span class="msg-label fallback">No answer found</span>
        <p>I couldn't find an answer to that in this site's FAQ. For questions about your health, your scan or your instructions, please contact your MRI team.</p>
        <p>You can try rephrasing, or choose one of these topics.</p>
      </div>`, "bot");
    msg.dataset.question = question;
    addMessage(chipsHtml(), "bot");
  }

  async function handleQuestion(raw) {
    const question = raw.trim().slice(0, 300);
    if (!question) {
      input.focus();
      toast("Type a question or choose a suggested topic.");
      return;
    }
    addMessage(`<div class="bubble">${esc(question)}</div>`, "user");
    const result = match(question);
    if (result) {
      showAnswer(result.faq, question);
      return;
    }
    // Optional, disabled-by-default integration point. Returns null unless configured.
    const ai = await window.MRIAI.ask(question);
    if (ai) {
      addMessage(`<div class="bubble"><span class="msg-label fallback">AI-generated · not from this site's FAQ</span><p>${esc(ai.answer)}</p></div>`, "bot");
      return;
    }
    showFallback(question);
  }

  function openFeedbackForm(msg) {
    const id = msg.dataset.seq;
    const slot = msg.querySelector(".feedback-slot");
    slot.innerHTML = `
      <form class="feedback-form" novalidate>
        <fieldset>
          <legend>What was wrong with this answer?</legend>
          ${DOWN_REASONS.map((r, i) => `
            <label class="radio"><input type="radio" name="reason-${id}" value="${esc(r)}"${i === 0 ? " required" : ""}> ${esc(r)}</label>`).join("")}
        </fieldset>
        <label class="field-label" for="fb-comment-${id}">Comments (optional)</label>
        <textarea id="fb-comment-${id}" maxlength="500" placeholder="Please don't include personal or health details."></textarea>
        <p class="hint fb-error" role="alert"></p>
        <div class="actions">
          <button type="submit" class="btn btn-primary btn-sm">Send feedback</button>
          <button type="button" class="btn btn-secondary btn-sm" data-fb-cancel>Cancel</button>
        </div>
      </form>`;
    slot.querySelector("input").focus();
  }

  function faqById(id) {
    return DATA.faqs.find((f) => f.id === id);
  }

  function lockFeedback(msg, text) {
    msg.querySelectorAll("[data-fb]").forEach((b) => (b.disabled = true));
    msg.querySelector(".feedback-slot").innerHTML = `<p class="feedback-done" tabindex="-1">${esc(text)}</p>`;
    msg.querySelector(".feedback-done").focus();
  }

  /* ---------- Events ---------- */
  function onLogClick(e) {
    const chip = e.target.closest(".chip");
    if (chip) {
      const faq = faqById(chip.dataset.faq);
      addMessage(`<div class="bubble">${esc(faq.question)}</div>`, "user");
      showAnswer(faq, faq.question);
      return;
    }

    const msg = e.target.closest(".msg");
    const fb = e.target.closest("[data-fb]");
    if (fb && msg) {
      msg.querySelectorAll("[data-fb]").forEach((b) => b.setAttribute("aria-pressed", String(b === fb)));
      if (fb.dataset.fb === "up") {
        lockFeedback(msg, THANKS);
      } else {
        openFeedbackForm(msg);
      }
      return;
    }

    if (e.target.closest("[data-fb-cancel]") && msg) {
      msg.querySelector(".feedback-slot").innerHTML = "";
      msg.querySelectorAll("[data-fb]").forEach((b) => b.setAttribute("aria-pressed", "false"));
      msg.querySelector('[data-fb="down"]').focus();
      return;
    }

  }

  function onLogSubmit(e) {
    const formEl = e.target.closest(".feedback-form");
    if (!formEl) return;
    e.preventDefault();
    const msg = formEl.closest(".msg");
    const checked = formEl.querySelector('input[type="radio"]:checked');
    if (!checked) {
      formEl.querySelector(".fb-error").textContent = "Please choose a reason.";
      formEl.querySelector('input[type="radio"]').focus();
      return;
    }
    lockFeedback(msg, THANKS);
  }

  function open() {
    if (!panel.hidden) { input.focus(); return; }
    panel.hidden = false;
    launcher.setAttribute("aria-expanded", "true");
    if (!log.childElementCount) showIntro();
    input.focus();
  }

  function close() {
    panel.hidden = true;
    launcher.setAttribute("aria-expanded", "false");
    launcher.focus();
  }

  function init() {
    launcher = document.getElementById("guide-launcher");
    panel = document.getElementById("guide-panel");
    log = document.getElementById("guide-log");
    form = document.getElementById("guide-form");
    input = document.getElementById("guide-input");

    launcher.addEventListener("click", () => (panel.hidden ? open() : close()));
    document.getElementById("guide-close").addEventListener("click", close);
    panel.addEventListener("keydown", (e) => {
      if (e.key === "Escape") { e.stopPropagation(); close(); }
    });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const value = input.value;
      input.value = "";
      handleQuestion(value);
    });
    log.addEventListener("click", onLogClick);
    log.addEventListener("submit", onLogSubmit);
  }

  return { init, open, close, match };
})();
