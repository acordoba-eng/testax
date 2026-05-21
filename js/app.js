/**
 * PAE Sprint Review — SPA interactions
 */
(function () {
  "use strict";

  const yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* ---- Base URL Path (para subpath del ALB) ---- */
  const baseUrlMeta = document.querySelector('meta[name="base-url-path"]');
  const API_BASE = baseUrlMeta ? baseUrlMeta.getAttribute("content") : "";

  /* ---- Sticky header shadow ---- */
  const header = document.querySelector(".site-header");
  function onScroll() {
    if (!header) return;
    header.classList.toggle("is-scrolled", window.scrollY > 12);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---- Mobile nav ---- */
  const navToggle = document.querySelector(".nav-toggle");
  const siteNav = document.getElementById("site-nav");
  if (navToggle && siteNav) {
    navToggle.addEventListener("click", () => {
      const open = navToggle.getAttribute("aria-expanded") === "true";
      navToggle.setAttribute("aria-expanded", String(!open));
      siteNav.classList.toggle("is-open", !open);
    });
    siteNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        navToggle.setAttribute("aria-expanded", "false");
        siteNav.classList.remove("is-open");
      });
    });
  }

  /* ---- Tabs ---- */
  const tabsRoot = document.querySelector("[data-tabs]");

  function activateTabByName(name) {
    if (!tabsRoot) return;
    const tabButtons = tabsRoot.querySelectorAll(".tabs__tab");
    const panels = tabsRoot.querySelectorAll(".tabs__panel");
    const idx =
      name === "solution" ? 1 : name === "architecture" ? 2 : 0;

    tabButtons.forEach((btn, i) => {
      const isActive = i === idx;
      btn.classList.toggle("is-active", isActive);
      btn.setAttribute("aria-selected", String(isActive));
      if (isActive) btn.focus({ preventScroll: true });
    });

    panels.forEach((panel, i) => {
      const isActive = i === idx;
      panel.classList.toggle("is-active", isActive);
      if (isActive) {
        panel.removeAttribute("hidden");
      } else {
        panel.setAttribute("hidden", "");
      }
    });
  }

  if (tabsRoot) {
    const tabButtons = tabsRoot.querySelectorAll(".tabs__tab");

    tabButtons.forEach((btn, index) => {
      btn.addEventListener("click", () => {
        const name = btn.dataset.tab || "challenges";
        activateTabByName(name);
      });
    });

    tabsRoot.addEventListener("keydown", (e) => {
      const keys = ["ArrowLeft", "ArrowRight", "Home", "End"];
      if (!keys.includes(e.key)) return;
      const buttons = Array.from(tabButtons);
      const current = buttons.findIndex((b) => b.classList.contains("is-active"));
      let next = current;
      if (e.key === "ArrowRight") next = (current + 1) % buttons.length;
      if (e.key === "ArrowLeft") next = (current - 1 + buttons.length) % buttons.length;
      if (e.key === "Home") next = 0;
      if (e.key === "End") next = buttons.length - 1;
      e.preventDefault();
      buttons[next].click();
      buttons[next].focus();
    });

    document.querySelectorAll('a[data-tab-target="architecture"]').forEach((link) => {
      link.addEventListener("click", (e) => {
        e.preventDefault();
        const target = document.getElementById("arquitectura-section");
        activateTabByName("architecture");
        if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });
  }

  /* ---- Carousel ---- */
  const carousel = document.querySelector("[data-carousel]");
  if (carousel) {
    const track = carousel.querySelector("[data-carousel-track]");
    const slides = track ? Array.from(track.children) : [];
    const prevBtn = carousel.querySelector(".carousel__nav--prev");
    const nextBtn = carousel.querySelector(".carousel__nav--next");
    const dotsWrap = carousel.querySelector("[data-carousel-dots]");
    let index = 0;

    function renderDots() {
      if (!dotsWrap) return;
      dotsWrap.innerHTML = "";
      slides.forEach((_, i) => {
        const dot = document.createElement("button");
        dot.type = "button";
        dot.className = "carousel__dot" + (i === index ? " is-active" : "");
        dot.setAttribute("aria-label", `Ir a diapositiva ${i + 1}`);
        dot.addEventListener("click", () => {
          index = i;
          update();
        });
        dotsWrap.appendChild(dot);
      });
    }

    function update() {
      if (track) {
        track.style.transform = `translateX(-${index * 100}%)`;
      }
      slides.forEach((s, i) => s.classList.toggle("is-active", i === index));
      renderDots();
    }

    if (prevBtn) prevBtn.addEventListener("click", () => {
      index = (index - 1 + slides.length) % slides.length;
      update();
    });
    if (nextBtn) nextBtn.addEventListener("click", () => {
      index = (index + 1) % slides.length;
      update();
    });

    update();

    let autoplay = setInterval(() => {
      index = (index + 1) % slides.length;
      update();
    }, 7000);

    carousel.addEventListener("mouseenter", () => {
      clearInterval(autoplay);
    });
    carousel.addEventListener("mouseleave", () => {
      clearInterval(autoplay);
      autoplay = setInterval(() => {
        index = (index + 1) % slides.length;
        update();
      }, 7000);
    });
  }

  /* ---- Accordion (solo un ítem abierto) ---- */
  const accordion = document.querySelector("[data-accordion]");
  if (accordion) {
    const items = accordion.querySelectorAll(".accordion__item");

    items.forEach((item) => {
      const trigger = item.querySelector(".accordion__trigger");
      const panel = item.querySelector(".accordion__panel");
      if (!trigger || !panel) return;

      function setOpen(open) {
        item.classList.toggle("is-open", open);
        trigger.setAttribute("aria-expanded", String(open));
        if (open) {
          panel.removeAttribute("hidden");
        } else {
          panel.setAttribute("hidden", "");
        }
      }

      trigger.addEventListener("click", () => {
        const willOpen = !item.classList.contains("is-open");
        items.forEach((other) => {
          const t = other.querySelector(".accordion__trigger");
          const p = other.querySelector(".accordion__panel");
          if (other === item) {
            setOpen(willOpen);
          } else {
            other.classList.remove("is-open");
            if (t) t.setAttribute("aria-expanded", "false");
            if (p) p.setAttribute("hidden", "");
          }
        });
      });
    });
  }

  /* ---- Timeline ---- */
  const timeline = document.querySelector("[data-timeline]");
  if (timeline) {
    timeline.querySelectorAll(".timeline__btn").forEach((btn) => {
      const item = btn.closest(".timeline__item");
      const detail = item ? item.querySelector(".timeline__detail") : null;
      if (!detail) return;

      btn.addEventListener("click", () => {
        const expanded = btn.getAttribute("aria-expanded") === "true";
        btn.setAttribute("aria-expanded", String(!expanded));
        if (!expanded) {
          detail.removeAttribute("hidden");
        } else {
          detail.setAttribute("hidden", "");
        }
      });
    });
  }

  /* ---- Animaciones interactivas: primeras 3 slides ---- */
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const interactiveSelectors = [
    ".hero__content > *",
    ".hero__visual",
    ".challengemap__hub",
    ".challenge-node",
    ".milestonesmap__hub",
    ".milestone-node",
  ];

  const interactiveItems = Array.from(
    document.querySelectorAll(interactiveSelectors.join(","))
  );

  interactiveItems.forEach((el, i) => {
    el.setAttribute("data-reveal", "");
    el.style.setProperty("--reveal-delay", `${Math.min(i * 55, 460)}ms`);
  });

  if (!reduceMotion && "IntersectionObserver" in window) {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.2, rootMargin: "0px 0px -8% 0px" }
    );
    interactiveItems.forEach((item) => revealObserver.observe(item));
  } else {
    interactiveItems.forEach((item) => item.classList.add("is-visible"));
  }

  if (!reduceMotion) {
    const hero = document.querySelector(".hero");
    if (hero) {
      hero.addEventListener("pointermove", (e) => {
        const rect = hero.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width) * 100;
        const y = ((e.clientY - rect.top) / rect.height) * 100;
        hero.style.setProperty("--mx", `${x}%`);
        hero.style.setProperty("--my", `${y}%`);
      });
    }

    const tiltTargets = document.querySelectorAll(
      ".challenge-node, .milestone-node, .challengemap__hub, .milestonesmap__hub"
    );

    tiltTargets.forEach((card) => {
      card.addEventListener("pointermove", (e) => {
        const rect = card.getBoundingClientRect();
        const dx = (e.clientX - rect.left) / rect.width - 0.5;
        const dy = (e.clientY - rect.top) / rect.height - 0.5;
        card.style.setProperty("--tilt-x", `${(-dy * 5).toFixed(2)}deg`);
        card.style.setProperty("--tilt-y", `${(dx * 7).toFixed(2)}deg`);
      });

      card.addEventListener("pointerleave", () => {
        card.style.setProperty("--tilt-x", "0deg");
        card.style.setProperty("--tilt-y", "0deg");
      });
    });
  }

  /* ---- Hash inicial #arquitectura ---- */
  if (window.location.hash === "#arquitectura" || window.location.hash === "#arquitectura-section") {
    activateTabByName("architecture");
  }

  /* ---- Fallback y zoom para screenshots ---- */
  document.querySelectorAll("img[data-fallback-src]").forEach((img) => {
    const sources = [
      img.getAttribute("src"),
      ...(img.getAttribute("data-fallback-src") || "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    ];
    let sourceIndex = 0;

    img.addEventListener("error", () => {
      sourceIndex += 1;
      if (sourceIndex < sources.length) {
        img.src = sources[sourceIndex];
      }
    });
  });

  /* ---- Galeria REPO1 / REPO2 ---- */
  document.querySelectorAll("[data-gallery]").forEach((gallery) => {
    const images = Array.from(gallery.querySelectorAll("img[data-zoomable]"));
    const prevBtn = gallery.querySelector(".screen-gallery__btn--prev");
    const nextBtn = gallery.querySelector(".screen-gallery__btn--next");
    if (!images.length) return;
    let idx = Math.max(
      0,
      images.findIndex((img) => img.classList.contains("is-active"))
    );

    function renderGallery() {
      images.forEach((img, i) => img.classList.toggle("is-active", i === idx));
    }

    if (prevBtn) {
      prevBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        idx = (idx - 1 + images.length) % images.length;
        renderGallery();
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        idx = (idx + 1) % images.length;
        renderGallery();
      });
    }
    renderGallery();
  });

  const modal = document.getElementById("image-modal");
  const modalImg = document.getElementById("image-modal-img");
  const modalBackdrop = modal ? modal.querySelector(".image-modal__backdrop") : null;
  const modalClose = modal ? modal.querySelector(".image-modal__close") : null;

  function closeModal() {
    if (!modal || !modalImg) return;
    modal.hidden = true;
    modalImg.src = "";
    modalImg.alt = "";
    document.body.style.overflow = "";
  }

  function openModalFromImage(img) {
    if (!modal || !modalImg || !img) return;
    const src = img.currentSrc || img.src;
    if (!src) return;
    modal.hidden = false;
    modalImg.src = src;
    modalImg.alt = img.alt || "Imagen ampliada";
    document.body.style.overflow = "hidden";
  }

  if (modal && modalImg) {
    document.querySelectorAll("img[data-zoomable]").forEach((img) => {
      img.addEventListener("click", () => openModalFromImage(img));
    });

    document
      .querySelectorAll(".screen-card__media, .arch-final-card__media")
      .forEach((media) => {
        media.addEventListener("click", () => {
          const img = media.querySelector("img[data-zoomable], img");
          if (img) openModalFromImage(img);
        });
      });

    document.addEventListener("click", (e) => {
      if (!(e.target instanceof Element)) return;
      const trigger =
        e.target.closest("img[data-zoomable]") ||
        e.target.closest(".screen-card__media") ||
        e.target.closest(".arch-final-card__media");
      if (!trigger) return;

      const img =
        trigger.matches("img[data-zoomable]")
          ? trigger
          : trigger.querySelector("img[data-zoomable], img");
      if (!img) return;
      openModalFromImage(img);
    });

    if (modalBackdrop) modalBackdrop.addEventListener("click", closeModal);
    if (modalClose) modalClose.addEventListener("click", closeModal);
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !modal.hidden) closeModal();
    });
  }

  /* ---- Auth + comentarios persistentes ---- */
  const authGate = document.getElementById("auth-gate");
  const authForm = document.getElementById("auth-form");
  const authEmailInput = document.getElementById("auth-email");
  const authError = document.getElementById("auth-error");
  const userChip = document.getElementById("user-chip");
  const userEmailEl = document.getElementById("user-email");
  const logoutBtn = document.getElementById("logout-btn");
  const commentFab = document.getElementById("comment-fab");
  const adminPanel = document.getElementById("admin-panel");
  const adminToggleBtn = document.getElementById("admin-comments-toggle");
  const adminPanelCloseBtn = document.getElementById("admin-panel-close");
  const adminCommentsTbody = document.getElementById("admin-comments-tbody");
  const adminExportBtn = document.getElementById("admin-export-btn");

  const SESSION_KEY = "pae_review_session";
  let session = null;
  let addCommentMode = false;

  function isValidDomain(email) {
    return /@pan-energy\.com$/i.test(email || "");
  }

  async function api(path, options = {}) {
    const response = await fetch(`${API_BASE}${path}`, {
      headers: { "Content-Type": "application/json" },
      ...options,
    });
    if (!response.ok) throw new Error("API error");
    return response.json();
  }

  function setSession(nextSession) {
    session = nextSession;
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    if (authGate) authGate.hidden = true;
    if (userChip) userChip.hidden = false;
    if (userEmailEl) {
      userEmailEl.textContent = session.role === "admin"
        ? `${session.email} (admin)`
        : session.email;
    }
    if (commentFab) commentFab.hidden = session.role === "admin";

    if (adminToggleBtn) adminToggleBtn.hidden = session.role !== "admin";
    if (adminPanel) adminPanel.hidden = session.role !== "admin";
  }

  function clearSession() {
    session = null;
    localStorage.removeItem(SESSION_KEY);
    if (authGate) authGate.hidden = false;
    if (userChip) userChip.hidden = true;
    if (commentFab) commentFab.hidden = true;
    if (adminToggleBtn) adminToggleBtn.hidden = true;
    if (adminPanel) adminPanel.hidden = true;
    document.querySelectorAll(".comment-pin").forEach((el) => el.remove());
  }

  function renderComments(comments) {
    document.querySelectorAll(".comment-pin").forEach((el) => el.remove());
    comments.forEach((comment) => {
      const section = document.getElementById(comment.sectionId);
      if (!section) return;
      const pin = document.createElement("article");
      pin.className = "comment-pin";
      pin.style.left = `${comment.x}%`;
      pin.style.top = `${comment.y}%`;
      const canDelete =
        session &&
        (session.role === "admin" || String(comment.email || "").toLowerCase() === String(session.email || "").toLowerCase());
      pin.innerHTML = `
        <div class="comment-pin__meta">
          ${comment.email} · ${comment.createdAt}
        </div>
        ${
          canDelete
            ? `<button type="button" class="comment-pin__del" data-id="${comment.id || ""}" data-created-at="${comment.createdAt}" aria-label="Eliminar comentario">×</button>`
            : ""
        }
        <p class="comment-pin__text">${comment.text}</p>
      `;
      section.appendChild(pin);

      // Encajar el globito dentro de la sección para que no se salga de pantalla.
      requestAnimationFrame(() => {
        try {
          const sectionRect = section.getBoundingClientRect();
          const pinRect = pin.getBoundingClientRect();
          const pad = 6; // margen visual

          const sectionW = Math.max(1, sectionRect.width);
          const sectionH = Math.max(1, sectionRect.height);

          let leftVal = parseFloat(String(pin.style.left).replace("%", "")) || comment.x;
          let topVal = parseFloat(String(pin.style.top).replace("%", "")) || comment.y;

          // Si se sale a los lados, corregimos el ancla (left) en función del % del ancho de la sección.
          if (pinRect.left < sectionRect.left + pad) {
            const delta = (sectionRect.left + pad) - pinRect.left;
            leftVal += (delta / sectionW) * 100;
          } else if (pinRect.right > sectionRect.right - pad) {
            const delta = pinRect.right - (sectionRect.right - pad);
            leftVal -= (delta / sectionW) * 100;
          }

          // Si se sale arriba/abajo, corregimos el ancla (top) en función del % del alto de la sección.
          if (pinRect.top < sectionRect.top + pad) {
            const delta = (sectionRect.top + pad) - pinRect.top;
            topVal += (delta / sectionH) * 100;
          } else if (pinRect.bottom > sectionRect.bottom - pad) {
            const delta = pinRect.bottom - (sectionRect.bottom - pad);
            topVal -= (delta / sectionH) * 100;
          }

          leftVal = Math.max(0, Math.min(100, leftVal));
          topVal = Math.max(0, Math.min(100, topVal));

          pin.style.left = `${leftVal}%`;
          pin.style.top = `${topVal}%`;
        } catch {
          // Si falla el ajuste, no rompe el render.
        }
      });
    });
  }

  async function loadComments() {
    if (!session) return;
    try {
      const data = await api(`/api/comments?email=${encodeURIComponent(session.email)}`);
      renderComments(data.comments || []);
    } catch (error) {
      console.error("No se pudieron cargar comentarios", error);
    }
  }

  function renderAdminTable(comments) {
    if (!adminCommentsTbody) return;
    const sorted = (comments || []).slice().sort((a, b) => {
      const da = Date.parse(a.createdAt);
      const db = Date.parse(b.createdAt);
      return (Number.isNaN(db) ? 0 : db) - (Number.isNaN(da) ? 0 : da);
    });

    adminCommentsTbody.innerHTML = sorted
      .map((c) => {
        return `
          <tr>
            <td>${c.createdAt || ""}</td>
            <td>${c.email || ""}</td>
            <td>${c.sectionId || ""}</td>
            <td>${String(c.text || "").replace(/</g, "&lt;").replace(/>/g, "&gt;")}</td>
          </tr>
        `;
      })
      .join("");
  }

  async function loadAdminComments() {
    if (!session || session.role !== "admin") return;
    try {
      const data = await api(`/api/comments?email=${encodeURIComponent(session.email)}`);
      renderAdminTable(data.comments || []);
    } catch (error) {
      console.error("No se pudieron cargar comentarios admin", error);
    }
  }

  if (adminToggleBtn) {
    adminToggleBtn.addEventListener("click", () => {
      if (!adminPanel) return;
      adminPanel.hidden = !adminPanel.hidden;
      if (!adminPanel.hidden) loadAdminComments();
    });
  }

  if (adminPanelCloseBtn) {
    adminPanelCloseBtn.addEventListener("click", () => {
      if (!adminPanel) return;
      adminPanel.hidden = true;
    });
  }

  /* ---- Exportar comentarios a Excel (CSV con BOM UTF-8) ---- */
  if (adminExportBtn) {
    adminExportBtn.addEventListener("click", async () => {
      if (!session || session.role !== "admin") return;
      try {
        const data = await api(`/api/comments?email=${encodeURIComponent(session.email)}`);
        const comments = data.comments || [];
        if (!comments.length) {
          alert("No hay comentarios para exportar.");
          return;
        }

        // Mapeo de sectionId a nombre legible
        const sectionNames = {
          "hero": "Hero / Objetivo",
          "desafios-principales": "Desafíos Principales",
          "hitos-cumplidos": "Hitos Cumplidos",
          "screenshots": "Demo / Screenshots",
          "roadmap": "Roadmap",
          "arquitectura-alto-nivel": "Arquitectura",
        };

        // Ordenar por fecha descendente
        const sorted = comments.slice().sort((a, b) => {
          return new Date(b.createdAt) - new Date(a.createdAt);
        });

        // Construir CSV
        const headers = ["Fecha", "Usuario", "Sección", "Comentario"];
        const rows = sorted.map((c) => {
          const fecha = c.createdAt ? new Date(c.createdAt).toLocaleString("es-AR") : "";
          const usuario = c.email || "";
          const seccion = sectionNames[c.sectionId] || c.sectionId || "";
          const texto = String(c.text || "").replace(/"/g, '""');
          return [fecha, usuario, seccion, `"${texto}"`].join(",");
        });

        const csvContent = "\uFEFF" + headers.join(",") + "\n" + rows.join("\n");
        const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);

        const link = document.createElement("a");
        link.href = url;
        const today = new Date().toISOString().slice(0, 10);
        link.download = `comentarios_sprint_review_${today}.csv`;
        link.click();

        URL.revokeObjectURL(url);
      } catch (error) {
        console.error("Error al exportar", error);
        alert("No se pudieron exportar los comentarios.");
      }
    });
  }

  if (authForm && authEmailInput) {
    authForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const email = authEmailInput.value.trim().toLowerCase();
      if (!isValidDomain(email)) {
        if (authError) authError.hidden = false;
        return;
      }
      try {
        const data = await api("/api/session", {
          method: "POST",
          body: JSON.stringify({ email }),
        });
        setSession(data.session);
        loadComments();
        if (data.session.role === "admin") loadAdminComments();
      } catch {
        if (authError) authError.hidden = false;
      }
    });
  }

  if (logoutBtn) logoutBtn.addEventListener("click", clearSession);

  const savedSessionRaw = localStorage.getItem(SESSION_KEY);
  if (savedSessionRaw) {
    try {
      const savedSession = JSON.parse(savedSessionRaw);
      if (savedSession && isValidDomain(savedSession.email)) {
        setSession(savedSession);
        loadComments();
        if (savedSession.role === "admin") loadAdminComments();
      }
    } catch {}
  }

  if (commentFab) {
    commentFab.addEventListener("click", () => {
      addCommentMode = !addCommentMode;
      commentFab.textContent = addCommentMode ? "✕ Cancelar" : "+ Comentario";
      commentFab.classList.toggle("is-active", addCommentMode);
      document.body.classList.toggle("comment-mode", addCommentMode);
    });
  }

  /* ---- Inline comment input (reemplaza window.prompt) ---- */
  function removeInlineInput() {
    const existing = document.querySelector(".comment-inline-input");
    if (existing) existing.remove();
  }

  function createInlineInput(section, x, y) {
    removeInlineInput();
    const container = document.createElement("div");
    container.className = "comment-inline-input";
    container.style.left = `${x}%`;
    container.style.top = `${y}%`;
    container.innerHTML = `
      <div class="comment-inline-input__card">
        <textarea class="comment-inline-input__textarea" placeholder="Escribí tu comentario o duda..." rows="3" autofocus></textarea>
        <div class="comment-inline-input__actions">
          <button type="button" class="comment-inline-input__cancel">Cancelar</button>
          <button type="button" class="comment-inline-input__submit">Enviar</button>
        </div>
      </div>
    `;

    const textarea = container.querySelector(".comment-inline-input__textarea");
    const cancelBtn = container.querySelector(".comment-inline-input__cancel");
    const submitBtn = container.querySelector(".comment-inline-input__submit");

    cancelBtn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      removeInlineInput();
    });

    submitBtn.addEventListener("click", async (ev) => {
      ev.stopPropagation();
      const text = textarea.value.trim();
      if (!text) { textarea.focus(); return; }

      try {
        await api("/api/comments", {
          method: "POST",
          body: JSON.stringify({
            email: session.email,
            sectionId: section.id,
            x: Number(x.toFixed(2)),
            y: Number(y.toFixed(2)),
            text,
          }),
        });
        removeInlineInput();
        addCommentMode = false;
        if (commentFab) { commentFab.textContent = "+ Comentario"; commentFab.classList.remove("is-active"); }
        document.body.classList.remove("comment-mode");
        loadComments();
      } catch (error) {
        console.error("No se pudo guardar comentario", error);
      }
    });

    // Submit con Ctrl+Enter
    textarea.addEventListener("keydown", (ev) => {
      if ((ev.ctrlKey || ev.metaKey) && ev.key === "Enter") {
        ev.preventDefault();
        submitBtn.click();
      }
      if (ev.key === "Escape") {
        ev.preventDefault();
        removeInlineInput();
      }
    });

    // Evitar que el click dentro del input propague al section
    container.addEventListener("click", (ev) => ev.stopPropagation());

    section.appendChild(container);
    requestAnimationFrame(() => textarea.focus());
  }

  document.querySelectorAll("[data-comment-section]").forEach((section) => {
    section.addEventListener("click", async (e) => {
      if (!addCommentMode || !session || session.role === "admin") return;
      if (!(e.target instanceof Element)) return;
      if (e.target.closest(".comment-pin")) return;
      if (e.target.closest(".comment-inline-input")) return;
      const rect = section.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 100;
      const y = ((e.clientY - rect.top) / rect.height) * 100;

      createInlineInput(section, x, y);
    });
  });

  // Eliminar comentario: el autor puede borrarlo, admin puede borrar todos.
  document.addEventListener("click", async (e) => {
    if (!(e.target instanceof Element)) return;
    const delBtn = e.target.closest(".comment-pin__del");
    if (!delBtn) return;
    e.stopPropagation();
    if (!session) return;

    const targetId = delBtn.getAttribute("data-id");
    const createdAt = delBtn.getAttribute("data-created-at");
    if (!targetId && !createdAt) return;

    const ok = window.confirm("¿Eliminar este comentario?");
    if (!ok) return;

    try {
      await api("/api/comments/delete", {
        method: "POST",
        body: JSON.stringify({
          email: session.email,
          ...(targetId ? { id: targetId } : { createdAt }),
        }),
      });
      loadComments();
      if (session.role === "admin") loadAdminComments();
    } catch (error) {
      console.error("No se pudo eliminar el comentario", error);
      window.alert("No se pudo eliminar el comentario. Probá recargando o reiniciando el servidor.");
    }
  });
})();


  /* ---- Interdependencias: expand/collapse nodes ---- */
  document.querySelectorAll("[data-expand]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetId = btn.getAttribute("data-expand");
      const target = document.getElementById(targetId);
      if (!target) return;

      const isExpanded = btn.getAttribute("aria-expanded") === "true";
      btn.setAttribute("aria-expanded", String(!isExpanded));

      if (isExpanded) {
        target.setAttribute("hidden", "");
      } else {
        target.removeAttribute("hidden");
      }
    });
  });

  /* ---- Interdependencias: toggle vista vertical/horizontal ---- */
  const interdepFlow = document.getElementById("interdep-flow");
  const viewBtns = document.querySelectorAll(".interdep-view-btn");

  viewBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const view = btn.getAttribute("data-view");
      viewBtns.forEach((b) => b.classList.remove("is-active"));
      btn.classList.add("is-active");

      if (interdepFlow) {
        interdepFlow.classList.toggle("interdep-flow--horizontal", view === "horizontal");
        // Show/hide the canvas
        const canvas = document.getElementById("interdep-n8n-canvas");
        const verticalContent = interdepFlow.querySelectorAll(".interdep-pipeline, .interdep-projects, .interdep-legend");
        if (view === "horizontal") {
          if (canvas) canvas.hidden = false;
          verticalContent.forEach((el) => el.style.display = "none");
        } else {
          if (canvas) canvas.hidden = true;
          verticalContent.forEach((el) => el.style.display = "");
        }
      }
    });
  });

  /* ---- N8N Canvas: flip circular nodes on click ---- */
  document.querySelectorAll(".n8n-node--flip").forEach((node) => {
    node.addEventListener("click", (e) => {
      e.stopPropagation();
      node.classList.toggle("is-flipped");
    });
  });

  // Click outside to unflip all
  document.addEventListener("click", () => {
    document.querySelectorAll(".n8n-node--flip.is-flipped").forEach((n) => n.classList.remove("is-flipped"));
  });


  /* ---- N8N Canvas: zoom + pan ---- */
  (function () {
    const canvas = document.querySelector(".n8n-canvas");
    const wrap = document.querySelector(".n8n-canvas-wrap");
    if (!canvas || !wrap) return;

    let scale = 0.85;
    let translateX = 0;
    let translateY = 0;
    let isDragging = false;
    let startX, startY;

    function applyTransform() {
      canvas.style.transform = `translate(${translateX}px, ${translateY}px) scale(${scale})`;
    }

    // Start zoomed out a bit to show everything
    applyTransform();

    // Zoom controls
    document.querySelectorAll("[data-zoom]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const action = btn.getAttribute("data-zoom");
        if (action === "in") scale = Math.min(scale + 0.15, 2);
        if (action === "out") scale = Math.max(scale - 0.15, 0.4);
        if (action === "reset") { scale = 0.85; translateX = 0; translateY = 0; }
        applyTransform();
      });
    });

    // Mouse wheel zoom
    wrap.addEventListener("wheel", (e) => {
      e.preventDefault();
      const delta = e.deltaY > 0 ? -0.08 : 0.08;
      scale = Math.max(0.4, Math.min(2, scale + delta));
      applyTransform();
    }, { passive: false });

    // Pan with drag
    wrap.addEventListener("mousedown", (e) => {
      if (e.target.closest(".n8n-node") || e.target.closest(".n8n-canvas-controls")) return;
      isDragging = true;
      startX = e.clientX - translateX;
      startY = e.clientY - translateY;
    });

    document.addEventListener("mousemove", (e) => {
      if (!isDragging) return;
      translateX = e.clientX - startX;
      translateY = e.clientY - startY;
      applyTransform();
    });

    document.addEventListener("mouseup", () => { isDragging = false; });
  })();
