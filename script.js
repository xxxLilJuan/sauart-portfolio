import {
  coverImage, element, fetchJson, filmPalette, finePointer, modelController, nativeVideo,
  playFilm, previewController, reducedMotion
} from "./media.js";

const projectOrder = [
  "emotions-lighting", "medieval-knight", "medieval-sword", "minions-scene",
  "savorsphere-arena", "savorsphere-food", "nature-edit-01", "nature-edit-02",
  "livestream-graphics"
];
const descriptions = {
  "medieval-knight": "Geometry study",
  "medieval-sword": "Geometry study",
  "savorsphere-arena": "Geometry study",
  "savorsphere-food": "A selection of textured objects made for SavorSphere."
};
const workSections = [
  { category: "3D", id: "3d", title: "3D & lighting" },
  { category: "Video Editing", id: "video", title: "Video editing" },
  { category: "Live Production", id: "live", title: "Live production" }
];
const $ = selector => document.querySelector(selector);
const projectPage = id => `./project.html?id=${encodeURIComponent(id)}`;

function setupNavigation() {
  const button = $(".menu-toggle");
  const nav = $("#main-nav");
  const setOpen = open => button.setAttribute("aria-expanded", String(open));
  button.hidden = false;
  button.addEventListener("click", () => setOpen(button.getAttribute("aria-expanded") !== "true"));
  nav.addEventListener("click", event => {
    if (event.target.closest("a")) setOpen(false);
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && button.getAttribute("aria-expanded") === "true") {
      setOpen(false);
      button.focus();
    }
  });
  if ($("#work")) {
    function highlightLocation() {
      const current = location.hash || "#home";
      for (const link of nav.querySelectorAll("a")) {
        if (link.hash === current) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      }
    }
    window.addEventListener("hashchange", highlightLocation);
    highlightLocation();
  }
}

function setupMotion() {
  const surfaces = new WeakMap();
  let pending;
  let latest;
  let lastWave;
  function moveLight(now) {
    pending = undefined;
    if (reducedMotion.matches) return;
    const stage = latest.target.closest(".ambient-stage");
    if (!stage || latest.target.closest(".media-frame")) return;
    const bounds = stage.getBoundingClientRect();
    const x = latest.clientX - bounds.left;
    const y = latest.clientY - bounds.top;
    stage.style.setProperty("--light-x", `${x}px`);
    stage.style.setProperty("--light-y", `${y}px`);

    if (lastWave?.stage === stage &&
        (now - lastWave.time < 170 || Math.hypot(x - lastWave.x, y - lastWave.y) < 52)) return;
    lastWave = { stage, x, y, time: now };
    if (!surfaces.has(stage)) {
      const surface = element("div", "water-surface");
      surface.setAttribute("aria-hidden", "true");
      stage.prepend(surface);
      surfaces.set(stage, surface);
    }
    const wave = element("span", "water-wave");
    wave.style.left = `${x}px`;
    wave.style.top = `${y}px`;
    surfaces.get(stage).append(wave);
    wave.addEventListener("animationend", () => wave.remove(), { once: true });
    wave.addEventListener("animationcancel", () => wave.remove(), { once: true });
  }

  document.addEventListener("pointermove", event => {
    if (reducedMotion.matches || !finePointer.matches || event.pointerType !== "mouse") return;
    latest = event;
    pending ??= requestAnimationFrame(moveLight);
  }, { passive: true });
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("width", "0");
  svg.setAttribute("height", "0");
  svg.setAttribute("aria-hidden", "true");
  svg.style.position = "absolute";
  svg.innerHTML = '<filter id="water-displacement"><feTurbulence type="fractalNoise" baseFrequency=".022" numOctaves="2" seed="3" /><feDisplacementMap in="SourceGraphic" scale="12" xChannelSelector="R" yChannelSelector="G" /></filter>';
  document.body.append(svg);
}

function ripple(frame, cover, event) {
  const image = cover.cloneNode();
  image.classList.add("ripple-image");
  const bounds = frame.getBoundingClientRect();
  image.style.setProperty("--ripple-x", `${event.clientX - bounds.left}px`);
  image.style.setProperty("--ripple-y", `${event.clientY - bounds.top}px`);
  frame.insertBefore(image, frame.querySelector(".media-link, .hero-play"));
  const start = performance.now();

  function expand(now) {
    const progress = (now - start) / 470;
    if (!image.isConnected || progress >= 1 || frame.matches(".preview-active, .model-active")) {
      image.remove();
      return;
    }
    image.style.setProperty("--ripple-size", `${12 + 120 * progress}px`);
    image.style.opacity = 0.75 * (1 - progress);
    requestAnimationFrame(expand);
  }
  expand(start);
}

function setupHero(project, showreel) {
  if (project?.film) {
    const feature = $("#hero-feature");
    const frame = $("#hero-media");
    const cover = frame.querySelector(".cover");
    const play = $("#hero-play");
    const status = feature.querySelector(".media-status");
    const attachPalette = filmPalette($("#home"), project, feature);
    const close = element("button", "media-button", "Back to cover");
    close.type = "button";
    close.hidden = true;
    feature.querySelector("figcaption").append(close);
    let video;
    let detach;

    function showCover() {
      video.pause();
      detach();
      video.remove();
      video = undefined;
      frame.classList.remove("preview-active");
      close.hidden = true;
      cover.hidden = play.hidden = false;
      play.focus();
    }

    play.hidden = false;
    frame.addEventListener("pointerenter", event => {
      if (!video && finePointer.matches && !reducedMotion.matches && event.pointerType === "mouse") {
        ripple(frame, cover, event);
      }
    });
    play.addEventListener("click", () => {
      if (video) return;
      status.hidden = true;
      cover.hidden = play.hidden = true;
      close.hidden = false;
      const film = nativeVideo(project.film, project.title);
      video = film;
      frame.classList.add("preview-active");
      frame.append(film);
      detach = attachPalette(film);
      film.addEventListener("error", () => {
        if (film !== video) return;
        showCover();
        status.textContent = "The film is unavailable. Please try again.";
        status.hidden = false;
      });
      film.focus();
      playFilm(film);
    });
    close.addEventListener("click", showCover);
  }

  if (showreel?.film) {
    const link = $("#showreel-link");
    const dialog = $(".reel-dialog");
    const player = $(".reel-player");
    let video;
    link.addEventListener("click", event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !dialog.showModal) return;
      event.preventDefault();
      if (dialog.open) return;
      video = nativeVideo(showreel.film, showreel.title, showreel.cover);
      player.replaceChildren(video);
      dialog.showModal();
      playFilm(video);
    });
    dialog.addEventListener("close", () => {
      video.pause();
      player.replaceChildren();
      link.focus();
    });
  }
}

function setupGallery(projects) {
  const grid = $("#projects");
  let selectedModel;

  function createCard(project) {
    const card = element("article", "project");
    card.dataset.project = project.id;
    const frame = element("div", "project-frame media-frame");
    const cover = coverImage(project);
    cover.loading = "lazy";
    cover.decoding = "async";
    const mediaLink = element("a", "media-link");
    mediaLink.href = projectPage(project.id);
    mediaLink.ariaLabel = `View ${project.title}`;
    const controls = element("div", "media-controls");
    frame.append(cover, mediaLink, controls);

    const information = element("div", "project-content");
    const summary = element("div");
    const heading = element("h4");
    const title = element("a", "", project.title);
    title.href = mediaLink.href;
    heading.append(title);
    summary.append(heading, element("p", "", project.role));
    information.append(summary);
    const status = element("p", "media-status");
    status.setAttribute("role", "status");
    status.hidden = true;
    card.append(frame, information, status);

    const attachPalette = filmPalette(card, project);
    const preview = project.preview && previewController(project, frame, controls, attachPalette);
    let model;
    if (project.model) {
      card.classList.add("has-model");
      model = modelController(project, frame, controls, status, () => {
        if (selectedModel !== model) selectedModel?.showCover();
        selectedModel = model;
      });
      const link = element("a", "project-link", "View project ↗");
      link.href = mediaLink.href;
      information.append(link);
    }

    let hoverTimer;
    card.addEventListener("pointerenter", event => {
      if (!finePointer.matches || reducedMotion.matches || event.pointerType !== "mouse") return;
      if (preview) {
        preview.start();
      } else {
        if (model && !frame.matches(".model-active")) hoverTimer = setTimeout(model.activate, 375);
      }
    });
    frame.addEventListener("pointerenter", event => {
      if (finePointer.matches && !reducedMotion.matches && event.pointerType === "mouse" &&
          !frame.matches(".preview-active, .model-active")) {
        ripple(frame, cover, event);
      }
    });
    card.addEventListener("pointerleave", event => {
      if (event.pointerType !== "mouse") return;
      clearTimeout(hoverTimer);
      if (finePointer.matches) preview?.stop();
    });

    return {
      card,
      project,
      stop() {
        clearTimeout(hoverTimer);
        preview?.stop();
        model?.showCover();
      },
      stopPreview() {
        clearTimeout(hoverTimer);
        preview?.stop();
      }
    };
  }

  const groups = workSections.flatMap(({ id, category, title }) => {
    const cards = projects.filter(project => project.category === category).map(createCard);
    if (!cards.length) return [];
    const section = element("section", "ambient-stage project-group");
    section.dataset.theme = id;
    const heading = element("h3", "group-title", title);
    heading.id = `work-${id}-title`;
    section.setAttribute("aria-labelledby", heading.id);
    const inner = element("div", "wrap");
    const projectGrid = element("div", "projects");
    for (const [index, { card, project }] of cards.entries()) {
      const rowPartner = cards[index % 2 ? index - 1 : index + 1];
      let columns = 12;
      if (rowPartner) {
        const sameMedia = Boolean(project.model) === Boolean(rowPartner.project.model);
        const wide = sameMedia ? index % 4 === 0 || index % 4 === 3 : !project.model;
        columns = wide ? 7 : 5;
      }
      card.style.setProperty("--columns", columns);
      projectGrid.append(card);
    }
    inner.append(heading, projectGrid);
    section.append(inner);
    grid.append(section);
    return [{ section, category, cards }];
  });
  const cards = groups.flatMap(group => group.cards);
  const buttons = [...document.querySelectorAll(".filters [data-filter]")];
  const status = $("#filter-status");
  function filter(button) {
    let total = 0;
    for (const { section, category, cards: items } of groups) {
      const matches = button.dataset.filter === "all" || button.dataset.filter === category;
      if (matches) total += items.length;
      else items.forEach(item => item.stop());
      section.hidden = !matches;
    }
    for (const option of buttons) option.setAttribute("aria-pressed", String(option === button));
    status.textContent = `${total} ${total === 1 ? "project" : "projects"} shown.`;
  }
  for (const button of buttons) button.addEventListener("click", () => filter(button));
  filter(buttons[0]);
  buttons[0].parentElement.hidden = false;
  reducedMotion.addEventListener("change", () => cards.forEach(card => card.stopPreview()));
  finePointer.addEventListener("change", () => cards.forEach(card => card.stopPreview()));
}

function setupExtras(project) {
  if (!project.extras?.length) return;
  const section = $("#project-extras");
  const options = section.querySelector(".extra-options");
  const media = section.querySelector(".extra-media");
  const caption = section.querySelector("figcaption");
  section.hidden = false;
  if (!project.film) $("#extras-title").textContent = "Graphics examples";

  const buttons = project.extras.map(({ title }) => {
    const button = element("button", "", title);
    button.type = "button";
    return button;
  });

  function select(index) {
    if (buttons[index].getAttribute("aria-pressed") === "true") return;
    media.querySelector("video")?.pause();
    const { src, title } = project.extras[index];
    const imageExample = /\.(avif|gif|jpe?g|png|webp)$/i.test(src);
    const player = imageExample ? element("img") : nativeVideo(src, title);
    if (imageExample) {
      player.src = src;
      player.alt = title;
    }
    media.replaceChildren(player);
    caption.textContent = title;
    for (const [position, button] of buttons.entries()) {
      button.setAttribute("aria-pressed", String(position === index));
    }
  }

  buttons.forEach((button, index) => button.addEventListener("click", () => select(index)));
  options.append(...buttons);
  select(0);
}

function setupProject(project, next) {
  const detail = $("#project-detail");
  const stage = $(".project-stage");
  stage.dataset.theme = workSections.find(section => section.category === project.category)?.id ?? "reel";
  document.title = `${project.title} — ArtSau`;
  $("#project-title").textContent = project.title;
  $("#project-category").textContent = project.category;
  $("#project-role").textContent = project.role;
  if (descriptions[project.id]) {
    const description = $("#project-description");
    description.textContent = descriptions[project.id];
    description.hidden = false;
  }

  if (project.film) {
    const section = element("div", "detail-film");
    const frame = element("div", "detail-frame media-frame");
    const video = nativeVideo(project.film, project.title, project.cover);
    frame.append(video);
    section.append(frame);
    const attachPalette = filmPalette(stage, project, section);
    if (project.palette) {
      let attached = false;
      for (const event of ["play", "seeking"]) {
        video.addEventListener(event, () => {
          if (attached) return;
          attached = true;
          attachPalette(video);
        }, { once: true });
      }
    }
    $("#project-media").append(section);
  } else if (project.model) {
    const section = element("div", "detail-model has-model");
    const frame = element("div", "detail-frame media-frame");
    const controls = element("div", "media-controls");
    const status = element("p", "media-status");
    status.setAttribute("role", "status");
    status.hidden = true;
    frame.append(coverImage(project, project.title), controls);
    section.append(frame, status);
    $("#project-media").append(section);
    const model = modelController(project, frame, controls, status);
    detail.hidden = false;
    model.activate();
  } else if (project.cover) {
    const frame = element("div", "detail-frame media-frame");
    frame.append(coverImage(project, project.title));
    $("#project-media").append(frame);
  }
  setupExtras(project);
  if (next) {
    const link = $("#next-project");
    link.href = projectPage(next.id);
    link.querySelector("strong").textContent = next.title;
  } else {
    $("#next-project").hidden = true;
  }
  detail.hidden = false;
}

setupNavigation();
setupMotion();

try {
  const manifest = await fetchJson("./data/projects.json");
  const projects = projectOrder.map(id => manifest.find(project => project.id === id)).filter(Boolean);
  projects.push(...manifest.filter(project => project.category !== "Showreel" && !projectOrder.includes(project.id)));
  const showreel = manifest.find(project => project.id === "showreel");
  if ($("#projects")) {
    setupHero(projects.find(project => project.id === "emotions-lighting"), showreel);
    setupGallery(projects);
  } else {
    const id = new URLSearchParams(location.search).get("id");
    const index = projects.findIndex(project => project.id === id);
    if (index >= 0) setupProject(projects[index], projects[(index + 1) % projects.length]);
    else if (showreel && id === showreel.id) setupProject(showreel, projects[0]);
    else throw new Error("Project not found.");
  }
} catch (error) {
  const message = $("#project-error");
  if (message) {
    message.textContent = error.message === "Project not found." ? error.message : "The project is unavailable right now.";
    message.hidden = false;
  } else {
    $("#work-error").hidden = false;
  }
  console.error(error);
}
