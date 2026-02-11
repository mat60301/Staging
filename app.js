// Prototype "session" stored in localStorage
const SESSION_KEY = "gvw_member_email";

const byId = (id) => document.getElementById(id);

// Storage helpers
const setMemberEmail = (email) => localStorage.setItem(SESSION_KEY, email);
const getMemberEmail = () => localStorage.getItem(SESSION_KEY) || "";
const clearMemberEmail = () => localStorage.removeItem(SESSION_KEY);

// Landing page: sign-in popover behavior
(() => {
  const btn = byId("memberSignInBtn");
  const popover = byId("signInPopover");
  const form = byId("signInForm");
  const emailInput = byId("signInEmail");
  const passwordInput = byId("signInPassword");

  // Not on the landing page
  if (!btn || !popover) return;

  const setOpen = (isOpen) => {
    popover.hidden = !isOpen;
    btn.setAttribute("aria-expanded", String(isOpen));
    if (isOpen && emailInput) setTimeout(() => emailInput.focus(), 0);
  };

  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    setOpen(popover.hidden); // toggle
  });

  popover.addEventListener("click", (e) => e.stopPropagation());

  document.addEventListener("click", () => {
    if (!popover.hidden) setOpen(false);
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !popover.hidden) setOpen(false);
  });

  form?.addEventListener("submit", (e) => {
    e.preventDefault();

    const email = (emailInput?.value || "").trim();
    const password = passwordInput?.value || "";
    if (!email || !password) return;

    setMemberEmail(email);

    if (passwordInput) passwordInput.value = "";
    setOpen(false);

    window.location.href = "member.html";
  });
})();

// Member page: enforce "session" + show email + greeting + logout + ticker
(() => {
  const memberEmailEl = byId("memberEmail");
  const greetingEl = byId("memberGreeting");
  const logoutBtn = byId("logoutBtn");

  // Not on member.html
  if (!memberEmailEl) return;

  const email = getMemberEmail();
  if (!email) {
    window.location.href = "index.html";
    return;
  }

  memberEmailEl.textContent = email;

  // Greeting: derive name from email (prototype)
  if (greetingEl) {
    const name = email.split("@")[0] || "there";
    greetingEl.textContent = `Hello ${name}!`;
  }

  logoutBtn?.addEventListener("click", () => {
    clearMemberEmail();
    window.location.href = "index.html";
  });

  // News ticker: seamless loop, never empty, no hitch
  (() => {
    const ticker = document.querySelector(".member-news-ticker");
    const track = document.querySelector(".member-news-track");
    if (!ticker || !track) return;

    const items = Array.from(track.querySelectorAll(".member-news-item"));
    if (items.length < 2) return; // needs at least 2 copies

    let offset = 0;
    let last = performance.now();
    const speed = 60; // px/sec

    const layout = () => {
      const w = ticker.clientWidth;

      // Force each item to be exactly the visible ticker width to avoid mid-bar duplicates
      for (const el of items) {
        el.style.flex = "0 0 auto";
        el.style.minWidth = `${w}px`;
        el.style.paddingRight = "0";
      }

      offset = 0;
      track.style.transform = "translateX(0px)";
    };

    const step = (now) => {
      const dt = (now - last) / 1000;
      last = now;

      const w = ticker.clientWidth;
      offset -= speed * dt;

      // Wrap when the first item has fully exited
      if (offset <= -w) offset += w;

      track.style.transform = `translateX(${offset}px)`;
      requestAnimationFrame(step);
    };

    layout();
    window.addEventListener("resize", layout, { passive: true });
    requestAnimationFrame(step);
  })();
})();
// Tabs: right column content swap (strict)
(() => {
  const rightCol = document.querySelector(".member-col-right");
  if (!rightCol) return;

  const tablist = rightCol.querySelector(".member-tabs[role='tablist']");
  if (!tablist) return;

  const tabs = Array.from(tablist.querySelectorAll("[role='tab']"));
  const panels = Array.from(rightCol.querySelectorAll(".member-tabpanel[role='tabpanel']"));

  if (!tabs.length || !panels.length) return;

  const hideAllPanels = () => {
    for (const p of panels) p.hidden = true;
  };

  const activate = (tab) => {
    const targetId = tab.getAttribute("aria-controls");
    if (!targetId) return;

    // Update tabs
    for (const t of tabs) {
      const isSelected = t === tab;
      t.setAttribute("aria-selected", String(isSelected));
      t.tabIndex = isSelected ? 0 : -1;
    }

    // Show only the matching panel
    hideAllPanels();
    const panel = rightCol.querySelector(`#${CSS.escape(targetId)}`);
    if (panel) panel.hidden = false;
  };

  tablist.addEventListener("click", (e) => {
    const tab = e.target.closest("[role='tab']");
    if (!tab) return;
    activate(tab);
    tab.focus();
  });

  tablist.addEventListener("keydown", (e) => {
    const currentIndex = tabs.findIndex((t) => t.getAttribute("aria-selected") === "true");
    if (currentIndex === -1) return;

    const prevKey = e.key === "ArrowLeft" || e.key === "ArrowUp";
    const nextKey = e.key === "ArrowRight" || e.key === "ArrowDown";

    if (!prevKey && !nextKey && e.key !== "Home" && e.key !== "End") return;

    e.preventDefault();

    let nextIndex = currentIndex;
    if (prevKey) nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
    if (nextKey) nextIndex = (currentIndex + 1) % tabs.length;
    if (e.key === "Home") nextIndex = 0;
    if (e.key === "End") nextIndex = tabs.length - 1;

    activate(tabs[nextIndex]);
    tabs[nextIndex].focus();
  });

  // Force a clean initial state
  const initiallySelected = tabs.find((t) => t.getAttribute("aria-selected") === "true") || tabs[0];
  hideAllPanels();
  activate(initiallySelected);
})();
// Achievements: anchored award popover
(() => {
  const popover = document.getElementById("awardPopover");
  if (!popover) return;

  const card = popover.querySelector(".award-popover-card");
  const titleEl = document.getElementById("awardPopoverTitle");
  const descEl = document.getElementById("awardPopoverDesc");

  let lastFocus = null;

  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

  const openPopover = (btn, title, desc) => {
    lastFocus = btn;

    if (titleEl) titleEl.textContent = title || "Achievement";
    if (descEl) descEl.textContent = desc || "";

    popover.hidden = false;
    popover.setAttribute("aria-hidden", "false");

    // Measure & position
    const r = btn.getBoundingClientRect();

    // Temporarily move off-screen to measure card size
    popover.style.left = "-9999px";
    popover.style.top = "-9999px";

    requestAnimationFrame(() => {
      const cardRect = card.getBoundingClientRect();
      const padding = 10;
      const offsetY = 5; // space above icon

      // Center above the clicked icon
      let left = r.left + r.width / 2 - cardRect.width / 2;
      let top = r.top - cardRect.height - offsetY;

      // If not enough room above, place below (still anchored nicely)
      if (top < padding) {
        top = r.bottom + offsetY;
        // (Arrow will still be at bottom; if you want, we can flip arrow later.)
      }

      // Clamp within viewport
      left = clamp(left, padding, window.innerWidth - cardRect.width - padding);
      top = clamp(top, padding, window.innerHeight - cardRect.height - padding);

      popover.style.left = `${left}px`;
      popover.style.top = `${top}px`;

      // Focus close for keyboard users
      popover.querySelector("[data-award-close='button']")?.focus();
    });
  };

  const closePopover = () => {
    if (popover.hidden) return;
    popover.hidden = true;
    popover.setAttribute("aria-hidden", "true");

    if (lastFocus && typeof lastFocus.focus === "function") lastFocus.focus();
  };

  // Open on award click
  document.addEventListener("click", (e) => {
    const btn = e.target.closest(".member-award-btn");
    if (!btn) return;

    const title = btn.getAttribute("data-award-title") || "Achievement";
    const desc = btn.getAttribute("data-award-desc") || "";
    openPopover(btn, title, desc);
  });

  // Close button
  popover.addEventListener("click", (e) => {
    if (e.target.closest("[data-award-close]")) closePopover();
  });

  // Click outside closes
  document.addEventListener("mousedown", (e) => {
    if (popover.hidden) return;
    if (e.target.closest(".award-popover-card")) return;
    if (e.target.closest(".member-award-btn")) return; // clicking another award will reopen
    closePopover();
  });

  // Escape closes
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closePopover();
  });

  // Reposition on resize/scroll (so it stays near the icon)
  const repositionOnChange = () => closePopover();
  window.addEventListener("resize", repositionOnChange, { passive: true });
  window.addEventListener("scroll", repositionOnChange, { passive: true });
})();
