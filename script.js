import {
  coverImage, element, fetchJson, filmPalette, finePointer, modelController, nativeVideo,
  playFilm, previewController, reducedMotion
} from "./media.js";

const projectOrder = [
  "savorsphere-balance", "savorsphere-arena", "savorsphere-sumo", "savorsphere-food",
  "emotions-lighting", "medieval-knight", "medieval-sword", "minions-scene",
  "nature-edit-01", "nature-edit-02",
  "livestream-graphics"
];
const descriptions = {
  "savorsphere-food": "A selection of textured objects made for SavorSphere."
};
const workSections = [
  { category: "3D", id: "3d", title: "3D & lighting", intro: "Game environments, textured props and studies in character and light." },
  { category: "Video Editing", id: "video", title: "Filming & editing", intro: "Two nature films I shot and edited, working with movement, pacing and sound." },
  { category: "Live Production", id: "live", title: "Live production", intro: "Motion graphics for different moments in a livestream, from the opening slate to transitions and on-screen names." }
];
const $ = selector => document.querySelector(selector);
const projectPage = id => `./project.html?id=${encodeURIComponent(id)}`;
const exampleKey = ({ src }) => src.split("/").at(-1).replace(/\.[^.]+$/, "");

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

function setupSoftwareMarquee() {
  const rail = $(".software-rail");
  if (!rail) return;
  const track = rail.querySelector(".software-track");
  const copy = track.firstElementChild.cloneNode(true);
  copy.setAttribute("aria-hidden", "true");
  track.append(copy);
  rail.classList.add("is-animated");
  const button = $(".software-pause");
  button.hidden = false;
  button.addEventListener("click", () => {
    const paused = rail.classList.toggle("is-paused");
    button.textContent = paused ? "Resume" : "Pause";
    button.ariaLabel = paused ? "Resume software animation" : "Pause software animation";
  });
}

function setupMotion() {
  const canvas = element("canvas", "water-surface");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  canvas.setAttribute("aria-hidden", "true");
  const cellSize = 5;
  const timeStep = 1000 / 60;
  const settleTime = 650;
  let columns;
  let rows;
  let current;
  let older;
  let pixels;
  let previous;
  let frame;
  let lastFrame;
  let remainder = 0;
  let lastInput;

  function reset() {
    cancelAnimationFrame(frame);
    frame = undefined;
    previous = undefined;
    current = undefined;
    older = undefined;
    canvas.remove();
  }

  function start() {
    columns = Math.ceil(innerWidth / cellSize);
    rows = Math.ceil(innerHeight / cellSize);
    canvas.width = columns;
    canvas.height = rows;
    current = new Float32Array(columns * rows);
    older = new Float32Array(current.length);
    pixels = ctx.createImageData(columns, rows);
    lastFrame = performance.now();
    remainder = 0;
    document.body.append(canvas);
    frame = requestAnimationFrame(render);
  }

  function disturb(x, y, force) {
    const cx = x / cellSize;
    const cy = y / cellSize;
    const radius = 3.5;
    for (let row = Math.max(1, Math.ceil(cy - radius)); row < Math.min(rows - 1, cy + radius); row++) {
      for (let column = Math.max(1, Math.ceil(cx - radius)); column < Math.min(columns - 1, cx + radius); column++) {
        const d = Math.hypot(column - cx, row - cy);
        if (d >= radius) continue;
        const impulse = force * .5 * (1 + Math.cos(Math.PI * d / radius));
        const index = row * columns + column;
        const next = Math.max(-.55, Math.min(.55, current[index] + impulse));
        older[index] += next - current[index];
        current[index] = next;
      }
    }
  }

  function simulate() {
    for (let y = 1; y < rows - 1; y++) {
      for (let x = 1, index = y * columns + 1; x < columns - 1; x++, index++) {
        const neighbors = current[index - 1] + current[index + 1] + current[index - columns] + current[index + columns];
        const height = current[index];
        const damping = x < 5 || y < 5 || x > columns - 6 || y > rows - 6 ? .84 : .97;
        older[index] = (height + .84 * (height - older[index]) + .29 * (neighbors - 4 * height)) * damping;
      }
    }
    [current, older] = [older, current];
  }

  function render(now) {
    if (now - lastInput > settleTime) {
      reset();
      return;
    }
    remainder += Math.min(now - lastFrame, 50);
    lastFrame = now;
    if (remainder >= timeStep) {
      while (remainder >= timeStep) {
        simulate();
        remainder -= timeStep;
      }
      const rgba = pixels.data;
      const fade = Math.min(1, (settleTime - (now - lastInput)) / 310);
      for (let y = 1; y < rows - 1; y++) {
        for (let x = 1, i = y * columns + 1; x < columns - 1; x++, i++) {
          const slope = (current[i + 1] - current[i - 1]) * .60 + (current[i + columns] - current[i - columns]) * .80;
          const shade = slope > 0 ? 255 : 0;
          const pixel = i * 4;
          rgba[pixel] = rgba[pixel + 1] = rgba[pixel + 2] = shade;
          rgba[pixel + 3] = Math.min(23, Math.abs(slope) * 73) * fade;
        }
      }
      ctx.putImageData(pixels, 0, 0);
    }
    frame = requestAnimationFrame(render);
  }

  document.addEventListener("pointermove", event => {
    if (reducedMotion.matches || !finePointer.matches || event.pointerType !== "mouse") return;
    const next = { x: event.clientX, y: event.clientY, time: performance.now() };
    const prior = previous;
    if (!prior || next.time - prior.time > 160) {
      previous = next;
      return;
    }
    const dx = next.x - prior.x;
    const dy = next.y - prior.y;
    const distance = Math.hypot(dx, dy);
    if (distance < 2.5) return;
    previous = next;
    lastInput = next.time;
    if (!current) start();

    const ticks = Math.min(12, Math.ceil(distance / 10));
    const strength = Math.min(.27, distance / ticks * .038);
    for (let i = 1; i <= ticks; i++) {
      const along = i / ticks;
      const x = prior.x + dx * along;
      const y = prior.y + dy * along;
      // A trough under the cursor displaces water into two soft crests alongside it.
      disturb(x, y, -strength);
      disturb(x - dy / distance * 8, y + dx / distance * 8, strength * .38);
      disturb(x + dy / distance * 8, y - dx / distance * 8, strength * .38);
    }
  }, { passive: true });

  document.addEventListener("click", event => {
    if (reducedMotion.matches || event.detail === 0 || !event.target.closest(".ambient-stage") ||
        event.target.closest("a, button, input, label, summary, video, model-viewer, .media-frame")) return;
    lastInput = performance.now();
    if (!current) start();
    disturb(event.clientX, event.clientY, -0.75);
  });

  reducedMotion.addEventListener("change", reset);
  finePointer.addEventListener("change", reset);
  window.addEventListener("resize", reset);
  window.addEventListener("pagehide", reset);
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

  function createCard(project, headingTag = "h4") {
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
    const heading = element(headingTag, "project-title");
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
    const expansion = project.category === "Live Production" && project.extras?.length
      ? addBroadcastExpansion(card, project, () => preview?.stop()) : null;
    let model;
    if (project.model) {
      card.classList.add("has-model");
      model = modelController(project, frame, controls, status, () => {
        if (selectedModel !== model) selectedModel?.showCover();
        selectedModel = model;
      });
    }
    const linkLabel = project.model ? "View project ↗" : project.film ? "Watch film ↗" : "View project ↗";
    const link = element("a", "project-link", linkLabel);
    link.href = mediaLink.href;
    information.append(link);

    let hoverTimer;
    card.addEventListener("pointerenter", event => {
      if (!finePointer.matches || reducedMotion.matches || event.pointerType !== "mouse") return;
      if (preview) {
        if (!expansion?.open) preview.start();
      } else {
        if (model && !frame.matches(".model-active")) hoverTimer = setTimeout(model.activate, 375);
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
        if (expansion) {
          expansion.open = false;
          expansion.querySelector("video")?.pause();
        }
      },
      stopPreview() {
        clearTimeout(hoverTimer);
        preview?.stop();
      }
    };
  }

  function addModelCollection(parent, title, items) {
    if (!items.length) return;
    const collection = element("section", "model-collection");
    const grid = element("div", "projects");
    collection.append(element("h4", "collection-title", title), grid);
    grid.append(...items.map(item => item.card));
    parent.append(collection);
  }

  function addBroadcastExpansion(card, project, stopPreview) {
    const details = element("details", "broadcast-expansion");
    const summary = element("summary");
    summary.append(element("span", "", "Explore stream graphics"),
      element("span", "expansion-count", `${project.extras.length} elements`));
    const body = element("div", "expansion-body");
    details.append(summary, body);
    card.append(details);
    let picker;
    details.addEventListener("toggle", () => {
      if (!details.open) {
        picker?.pause();
        return;
      }
      stopPreview();
      if (picker) return;
      const options = element("div", "expansion-options");
      options.setAttribute("role", "group");
      options.setAttribute("aria-label", "Stream elements");
      const stage = element("figure", "extra-stage");
      const media = element("div", "extra-media");
      const caption = element("figcaption");
      stage.append(media, caption);
      body.append(options, stage);
      picker = createExamplePicker(project.extras, options, media, caption, true);
      const firstExample = project.extras.findIndex(example => exampleKey(example) === "starting-soon");
      picker.select(Math.max(0, firstExample));
    });
    return details;
  }

  const groups = workSections.flatMap(({ id, category, title, intro }) => {
    const featuredId = "savorsphere-balance";
    const cards = projects.filter(project => project.category === category)
      .map(project => createCard(project, id === "3d" && project.id !== featuredId ? "h5" : "h4"));
    if (!cards.length) return [];
    const section = element("section", "ambient-stage project-group");
    section.dataset.theme = id;
    const heading = element("h3", "group-title", title);
    heading.id = `work-${id}-title`;
    section.setAttribute("aria-labelledby", heading.id);
    const inner = element("div", "wrap");
    const header = element("header", "group-header");
    header.append(heading, element("p", "group-intro", intro));
    if (id === "3d") {
      const mesh = element("img", "chapter-mesh");
      mesh.src = "./assets/projects/medieval-knight/mesh-study.webp";
      mesh.alt = "";
      mesh.loading = "lazy";
      header.prepend(mesh);
    }
    inner.append(header);
    if (id === "3d") {
      const featured = cards.find(({ project }) => project.id === featuredId);
      if (featured) {
        featured.card.classList.add("featured-model");
        featured.card.querySelector(".project-title a").textContent = "Balance Arena";
        featured.card.querySelector(".project-content p").textContent = `SavorSphere · ${featured.project.role}`;
        inner.append(featured.card);
      }
      const isSavorSphere = ({ project }) => project.id.startsWith("savorsphere-");
      addModelCollection(inner, "SavorSphere environments & assets", cards.filter(item => item !== featured && isSavorSphere(item)));
      addModelCollection(inner, "More 3D work", cards.filter(item => !isSavorSphere(item)));
    } else {
      const projectGrid = element("div", id === "video" ? "film-program" : "broadcast-program");
      projectGrid.append(...cards.map(({ card }) => card));
      inner.append(projectGrid);
    }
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

function createExamplePicker(extras, options, media, caption, usePosters = false) {
  const buttons = extras.map(({ title }) => {
    const button = element("button", "", title);
    button.type = "button";
    return button;
  });

  const pause = () => media.querySelector("video")?.pause();
  function select(index) {
    if (buttons[index].getAttribute("aria-pressed") === "true") return;
    pause();
    const { src, title, thumbnail } = extras[index];
    const imageExample = /\.(avif|gif|jpe?g|png|webp)$/i.test(src);
    const player = imageExample ? element("img") : nativeVideo(src, title, usePosters ? thumbnail : undefined);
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
  return { select, pause };
}

function setupExtras(project) {
  if (!project.extras?.length) return;
  const section = $("#project-extras");
  section.hidden = false;
  if (!project.film) $("#extras-title").textContent = "Graphics examples";
  const picker = createExamplePicker(project.extras, section.querySelector(".extra-options"),
    section.querySelector(".extra-media"), section.querySelector("figcaption"));
  const example = new URLSearchParams(location.search).get("example");
  const chosen = project.extras.findIndex(item => exampleKey(item) === example);
  picker.select(Math.max(0, chosen));
  if (chosen >= 0 && location.hash === "#project-extras") {
    requestAnimationFrame(() => section.scrollIntoView());
  }
}

function setupProject(project, next) {
  const detail = $("#project-detail");
  const stage = $(".project-stage");
  stage.dataset.theme = workSections.find(section => section.category === project.category)?.id ?? "reel";
  document.title = `${project.title} — SauArt`;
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
setupSoftwareMarquee();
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
