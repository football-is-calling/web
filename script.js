(() => {
  const links = window.FIC_LINKS || {};
  // a step's link in links.js; a required step without one yet is coming soon, not asked for
  const stepLink = { group: "facebookGroup", instagram: "instagram", fanspage: "fanspage" };
  const requiredSteps = ["group"].filter((name) => links[stepLink[name]]);
  const words = ["nol", "satu", "dua", "tiga"];
  const stepNames = ["instagram", "fanspage", "group"];
  const storageKey = "fic-landing-checklist-v1";
  const cards = new Map(stepNames.map((name) => [name, document.querySelector(`[data-step="${name}"]`)]));
  const count = document.getElementById("progress-count");
  const fill = document.getElementById("progress-fill");
  const message = document.getElementById("gate-message");
  const note = document.getElementById("gate-note");
  const testLink = document.getElementById("play-test-link");
  const testLabel = document.getElementById("test-button-label");
  const toast = document.getElementById("toast");
  const total = document.getElementById("progress-total");
  for (const [name, card] of cards) {
    if (links[stepLink[name]]) continue;
    card.classList.add("is-soon");
    const tag = card.querySelector(".step-status");
    tag.textContent = "SEGERA";
    tag.className = "step-status soon";
    card.querySelectorAll(".step-link, .mark-done").forEach((el) => {
      el.setAttribute("aria-disabled", "true");
      if (el.tagName === "BUTTON") el.disabled = true;
    });
  }
  let toastTimer;
  let state = readState();

  function readState() {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || "{}");
      return Object.fromEntries(stepNames.map((name) => [name, saved[name] === true]));
    } catch {
      return Object.fromEntries(stepNames.map((name) => [name, false]));
    }
  }

  function writeState() {
    try { localStorage.setItem(storageKey, JSON.stringify(state)); } catch { /* The page still works without storage. */ }
  }

  function showToast(text) {
    toast.textContent = text;
    toast.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 3300);
  }

  function render() {
    for (const [name, card] of cards) {
      card.classList.toggle("is-done", state[name]);
      card.querySelector(".mark-done").setAttribute("aria-pressed", String(state[name]));
    }

    const completed = requiredSteps.filter((name) => state[name]).length;
    const allDone = completed === requiredSteps.length;
    count.textContent = String(completed);
    if (total) total.textContent = String(requiredSteps.length);
    fill.style.width = `${(completed / requiredSteps.length) * 100}%`;

    if (allDone && links.playTest) {
      testLink.href = links.playTest;
      testLink.target = "_blank";
      testLink.rel = "noopener noreferrer";
      testLink.setAttribute("aria-disabled", "false");
      testLink.classList.remove("is-locked");
      message.textContent = "Mantap. Akses test sudah kebuka — sampai ketemu di lapangan.";
      testLabel.textContent = "GABUNG TEST PLAY STORE";
      note.textContent = "Link test terbuka di tab baru.";
    } else if (allDone) {
      testLink.href = "#";
      testLink.removeAttribute("target");
      testLink.setAttribute("aria-disabled", "true");
      testLink.classList.add("is-locked");
      message.textContent = "Syarat wajib beres. Link test Play Store tinggal dipasang.";
      testLabel.textContent = "LINK TEST MENYUSUL";
      note.textContent = "URL Play Store test belum ditambahkan.";
    } else {
      testLink.href = "#";
      testLink.removeAttribute("target");
      testLink.setAttribute("aria-disabled", "true");
      testLink.classList.add("is-locked");
      message.textContent = `Selesaikan ${requiredSteps.length - completed} syarat wajib untuk buka akses test.`;
      testLabel.textContent = "BELUM SIAP, COACH";
      note.textContent = `Tandai ${words[requiredSteps.length] || requiredSteps.length} syarat wajib di atas setelah selesai.`;
    }
  }

  // On Android a link to Facebook or Instagram opens their app when it is there (an intent: URL, the page itself
  // when the app is not); elsewhere, and for anything else, the link opens in a new tab. (iOS opens the apps from
  // the https link by itself when they are installed.)
  const android = /Android/i.test(navigator.userAgent);
  const APPS = {
    "facebook.com": "com.facebook.katana", "www.facebook.com": "com.facebook.katana", "m.facebook.com": "com.facebook.katana",
    "instagram.com": "com.instagram.android", "www.instagram.com": "com.instagram.android",
  };
  function appLink(url) {
    if (!android) return "";
    try {
      const u = new URL(url);
      const pkg = APPS[u.hostname];
      if (!pkg) return "";
      return `intent://${u.host}${u.pathname}${u.search}#Intent;scheme=https;package=${pkg};S.browser_fallback_url=${encodeURIComponent(url)};end`;
    } catch {
      return "";
    }
  }

  document.querySelectorAll("[data-link]").forEach((element) => {
    const key = element.dataset.link;
    const destination = links[key];
    if (!destination && key !== "playTest") element.classList.add("is-soon");
    if (destination && key !== "playTest") {
      const app = appLink(destination);
      element.href = app || destination;
      if (app) element.removeAttribute("target");
      else { element.target = "_blank"; element.rel = "noopener noreferrer"; }
    }
    element.addEventListener("click", (event) => {
      if (!destination) {
        event.preventDefault();
        if (key !== "playTest") showToast("Segera hadir. Pantau grup Facebook untuk kabarnya.");
        return;
      }
      if (key === "playTest" && requiredSteps.some((name) => !state[name])) {
        event.preventDefault();
        showToast("Selesaikan syarat wajib dulu, Coach.");
      }
    });
  });

  cards.forEach((card, name) => {
    card.querySelector(".mark-done").addEventListener("click", () => {
      state[name] = !state[name];
      writeState();
      render();
    });
  });

  render();

  // the hero's clip stands still for those who asked for less motion
  const heroVideo = document.querySelector(".hero-video");
  const still = window.matchMedia("(prefers-reduced-motion: reduce)");
  function heroMotion() {
    if (!heroVideo) return;
    if (still.matches) heroVideo.pause();
    else heroVideo.play().catch(() => { /* the poster stays */ });
  }
  still.addEventListener("change", heroMotion);
  heroMotion();

  // the phone's bottom call steps aside while the checklist is on screen
  const mobileCta = document.querySelector(".mobile-cta");
  const join = document.getElementById("join");
  if (mobileCta && join && "IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => mobileCta.classList.toggle("is-hidden", entry.isIntersecting), { threshold: 0.05 }).observe(join);
  }
})();
