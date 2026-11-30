import { useEffect } from "react";
import { useLocation } from "wouter";
import { animate } from "animejs";

const REVEAL = ".landing-copy, .auth-card, .hero-note, .metric-card, .start-card, .side-panel, .notice-banner, .history-row, .question-panel, .progress-wrap, .legal-card, .submission-summary, .window-card, .admin-login, .return-warning, .form-error";
const PRESS = "button, .primary-button, .secondary-button, .submit-button, .nav-link, .icon-button";

function reducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function MotionLayer() {
  const [location] = useLocation();

  useEffect(() => {
    if (reducedMotion()) return;
    const cleanups: Array<() => void> = [];

    document.querySelectorAll<HTMLElement>(".live-dot i, .pulse-dot, .save-dot").forEach(dot => {
      const animation = animate(dot, {
        scale: [1, 1.55, 1],
        opacity: [1, 0.45, 1],
        duration: 1500,
        loop: true,
        ease: "inOutSine",
      });
      cleanups.push(() => animation.revert());
    });

    document.querySelectorAll<HTMLElement>(".eyebrow-line").forEach(line => {
      const animation = animate(line, {
        scaleX: [0, 1],
        duration: 700,
        ease: "outExpo",
      });
      cleanups.push(() => animation.revert());
    });

    const seen = new WeakSet<Element>();
    const observer = new IntersectionObserver(entries => {
      const fresh = entries.filter(entry => entry.isIntersecting && !seen.has(entry.target)).map(entry => entry.target);
      fresh.forEach(node => {
        seen.add(node);
        observer.unobserve(node);
      });
      fresh.forEach((node, index) => {
        animate(node, {
          opacity: [0, 1],
          translateY: [16, 0],
          delay: index * 70,
          duration: 560,
          ease: "outCubic",
        });
      });
    }, { threshold: 0.16 });
    document.querySelectorAll(REVEAL).forEach(node => observer.observe(node));
    cleanups.push(() => observer.disconnect());

    const onPress = (event: Event) => {
      const target = event.target instanceof Element ? event.target.closest(PRESS) : null;
      if (!(target instanceof HTMLElement) || target.hasAttribute("disabled") || target.getAttribute("aria-disabled") === "true") return;
      animate(target, { scale: [0.96, 1], duration: 320, ease: "outQuad" });
    };
    document.addEventListener("pointerdown", onPress);
    cleanups.push(() => document.removeEventListener("pointerdown", onPress));

    const markInfo = (node: Element) => {
      if (!(node instanceof HTMLElement) || node.dataset.motionInfo === "1") return;
      if (!node.matches(".form-error, .return-warning, .notice-banner, .hero-note")) return;
      node.dataset.motionInfo = "1";
      animate(node, {
        translateX: node.matches(".form-error, .return-warning") ? [0, -7, 7, -3, 3, 0] : [0, 0],
        opacity: [0, 1],
        duration: node.matches(".form-error, .return-warning") ? 520 : 420,
        ease: "outQuad",
      });
    };
    document.querySelectorAll(".form-error, .return-warning, .notice-banner, .hero-note").forEach(markInfo);
    const mutations = new MutationObserver(records => {
      for (const record of records) {
        record.addedNodes.forEach(node => {
          if (!(node instanceof Element)) return;
          markInfo(node);
          node.querySelectorAll(".form-error, .return-warning, .notice-banner, .hero-note").forEach(markInfo);
        });
      }
    });
    mutations.observe(document.body, { childList: true, subtree: true });
    cleanups.push(() => mutations.disconnect());

    const meter = document.querySelector(".progress-segments .active");
    if (meter) {
      const animation = animate(meter, { scaleY: [0.72, 1], duration: 380, ease: "outExpo" });
      cleanups.push(() => animation.revert());
    }

    let lastPrompt = document.querySelector(".question-panel h2")?.textContent ?? "";
    const questions = new MutationObserver(() => {
      const panel = document.querySelector(".question-panel");
      const prompt = panel?.querySelector("h2")?.textContent ?? "";
      if (!panel || !prompt || prompt === lastPrompt) return;
      lastPrompt = prompt;
      animate(panel, { opacity: [0.35, 1], translateX: [18, 0], duration: 360, ease: "outCubic" });
      const active = document.querySelector(".progress-segments .active");
      if (active) animate(active, { scale: [0.94, 1], duration: 280, ease: "outQuad" });
    });
    questions.observe(document.body, { childList: true, subtree: true, characterData: true });
    cleanups.push(() => questions.disconnect());

    return () => cleanups.forEach(cleanup => cleanup());
  }, [location]);

  return null;
}
