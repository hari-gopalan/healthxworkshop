/*
 * MRI self-scheduling — main booking flow (patient facing).
 * Find your referral → choose a time → confirmation & preparation.
 * All state is in memory and resets on reload.
 */
(function () {
  "use strict";
  const DATA = window.MRI_DATA;
  const U = window.MRIUtil;
  const { esc } = U;
  const $ = (sel, root = document) => root.querySelector(sel);

  const state = {
    referral: null,
    protocol: null,    // chosen behind the scenes; never displayed
    viewMonth: null,   // Date at the 1st of the displayed month
    focusKey: null,    // date key holding the roving tabindex
    selectedDate: null,
    selectedTime: null,
    booking: null,
    mode: "new",       // "new" booking or "reschedule" an existing one
    screening: null    // pre-screen answers, notes, sent flag and call-back number (in memory only)
  };

  const ICONS = {
    calendar: '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>',
    pin: '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="M12 21s-6.5-6.2-6.5-11a6.5 6.5 0 0 1 13 0c0 4.8-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/></svg>',
    info: '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></svg>',
    check: '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    arrow: '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    file: '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="M7 3h7l4 4v14H7z M14 3v4h4"/></svg>',
    chevron: '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>'
  };

  /* =========================================================
   * Screens
   * ======================================================= */
  const SCREENS = ["find", "contact", "booking", "prescreen", "confirm"];
  const STEP_OF = { find: 0, contact: 1, booking: 1, prescreen: 2, confirm: 3 };
  const TITLES = {
    find: "Find your referral",
    contact: "Call to book",
    booking: "Choose a time",
    prescreen: "Pre-screen form",
    confirm: "Your appointment"
  };

  function showScreen(name, { focus = true } = {}) {
    SCREENS.forEach((s) => ($("#screen-" + s).hidden = s !== name));
    const idx = STEP_OF[name];
    document.querySelectorAll(".steps li").forEach((li, i) => {
      if (i === idx) li.setAttribute("aria-current", "step");
      else li.removeAttribute("aria-current");
      li.classList.toggle("done", i < idx);
      let sr = li.querySelector(".visually-hidden");
      if (!sr) {
        sr = document.createElement("span");
        sr.className = "visually-hidden";
        li.appendChild(sr);
      }
      sr.textContent = i < idx ? " (completed)" : i === idx ? " (current step)" : "";
    });
    document.title = `${TITLES[name]} — ${DATA.site.name} (Demo)`;
    window.scrollTo(0, 0);
    if (focus) {
      const h = $(`#screen-${name} h1`);
      if (h) h.focus({ preventScroll: true });
    }
  }

  /* =========================================================
   * 1. Find your referral
   *    Requisition number + DOB, or last name (+ optional first name) + DOB.
   * ======================================================= */
  const normalizeId = (v) => String(v).toUpperCase().replace(/[^A-Z0-9]/g, "");
  const normalizeName = (v) =>
    String(v).normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z]/g, "");

  function lookupReferral({ req, last, first, dob }) {
    if (req) {
      return DATA.referrals.find((r) => normalizeId(r.id) === normalizeId(req) && r.dob === dob) || null;
    }
    return (
      DATA.referrals.find(
        (r) =>
          r.dob === dob &&
          normalizeName(r.patientLastName) === normalizeName(last) &&
          (!first || normalizeName(r.patientFirstName) === normalizeName(first))
      ) || null
    );
  }

  function initFind() {
    const form = $("#find-form");
    const req = $("#req-input");
    const last = $("#last-input");
    const first = $("#first-input");
    const dob = $("#dob-input");
    const msg = $("#find-message");
    const nameGroup = $("#name-group");
    const modeNote = $("#req-mode-note");

    dob.max = U.dateKey(new Date());

    $("#demo-fill").addEventListener("click", () => {
      const demo = DATA.referrals[0];
      req.value = demo.id;
      dob.value = demo.dob;
      last.value = "";
      first.value = "";
      msg.innerHTML = "";
      [req, last, first, dob].forEach((el) => el.removeAttribute("aria-invalid"));
      syncMode();
      U.toast(`Demo patient loaded: ${demo.patient}. Select “Find my referral” to continue.`);
      form.querySelector('button[type="submit"]').focus();
    });

    function syncMode() {
      const usingReq = req.value.trim() !== "";
      nameGroup.hidden = usingReq;
      modeNote.textContent = usingReq ? "Using your requisition number. Just confirm your date of birth." : "";
    }

    [req, last, first, dob].forEach((el) =>
      el.addEventListener("input", () => {
        el.removeAttribute("aria-invalid");
        if (el === req) syncMode();
      })
    );

    function showErrors(errors) {
      msg.innerHTML =
        errors.length === 1
          ? `<strong>${esc(errors[0].text)}</strong>`
          : `<strong>Please check the following:</strong><ul>${errors.map((e) => `<li>${esc(e.text)}</li>`).join("")}</ul>`;
      errors.forEach((e) => e.field && e.field.setAttribute("aria-invalid", "true"));
      (errors[0].field || msg).focus();
    }

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      msg.innerHTML = "";
      [req, last, first, dob].forEach((el) => el.removeAttribute("aria-invalid"));

      const values = {
        req: req.value.trim(),
        last: last.value.trim(),
        first: first.value.trim(),
        dob: dob.value
      };
      const errors = [];
      if (!values.req && !values.last) {
        errors.push({ field: last, text: "Enter your last name, or your requisition number." });
      }
      if (!values.dob) {
        errors.push({ field: dob, text: "Enter your date of birth." });
      } else if (values.dob < dob.min || values.dob > dob.max) {
        errors.push({ field: dob, text: "Enter a valid date of birth." });
      }
      if (errors.length) return showErrors(errors);

      const referral = lookupReferral(values);
      if (!referral) {
        msg.innerHTML =
          "<strong>We couldn't find a referral that matches those details.</strong>" +
          (values.req
            ? "Check your requisition number and date of birth, or search with your name instead."
            : "Check the spelling of your name and your date of birth, or try your requisition number.") +
          " If it still doesn't work, contact your imaging centre.";
        msg.focus();
        return;
      }
      startBooking(referral);
    });

    // Simulated upload: we only read the file's name and size from the picker.
    // The file is never opened, read, transmitted or stored.
    const link = $("#upload-link");
    const fileInput = $("#upload-input");
    const panel = $("#upload-panel");

    link.addEventListener("click", () => fileInput.click());
    fileInput.addEventListener("change", () => {
      const file = fileInput.files && fileInput.files[0];
      if (!file) return;
      const name = file.name;
      const size = file.size < 1024 * 1024 ? `${Math.max(1, Math.round(file.size / 1024))} KB` : `${(file.size / 1048576).toFixed(1)} MB`;
      fileInput.value = ""; // drop the reference straight away
      panel.innerHTML = `
        <h2 id="upload-title">Upload (demo)</h2>
        <p class="file-line">${ICONS.file}<span>${esc(name)} <span class="muted">(${esc(size)})</span></span></p>
        <ul>
          <li>This is a demo, so your file was <strong>not</strong> uploaded, sent or saved.</li>
          <li>Its contents were not opened or read.</li>
          <li>The demo can't read details from documents.</li>
        </ul>
        <p class="small">To keep going, you can use a <strong>sample referral</strong> instead. It is not based on your file.</p>
        <div class="actions">
          <button type="button" class="btn btn-primary btn-sm" id="load-sample">Use the sample referral</button>
          <button type="button" class="btn btn-secondary btn-sm" id="cancel-upload">Cancel</button>
        </div>`;
      panel.hidden = false;
      panel.focus();
      $("#load-sample").addEventListener("click", () => {
        panel.hidden = true;
        panel.innerHTML = "";
        startBooking(DATA.uploadSample);
      });
      $("#cancel-upload").addEventListener("click", () => {
        panel.hidden = true;
        panel.innerHTML = "";
        link.focus();
      });
    });
  }

  /* =========================================================
   * Behind the scenes: can this scan be booked online?
   * Explicit rule: modality equal AND body region listed. First rule wins.
   * ======================================================= */
  function protocolFor(ref) {
    const region = (ref.bodyRegion || "").trim().toLowerCase();
    const modality = (ref.modality || "").trim().toUpperCase();
    if (!region) return null;
    const rule = DATA.protocolRules.find((r) => r.modality.toUpperCase() === modality && r.regions.includes(region));
    return rule ? DATA.protocols.find((p) => p.id === rule.protocolId) || null : null;
  }

  function showCallToBook(ref) {
    $("#contact-body").innerHTML = `
      <p>Hi ${esc(ref.patientFirstName)}, we found your referral for <strong>${esc(ref.requestedExam)}</strong>.</p>
      <p>This type of scan can't be booked online, so our team will help you find a time. Please call using ${esc(DATA.site.bookingPhone)}.</p>
      <p class="muted">Your referral is still valid. Have your requisition number (${esc(ref.id)}) ready when you call.</p>`;
    showScreen("contact");
  }

  /* =========================================================
   * 2. Calendar booking (fictional availability)
   * ======================================================= */
  const AV = DATA.availability;
  const today = startOfDay(new Date());
  const firstBookable = addDays(today, AV.leadDays);
  const lastBookable = addDays(today, AV.horizonDays);
  const minMonth = new Date(firstBookable.getFullYear(), firstBookable.getMonth(), 1);
  const maxMonth = new Date(lastBookable.getFullYear(), lastBookable.getMonth(), 1);
  const dayCache = new Map();

  function startOfDay(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
  function addDays(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }

  function hashString(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function seededRandom(seed) {
    let a = seed;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /** Deterministic fictional availability for one date. */
  function dayInfo(date) {
    const key = U.dateKey(date);
    if (dayCache.has(key)) return dayCache.get(key);
    let info;
    if (date < today) info = { status: "outside", reason: "Past date", times: [] };
    else if (date < firstBookable) info = { status: "outside", reason: "Too soon to book online", times: [] };
    else if (date > lastBookable) info = { status: "outside", reason: "Beyond the booking window", times: [] };
    else if (AV.closedWeekdays.includes(date.getDay())) info = { status: "outside", reason: "Closed on weekends", times: [] };
    else if (AV.closures[key]) info = { status: "unavailable", reason: AV.closures[key], times: [] };
    else {
      let times;
      if (AV.dateOverrides[key]) times = AV.dateOverrides[key].slice();
      else {
        const rand = seededRandom(hashString(key));
        const roll = rand();
        const count = roll < 0.18 ? 0 : roll < 0.45 ? 1 + Math.floor(rand() * 2) : 3 + Math.floor(rand() * 3);
        const pool = AV.slotTemplate.slice();
        for (let i = pool.length - 1; i > 0; i--) {
          const j = Math.floor(rand() * (i + 1));
          [pool[i], pool[j]] = [pool[j], pool[i]];
        }
        times = pool.slice(0, count).sort();
      }
      const status = times.length === 0 ? "unavailable" : times.length <= AV.limitedThreshold ? "limited" : "available";
      info = { status, reason: times.length ? "" : "Fully booked", times };
    }
    info.key = key;
    dayCache.set(key, info);
    return info;
  }

  const isBookable = (info) => info.status === "available" || info.status === "limited";

  function dayLabel(date, info, selected) {
    const parts = [U.formatLongDate(date)];
    if (+date === +today) parts.unshift("Today");
    if (info.status === "available") parts.push(`Available, ${info.times.length} times`);
    else if (info.status === "limited") parts.push(`Limited availability, ${info.times.length} ${info.times.length === 1 ? "time" : "times"}`);
    else if (info.status === "unavailable") parts.push(`Unavailable: ${info.reason}`);
    else parts.push(`Not bookable: ${info.reason}`);
    if (selected) parts.push("selected");
    return parts.join(", ");
  }

  function startBooking(referral) {
    if (bookings[referral.id]) return openExisting(referral);
    state.referral = referral;
    state.mode = "new";
    state.screening = null;
    state.protocol = protocolFor(referral);
    if (!state.protocol) {
      showCallToBook(referral);
      return;
    }
    state.selectedDate = null;
    state.selectedTime = null;
    const ref = referral;
    const sampleTag = ref.isUploadSample ? ' <span class="tag tag-review">Sample referral · not from your file</span>' : "";
    $("#booking-req").innerHTML = `
      <p class="req-line">${esc(ref.requestedExam)} · ${esc(ref.patient)}${sampleTag}</p>
      <p class="req-sub">Requisition ${esc(ref.id)} · Referred by ${esc(ref.referredBy)}</p>`;
    // Open on the first month that has a bookable date.
    let first = firstBookable;
    while (first <= lastBookable && !isBookable(dayInfo(first))) first = addDays(first, 1);
    state.viewMonth = new Date(first.getFullYear(), first.getMonth(), 1);
    state.focusKey = null;
    renderBookingMode();
    renderCalendar();
    renderTimes();
    renderSummary();
    showScreen("booking");
  }

  function defaultFocusKey() {
    const y = state.viewMonth.getFullYear();
    const m = state.viewMonth.getMonth();
    if (state.selectedDate) {
      const sel = U.parseKey(state.selectedDate);
      if (sel.getFullYear() === y && sel.getMonth() === m) return state.selectedDate;
    }
    const days = new Date(y, m + 1, 0).getDate();
    for (let d = 1; d <= days; d++) {
      const date = new Date(y, m, d);
      if (isBookable(dayInfo(date))) return U.dateKey(date);
    }
    return U.dateKey(new Date(y, m, 1));
  }

  function renderCalendar(focusAfter = false) {
    const y = state.viewMonth.getFullYear();
    const m = state.viewMonth.getMonth();
    $("#cal-title").textContent = state.viewMonth.toLocaleDateString("en-US", { month: "long", year: "numeric" });
    $("#cal-prev").disabled = state.viewMonth <= minMonth;
    $("#cal-next").disabled = state.viewMonth >= maxMonth;

    const fkDate = state.focusKey && U.parseKey(state.focusKey);
    const fk = fkDate && fkDate.getMonth() === m && fkDate.getFullYear() === y ? state.focusKey : defaultFocusKey();
    state.focusKey = fk;

    const offset = (new Date(y, m, 1).getDay() + 6) % 7; // Monday first
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    let html = "<tr>";
    for (let i = 0; i < offset; i++) html += '<td role="gridcell" aria-hidden="true"></td>';
    for (let d = 1; d <= daysInMonth; d++) {
      const date = new Date(y, m, d);
      const info = dayInfo(date);
      const selected = state.selectedDate === info.key;
      const classes = ["day", info.status];
      if (+date === +today) classes.push("today");
      if (selected) classes.push("is-selected");
      html += `<td role="gridcell" aria-selected="${selected}"><button type="button" class="${classes.join(" ")}" data-date="${info.key}"
        tabindex="${info.key === fk ? 0 : -1}"${isBookable(info) ? "" : ' aria-disabled="true"'}
        aria-label="${esc(dayLabel(date, info, selected))}">${d}</button></td>`;
      if ((offset + d) % 7 === 0 && d !== daysInMonth) html += "</tr><tr>";
    }
    const trailing = (7 - ((offset + daysInMonth) % 7)) % 7;
    for (let i = 0; i < trailing; i++) html += '<td role="gridcell" aria-hidden="true"></td>';
    html += "</tr>";
    $("#cal-body").innerHTML = html;

    if (focusAfter) {
      const btn = $(`#cal-body [data-date="${fk}"]`);
      if (btn) btn.focus();
    }
  }

  function changeMonth(delta, focusAfter) {
    const next = new Date(state.viewMonth.getFullYear(), state.viewMonth.getMonth() + delta, 1);
    if (next < minMonth || next > maxMonth) return false;
    state.viewMonth = next;
    state.focusKey = null;
    renderCalendar(focusAfter);
    return true;
  }

  function moveFocus(fromKey, deltaDays) {
    const target = addDays(U.parseKey(fromKey), deltaDays);
    const targetMonth = new Date(target.getFullYear(), target.getMonth(), 1);
    if (targetMonth < minMonth || targetMonth > maxMonth) return;
    state.viewMonth = targetMonth;
    state.focusKey = U.dateKey(target);
    renderCalendar(true);
  }

  function selectDate(key) {
    const info = dayInfo(U.parseKey(key));
    if (!isBookable(info)) {
      $("#book-gate").textContent = `${U.formatShortDate(U.parseKey(key))} can't be booked (${info.reason.toLowerCase()}). Choose a green or yellow date.`;
      return;
    }
    state.selectedDate = key;
    state.focusKey = key;
    if (!info.times.includes(state.selectedTime)) state.selectedTime = null;
    renderCalendar(true);
    renderTimes();
    renderSummary();
  }

  function renderTimes() {
    const list = $("#times-list");
    const legend = $("#times legend");
    if (!state.selectedDate) {
      legend.textContent = "Select a time";
      list.innerHTML = '<p class="times-empty">Select a date to see available times.</p>';
      return;
    }
    const date = U.parseKey(state.selectedDate);
    const info = dayInfo(date);
    legend.innerHTML = `Select a time <span class="visually-hidden">for ${esc(U.formatShortDate(date))}</span>`;
    list.innerHTML = info.times
      .map((t, i) => `
        <div class="time-option">
          <input type="radio" name="appt-time" id="time-${i}" value="${t}"${state.selectedTime === t ? " checked" : ""}>
          <label for="time-${i}"><span>${U.formatTime(t)}</span>${ICONS.check.replace('class="icon"', 'class="icon check"')}</label>
        </div>`)
      .join("");
  }

  function summaryRow(label, value, pending) {
    return `<div><dt>${esc(label)}</dt><dd${pending ? ' class="pending"' : ""}>${esc(value)}</dd></div>`;
  }

  function renderSummary() {
    const ref = state.referral;
    const date = state.selectedDate ? U.parseKey(state.selectedDate) : null;
    $("#summary-list").innerHTML = [
      summaryRow("Examination", ref.requestedExam),
      summaryRow("Date", date ? U.formatShortDate(date) : "Select a date", !date),
      summaryRow("Time", state.selectedTime ? U.formatTime(state.selectedTime) : "Select a time", !state.selectedTime),
      summaryRow("Location", DATA.site.location.name)
    ].join("");

    const valid = !!(date && state.selectedTime && dayInfo(date).times.includes(state.selectedTime));
    $("#book-btn").disabled = !valid;
    $("#book-gate").textContent = valid
      ? state.mode === "reschedule" ? "Ready to save your new time." : "Ready to continue. Nothing is charged."
      : !date
        ? "Select an available date to continue."
        : "Select a time to continue.";
  }

  function initBooking() {
    $("#cal-prev").addEventListener("click", () => changeMonth(-1, false));
    $("#cal-next").addEventListener("click", () => changeMonth(1, false));

    const body = $("#cal-body");
    body.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-date]");
      if (btn) selectDate(btn.dataset.date);
    });
    body.addEventListener("keydown", (e) => {
      const btn = e.target.closest("[data-date]");
      if (!btn) return;
      const key = btn.dataset.date;
      const dow = (U.parseKey(key).getDay() + 6) % 7;
      const moves = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7, Home: -dow, End: 6 - dow };
      if (e.key in moves) {
        e.preventDefault();
        moveFocus(key, moves[e.key]);
      } else if (e.key === "PageUp" || e.key === "PageDown") {
        e.preventDefault();
        changeMonth(e.key === "PageUp" ? -1 : 1, true);
      }
      // Enter/Space activate the button natively → click handler.
    });

    $("#times-list").addEventListener("change", (e) => {
      if (e.target.name === "appt-time") {
        state.selectedTime = e.target.value;
        renderSummary();
      }
    });

    $("#book-btn").addEventListener("click", onBookClick);
    $("#keep-btn").addEventListener("click", () => {
      state.mode = "new";
      renderConfirmation();
      showScreen("confirm");
    });
  }

  /* =========================================================
   * 3. Confirmation + preparation
   * ======================================================= */
  function preparationFor(protocol) {
    const entry = DATA.preparation[protocol.preparationId] || DATA.preparation["prep-general"];
    const base = entry.extends ? DATA.preparation[entry.extends] : entry;
    const add = entry.extends ? entry.add || {} : {};
    return {
      title: entry.title,
      intro: base.intro,
      groups: base.groups.map((g) => ({ heading: g.heading, items: g.items.concat(add[g.key] || []) }))
    };
  }

  /* ---------- Pre-screen form (step 3, before the booking is confirmed) ---------- */
  const SEG = [["yes", "Yes"], ["no", "No"], ["unsure", "Not sure"]];
  const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let genToken = 0;

  function newScreening(ref) {
    return { answers: {}, notes: {}, comments: "", sent: false, phone: ref.mobilePhone || "", phoneStatus: "pending" };
  }

  const flagged = () => {
    const sc = state.screening;
    return sc && sc.sent ? DATA.screening.filter((q) => sc.answers[q.id] !== "no") : [];
  };
  // Notes only count for "Yes" answers; "Not sure" doesn't open a text box.
  const notesFor = () =>
    flagged().filter((q) => q.details && state.screening.answers[q.id] === "yes" && (state.screening.notes[q.id] || "").trim());

  function questionHtml(q, n) {
    const sc = state.screening;
    const ans = sc.answers[q.id];
    const hintId = q.hint ? ` aria-describedby="sq-${q.id}-hint"` : "";
    return `
      <div class="screen-q" id="sq-${q.id}">
        <div class="q-text">
          <p class="q-label" id="sq-${q.id}-label"><span class="q-num">${n}</span>${esc(q.question)}</p>
          ${q.hint ? `<p class="q-hint" id="sq-${q.id}-hint">${esc(q.hint)}</p>` : ""}
        </div>
        <div class="seg" role="radiogroup" aria-labelledby="sq-${q.id}-label"${hintId}>${SEG.map(([v, l]) => `
          <label><input type="radio" name="sq-${q.id}" value="${v}"${ans === v ? " checked" : ""}><span>${l}</span></label>`).join("")}
        </div>
        ${q.details ? `
        <div class="q-details"${ans === "yes" ? "" : " hidden"}>
          <label class="field-label" for="sq-${q.id}-note">Tell your care team more <span class="optional">(optional)</span></label>
          <p class="hint" id="sq-${q.id}-note-hint">${esc(q.details)} This goes to your care team so they can add instructions for you.</p>
          <textarea id="sq-${q.id}-note" data-note="${q.id}" rows="2" maxlength="500" aria-describedby="sq-${q.id}-note-hint">${esc(sc.notes[q.id] || "")}</textarea>
        </div>` : ""}
      </div>`;
  }

  function apptLine() {
    const date = U.parseKey(state.selectedDate);
    return `${U.formatShortDate(date)} · ${U.formatTime(state.selectedTime)}`;
  }

  function showPrescreen() {
    const ref = state.referral;
    if (!state.screening || state.screening.refId !== ref.id) {
      state.screening = Object.assign(newScreening(ref), { refId: ref.id });
    }
    const sc = state.screening;
    $("#prescreen-appt").innerHTML = `
      ${ICONS.calendar}<span><strong>${esc(ref.requestedExam)}</strong> · ${esc(apptLine())}</span>
      <button type="button" class="text-link small" data-action="back-to-booking">Change time</button>`;
    let n = 0;
    $("#screening-list").innerHTML = DATA.screeningSections
      .map((sec) => `
        <section class="q-section" aria-labelledby="qs-${sec.id}">
          <h2 id="qs-${sec.id}">${esc(sec.title)}</h2>
          ${DATA.screening.filter((q) => q.section === sec.id).map((q) => questionHtml(q, ++n)).join("")}
        </section>`)
      .join("");
    $("#screening-comments").value = sc.comments;
    $("#screening-message").innerHTML = "";
    $("#screening-send").disabled = false;
    updateProgress();
    showScreen("prescreen");
  }

  function missingQuestions() {
    return DATA.screening.filter((q) => !state.screening.answers[q.id]).map((q) => DATA.screening.indexOf(q) + 1);
  }

  function updateProgress() {
    const total = DATA.screening.length;
    const done = total - missingQuestions().length;
    $("#screening-progress").innerHTML =
      `<span>${done} of ${total} answered</span><span class="progress-bar" aria-hidden="true"><i style="width:${(done / total) * 100}%"></i></span>`;
  }

  /* ---------- "Preparing your instructions" pop-up ---------- */
  async function runGeneration() {
    const token = ++genToken;
    const steps = ["Confirming your appointment", "Reading your pre-screen answers", `Matching instructions to your ${state.referral.requestedExam}`, "Adding instructions specific to you"];
    if (notesFor().length || state.screening.comments.trim()) steps.push("Sharing your notes with your care team");
    const dlg = $("#gen-dialog");
    const list = $("#gen-steps");
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const pace = reducedMotion() ? 300 : 650;
    const draw = (active) => {
      list.innerHTML = steps.map((t, i) => `
        <li class="${i < active ? "is-done" : i === active ? "is-active" : ""}">
          <span class="gen-mark" aria-hidden="true">${i < active ? ICONS.check : ""}</span>${esc(t)}${i < active ? '<span class="visually-hidden"> (done)</span>' : ""}
        </li>`).join("");
    };
    draw(0);
    dlg.showModal();
    for (let i = 1; i <= steps.length; i++) {
      await wait(pace);
      if (token !== genToken) break;
      draw(i);
    }
    await wait(pace / 2);
    dlg.close();
    return token === genToken;
  }

  /* ---------- Instructions (on the confirmation page) ---------- */
  function phoneHtml() {
    const sc = state.screening;
    if (sc.phoneStatus === "editing") {
      return `
        <form class="phone-form" data-phone-form novalidate>
          <label class="field-label" for="phone-input">Mobile number</label>
          <div class="phone-row">
            <input id="phone-input" type="tel" autocomplete="tel" inputmode="tel" value="${esc(sc.phone)}" aria-describedby="phone-error">
            <button type="submit" class="btn btn-primary btn-sm">Save number</button>
            <button type="button" class="btn btn-secondary btn-sm" data-phone="cancel">Cancel</button>
          </div>
          <p class="hint phone-error" id="phone-error" role="alert"></p>
        </form>`;
    }
    if (sc.phoneStatus === "confirmed") {
      return `
        <p class="phone-confirmed">${ICONS.check}<span>We'll call you on <strong>${esc(sc.phone)}</strong>.</span>
          <button type="button" class="text-link small" data-phone="edit">Change number</button></p>`;
    }
    return `
      <p class="phone-label">We'll call the mobile number on file:</p>
      <p class="phone-number">${esc(sc.phone)}</p>
      <div class="actions">
        <button type="button" class="btn btn-primary btn-sm" data-phone="confirm">Yes, that's my number</button>
        <button type="button" class="btn btn-secondary btn-sm" data-phone="edit">Use a different number</button>
      </div>`;
  }

  function renderPreparation() {
    const prep = preparationFor(state.protocol);
    const sc = state.screening;
    $("#prep-title").textContent = prep.title;
    const items = flagged();
    const urgent = items.filter((q) => q.urgent);
    const other = items.filter((q) => !q.urgent);
    const notes = notesFor();
    const comments = sc.comments.trim();

    $("#prep-body").innerHTML = `
      <p class="prep-intro">${esc(prep.intro)}</p>
      ${urgent.length ? `
      <div class="callback">
        <h3>One of our team will call you</h3>
        <p>Some of your answers need a quick conversation before your scan. A member of our care team will call you before your appointment to talk them through.</p>
        <p class="callback-sub">We'll talk about:</p>
        <ul class="prep-list">${urgent.map((q) => `<li>${esc(q.instruction)}</li>`).join("")}</ul>
        <div class="phone-box" id="phone-box">${phoneHtml()}</div>
      </div>` : ""}
      ${other.length ? `
      <div class="prep-personal">
        <h3>Based on your answers</h3>
        <ul class="prep-list">${other.map((q) => `<li>${esc(q.instruction)}</li>`).join("")}</ul>
      </div>` : ""}
      ${notes.length || comments ? `
      <div class="prep-notes">
        <h3>Your notes for the care team</h3>
        <p class="muted">Your care team has these notes and will add any extra instructions here before your appointment.</p>
        <ul>${notes.map((q) => `<li><span class="note-q">${esc(q.question)}</span><q>${esc(sc.notes[q.id].trim())}</q></li>`).join("")}
          ${comments ? `<li><span class="note-q">Other comments</span><q>${esc(comments)}</q></li>` : ""}</ul>
      </div>` : ""}
      ${!items.length ? `<div class="prep-personal"><p>Your pre-screen answers don't add anything extra, so the instructions below are all you need.</p></div>` : ""}
      <div class="prep-groups">${prep.groups
        .map((g) => `<div class="prep-group"><h3>${esc(g.heading)}</h3><ul class="prep-list">${g.items.map((t) => `<li>${esc(t)}</li>`).join("")}</ul></div>`)
        .join("")}</div>
      <p class="prep-sources">Adapted from patient information on <a href="https://www.radiologyinfo.org/en/info/how-to-prepare-for-mri-exam" target="_blank" rel="noopener">RadiologyInfo.org<span class="visually-hidden"> (opens in a new tab)</span></a>.</p>`;
  }

  function renderChecklist() {
    const done = new Set([...document.querySelectorAll("#checklist input:checked")].map((i) => i.dataset.item));
    const extra = flagged().some((q) => q.urgent) ? ["Answer our call about your pre-screen form"] : [];
    const items = DATA.checklist.concat(extra, flagged().map((q) => q.checklist).filter(Boolean));
    $("#checklist").innerHTML = [...new Set(items)]
      .map((t, i) => `<li><label for="chk-${i}"><input type="checkbox" id="chk-${i}" data-item="${esc(t)}"${done.has(t) ? " checked" : ""}><span>${esc(t)}</span></label></li>`)
      .join("");
  }

  function initScreening() {
    const form = $("#screening-form");
    form.addEventListener("change", (e) => {
      const input = e.target;
      if (input.type !== "radio") return;
      const id = input.name.slice(3);
      state.screening.answers[id] = input.value;
      const q = $(`#sq-${id}`);
      q.classList.remove("is-invalid");
      const details = q.querySelector(".q-details");
      if (details) details.hidden = input.value !== "yes";
      updateProgress();
      const msg = $("#screening-message");
      if (msg.innerHTML) {
        const left = missingQuestions();
        msg.innerHTML = left.length
          ? `<strong>Please answer every question.</strong> Still to answer: ${left.length === 1 ? "question" : "questions"} ${left.join(", ")}.`
          : "";
      }
    });
    form.addEventListener("input", (e) => {
      if (e.target.dataset.note) state.screening.notes[e.target.dataset.note] = e.target.value;
      if (e.target.id === "screening-comments") state.screening.comments = e.target.value;
    });
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const sc = state.screening;
      const missing = missingQuestions();
      DATA.screening.forEach((q) => $(`#sq-${q.id}`).classList.toggle("is-invalid", !sc.answers[q.id]));
      const msg = $("#screening-message");
      if (missing.length) {
        msg.innerHTML = `<strong>Please answer every question.</strong> Still to answer: ${missing.length === 1 ? "question" : "questions"} ${missing.join(", ")}.`;
        $(`#sq-${DATA.screening[missing[0] - 1].id} input`).focus();
        return;
      }
      msg.innerHTML = "";
      $("#screening-send").disabled = true;
      sc.sent = true;
      const ok = await runGeneration();
      if (!ok) return;
      confirmBooking();
    });
    $("#gen-dialog").addEventListener("cancel", (e) => e.preventDefault()); // can't be dismissed mid-way

    const prepEl = $("#preparation");
    prepEl.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-phone]");
      if (!btn) return;
      const sc = state.screening;
      const action = btn.dataset.phone;
      if (action === "edit") { sc.prevPhoneStatus = sc.phoneStatus; sc.phoneStatus = "editing"; }
      else if (action === "cancel") sc.phoneStatus = sc.prevPhoneStatus || "pending";
      else sc.phoneStatus = "confirmed";
      $("#phone-box").innerHTML = phoneHtml();
      const focusEl = $("#phone-box input, #phone-box button");
      if (focusEl) focusEl.focus();
      if (action === "confirm") U.toast(`Thanks. We'll call you on ${sc.phone}.`);
    });
    prepEl.addEventListener("submit", (e) => {
      if (!e.target.matches("[data-phone-form]")) return;
      e.preventDefault();
      const input = $("#phone-input");
      const digits = input.value.replace(/\D/g, "");
      if (digits.length < 10 || digits.length > 15) {
        input.setAttribute("aria-invalid", "true");
        $("#phone-error").textContent = "Enter a phone number with at least 10 digits.";
        input.focus();
        return;
      }
      state.screening.phone = input.value.trim();
      state.screening.phoneStatus = "confirmed";
      $("#phone-box").innerHTML = phoneHtml();
      $("#phone-box button").focus();
      U.toast(`Thanks. We'll call you on ${state.screening.phone}.`);
    });
  }

  /* ---------- Booking, rescheduling and confirmation ---------- */
  // Bookings made this session, by requisition, so a patient can come back and change the time.
  const bookings = {};

  function slotStillValid() {
    const date = state.selectedDate && U.parseKey(state.selectedDate);
    return !!(date && state.selectedTime && dayInfo(date).times.includes(state.selectedTime));
  }

  function onBookClick() {
    if (!slotStillValid()) { renderSummary(); return; }
    if (state.mode === "reschedule") {
      const b = state.booking;
      const same = U.dateKey(b.date) === state.selectedDate && b.time === state.selectedTime;
      b.date = U.parseKey(state.selectedDate);
      b.time = state.selectedTime;
      state.mode = "new";
      renderConfirmation();
      showScreen("confirm");
      U.toast(same ? "Your appointment time hasn't changed." : `Your appointment is now ${U.formatShortDate(b.date)} at ${U.formatTime(b.time)}.`);
      return;
    }
    showPrescreen();
  }

  function confirmBooking() {
    state.booking = {
      reference: "BK-" + String(Math.floor(10000 + Math.random() * 90000)),
      date: U.parseKey(state.selectedDate),
      time: state.selectedTime
    };
    bookings[state.referral.id] = { booking: state.booking, screening: state.screening };
    renderConfirmation();
    showScreen("confirm");
  }

  function openExisting(referral) {
    const saved = bookings[referral.id];
    state.referral = referral;
    state.protocol = protocolFor(referral);
    state.booking = saved.booking;
    state.screening = saved.screening;
    state.mode = "new";
    renderConfirmation();
    showScreen("confirm");
    U.toast("Welcome back. You can change your appointment time from this page.");
  }

  function startReschedule() {
    const b = state.booking;
    state.mode = "reschedule";
    state.selectedDate = U.dateKey(b.date);
    state.selectedTime = b.time;
    state.viewMonth = new Date(b.date.getFullYear(), b.date.getMonth(), 1);
    state.focusKey = state.selectedDate;
    renderBookingMode();
    renderCalendar();
    renderTimes();
    renderSummary();
    showScreen("booking");
  }

  function renderBookingMode() {
    const re = state.mode === "reschedule";
    $("#booking-title").textContent = re ? "Change your appointment time" : "Choose your MRI appointment";
    $("#reschedule-note").textContent = re
      ? `Your current appointment is ${U.formatShortDate(state.booking.date)} at ${U.formatTime(state.booking.time)}. Choose a new date and time. You won't need to fill in the pre-screen form again.`
      : "";
    $("#book-btn").textContent = re ? "Save new time" : "Continue to pre-screen form";
    $("#keep-btn").hidden = !re;
    $("#book-fine").hidden = re;
    $("#not-you").hidden = re;
  }

  function arrivalTime(hhmm) {
    const [h, m] = hhmm.split(":").map(Number);
    const t = h * 60 + m - 30;
    return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
  }

  function renderConfirmation() {
    const ref = state.referral;
    const b = state.booking;
    const loc = DATA.site.location;

    $("#confirm-title").textContent = `You’re booked, ${ref.patientFirstName}.`;
    $("#appt-card").innerHTML = `
      <div class="appt-icon" aria-hidden="true">${ICONS.calendar}</div>
      <div class="appt-body">
        <h2>${esc(ref.requestedExam)}</h2>
        <ul class="appt-facts">
          <li>${ICONS.calendar}<span>${esc(U.formatShortDate(b.date))} · <strong>${esc(U.formatTime(b.time))}</strong></span></li>
          <li>${ICONS.pin}<span>${esc(loc.name)}</span></li>
          <li>${ICONS.info}<span><strong>Arrive by ${esc(U.formatTime(arrivalTime(b.time)))}</strong> (30 minutes early) to check in and change</span></li>
          <li>${ICONS.check}<span>Pre-screen form sent</span></li>
        </ul>
        <div class="actions">
          <a href="#preparation" class="btn btn-primary" data-action="view-prep">View your instructions ${ICONS.arrow}</a>
          <button type="button" class="btn btn-secondary" data-action="reschedule">Change date or time</button>
          <button type="button" class="text-link" data-action="details">Appointment details</button>
        </div>
      </div>`;

    renderPreparation();
    $("#checklist").innerHTML = "";
    renderChecklist();

    $("#faq-list").innerHTML = DATA.faqs
      .map((f) => `
        <details class="faq-item">
          <summary>${esc(f.question)}${ICONS.chevron}</summary>
          <div class="faq-body"><p>${esc(f.answer)}</p></div>
        </details>`)
      .join("");

    $("#details-list").innerHTML = [
      ["Booking reference", b.reference],
      ["Name", ref.patient],
      ["Date of birth", U.formatLongDate(U.parseKey(ref.dob)).replace(/^[A-Za-z]+, /, "")],
      ["Requisition", ref.id + (ref.isUploadSample ? " (sample referral)" : "")],
      ["Referred by", ref.referredBy],
      ["Examination", ref.requestedExam],
      ["Date", U.formatLongDate(b.date)],
      ["Time", U.formatTime(b.time)],
      ["Location", `${loc.name}, ${loc.address}`],
      ["Arrival", `${U.formatTime(arrivalTime(b.time))} (30 minutes before your appointment)`],
      ["Cost", "No payment is requested online"]
    ].map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("");

    setActiveTab("#appointment");
  }

  function setActiveTab(hash) {
    document.querySelectorAll(".tabs .tab").forEach((t) => {
      if (t.getAttribute("href") === hash) t.setAttribute("aria-current", "true");
      else t.removeAttribute("aria-current");
    });
  }

  function jumpTo(hash) {
    const target = $(hash);
    if (!target) return;
    setActiveTab(hash);
    target.scrollIntoView({ block: "start" });
    if (hash !== "#appointment") target.focus({ preventScroll: true });
    else $("#confirm-title").focus({ preventScroll: true });
  }

  function initConfirm() {
    document.querySelectorAll(".tabs .tab, .extras-list a").forEach((a) =>
      a.addEventListener("click", (e) => {
        e.preventDefault();
        jumpTo(a.getAttribute("href"));
      })
    );
  }

  /* =========================================================
   * Shared actions, dialogs, reset
   * ======================================================= */
  function resetDemo() {
    genToken++;
    Object.assign(state, { referral: null, protocol: null, selectedDate: null, selectedTime: null, booking: null, screening: null, mode: "new" });
    $("#find-form").reset();
    $("#find-message").innerHTML = "";
    $("#name-group").hidden = false;
    $("#req-mode-note").textContent = "";
    document.querySelectorAll("#find-form [aria-invalid]").forEach((el) => el.removeAttribute("aria-invalid"));
    showScreen("find");
  }

  function initActions() {
    document.addEventListener("click", (e) => {
      const el = e.target.closest("[data-action]");
      if (!el) return;
      switch (el.dataset.action) {
        case "view-prep":
          e.preventDefault();
          jumpTo("#preparation");
          break;
        case "details":
          $("#details-dialog").showModal();
          break;
        case "reschedule":
          startReschedule();
          break;
        case "back-to-booking":
          showScreen("booking");
          break;
        case "restart":
          resetDemo();
          break;
        case "print":
          window.print();
          break;
        case "open-guide":
          window.QuestionGuide.open();
          break;
      }
    });

    document.querySelectorAll("dialog").forEach((dlg) => {
      dlg.addEventListener("click", (e) => {
        if (e.target.closest("[data-close]")) return dlg.close();
        if (e.target === dlg) {
          // Only close for clicks on the backdrop, not the dialog's own padding.
          const r = dlg.getBoundingClientRect();
          const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
          if (!inside) dlg.close();
        }
      });
    });
  }

  /* ---------- Boot ---------- */
  document.addEventListener("DOMContentLoaded", () => {
    $("#prototype-notice").textContent = DATA.site.prototypeNotice;
    initFind();
    initBooking();
    initConfirm();
    initScreening();
    initActions();
    window.QuestionGuide.init();
    showScreen("find", { focus: false });
  });
})();
