/*
 * Optional AI integration point — DISABLED by default.
 * ---------------------------------------------------------------
 * The question guide works entirely from the rule-based FAQ in data.js.
 * This file only marks where a future, reviewed AI service could plug in.
 *
 * Rules for anyone enabling it:
 *   - Never put an API key in this file or anywhere in a static site.
 *     Call your own server-side proxy that holds the key.
 *   - Get clinical and privacy review before patients see AI answers.
 *   - Label AI answers differently from "From this site's FAQ".
 *
 * Nothing here fakes or simulates AI output. While `enabled` is false,
 * `ask()` refuses and the guide falls back to the FAQ.
 */
window.MRIAI = (function () {
  "use strict";

  const config = {
    enabled: false,
    // Example: "https://your-proxy.example/api/mri-questions" (your own backend).
    endpoint: "",
    timeoutMs: 15000
  };

  function isEnabled() {
    return config.enabled === true && typeof config.endpoint === "string" && config.endpoint.startsWith("https://");
  }

  function statusText() {
    return isEnabled()
      ? "AI integration point: configured (answers must be labelled as AI and reviewed)."
      : "AI integration point: disabled. No AI service is connected; all answers come from this site's FAQ.";
  }

  /**
   * Send a question to a configured proxy. Expected response JSON:
   *   { "answer": string, "sources": [string] }
   * Returns null when disabled. Callers must treat null as "use the FAQ fallback".
   */
  async function ask(question) {
    if (!isEnabled()) return null;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), config.timeoutMs);
    try {
      const res = await fetch(config.endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question }),
        signal: controller.signal
      });
      if (!res.ok) return null;
      const data = await res.json();
      return typeof data.answer === "string" ? data : null;
    } catch (err) {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  return { isEnabled, statusText, ask };
})();
