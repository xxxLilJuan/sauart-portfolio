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
  { category: "Video Editing", id: "video", title: "Filming & Editing", intro: "A selection of films shot and edited by Artūras Saulis." },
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

function setupReel(inner, cards) {
  const header = inner.querySelector(".group-header");
  header.prepend(element("div", "film-stock", "SAUART   ◆   REEL 01"));
  const strip = element("div", "film-strip");
  const track = element("div", "film-wheel");
  const bar = element("div", "film-bar");
  const count = element("span", "film-count");
  const pause = element("button");
  const back = element("button", "", "←");
  const next = element("button", "", "→");
  back.ariaLabel = "Previous frame";
  next.ariaLabel = "Next frame";
  bar.append(count, back, pause, next);
  strip.append(track);
  inner.append(strip, bar);
  const frames = [];
  for (let shot = 0; shot <= 4; shot++) {
    for (const {project} of cards) {
      const link = element("a", "film-still");
      link.href = projectPage(project.id);
      link.ariaLabel = "Watch " + project.title;
      link.tabIndex = -1;
      const image = coverImage(project);
      if (shot) image.src = project.cover.replace("cover.webp", "reel-" + shot + ".webp");
      image.loading = "lazy";
      link.append(image, element("span", "", project.title + " ↗"));
      link.dataset.preview = project.preview;
      frames.push(link);
      track.append(link);
    }
  }
  const step = 360 / frames.length;
  frames.forEach((frame, i) => {
    frame.style.transform = "rotateY(" + i * step + "deg) translateZ(var(--radius))";
  });
  let position = 0, target = 0, tick, last, visible = false, hovering = false;
  let paused = reducedMotion.matches;
  function draw() {
    track.style.transform = "translateZ(calc(-1 * var(--radius))) rotateY(" + (-position * step) + "deg)";
    const active = (Math.round(position) % frames.length + frames.length) % frames.length;
    const label = String(active + 1).padStart(2, "0") + " / " + frames.length;
    if (count.textContent !== label) count.textContent = label;
  }
  function move(now) {
    const dt = last ? Math.min(now - last, 64) : 0;
    const playing = !paused && !hovering;
    if (playing) target += dt / 3800;
    position += (target - position) * (1 - Math.exp(-dt / 108));
    const settled = Math.abs(target - position) < .00015;
    if (settled) position = target;
    last = now;
    draw();
    if (playing || !settled) tick = requestAnimationFrame(move);
  }
  function sync() {
    cancelAnimationFrame(tick);
    last = 0;
    pause.textContent = paused ? "Play reel" : "Pause";
    if (reducedMotion.matches) {
      position = target;
      draw();
    }
    if (visible && ((!paused && !hovering) || target !== position)) tick = requestAnimationFrame(move);
  }
  pause.onclick = () => { paused = !paused; sync(); };
  for (const [button, direction] of [[back, -1], [next, 1]]) {
    button.onclick = () => {
      paused = true;
      target = Math.round(target) + direction;
      sync();
    };
  }
  const clip = element("video");
  clip.muted = clip.loop = clip.playsInline = true;
  clip.setAttribute("aria-hidden", "true");
  function releaseClip() {
    clip.pause();
    clip.remove();
    hovering = false;
    sync();
  }
  let anchor;
  strip.onpointermove = event => {
    const link = event.target.closest(".film-still");
    if (!link || event.pointerType !== "mouse" || link === clip.parentNode || reducedMotion.matches) return;
    if (hovering && Math.hypot(event.clientX - anchor.x, event.clientY - anchor.y) < 24) return;
    anchor = {x: event.clientX, y: event.clientY};
    hovering = true;
    const index = frames.indexOf(link);
    target = index + frames.length * Math.round((position - index) / frames.length);
    sync();
    clip.src = link.dataset.preview;
    link.querySelector("span").before(clip);
    clip.play().catch(() => {});
  };
  strip.onpointerleave = releaseClip;
  reducedMotion.addEventListener("change", () => { paused = reducedMotion.matches; sync(); });
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (!visible && hovering) releaseClip();
    sync();
  }).observe(strip);
  draw();
  sync();
}

function filmRibbon(runway, film) {
  const layer = element("div", "ribbon-layer");
  const canvas = element("canvas");
  layer.setAttribute("aria-hidden", "true");
  layer.append(canvas);
  runway.prepend(layer);
  const ctx = canvas.getContext("2d");
  const strip = film.querySelector(".film-strip");
  function reveal(p) {
    const fade = (start, length) => {
      const t = Math.max(0, Math.min(1, (p-start)/length));
      return t*t*(3-2*t);
    };
    film.style.opacity = fade(.52, .35);
    strip.style.opacity = fade(.76, .24);
    film.style.pointerEvents = p >= .95 ? "auto" : "none";
  }
  const images = [...film.querySelectorAll(".film-still img")];
  const stock = element("canvas");
  stock.width = 5 * 640;
  stock.height = 480;
  const ink = stock.getContext("2d");
  function print() {
    ink.fillStyle = "#0c0b09";
    ink.fillRect(0, 0, stock.width, 480);
    for (let i = 0; i < 5; i++) {
      const image = images[(i + images.length - 2) % images.length];
      const x = i * 640;
      if (image.naturalWidth) {
        const scale = Math.max(620 / image.naturalWidth, 372 / image.naturalHeight);
        const w = 620 / scale, h = 372 / scale;
        ink.drawImage(image, (image.naturalWidth-w)/2, (image.naturalHeight-h)/2, w, h, x+10, 54, 620, 372);
      }
      ink.fillStyle = "#ffca76";
      ink.font = "bold 15px monospace";
      ink.fillText("SAUART   ▸   0" + (i+1) + "A", x+14, 444);
      for (let j = 0; j < 10; j++) {
        for (const y of [9, 450]) {
          ink.beginPath();
          ink.roundRect(x+j*64+13, y, 35, 21, 4);
          ink.fillStyle = "#e9dfc9";
          ink.fill();
        }
      }
    }
  }
  let raf, progress = 0, ready = false;
  function paint(p) {
    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    const settle = Math.max(0, (p-.56)/.44);
    const bend = 1 - settle * settle * (3 - 2*settle);
    const pitch = Math.max(w*.335, Math.min(w*.7, h*.49));
    const center = w*.5 - (1-p)**2 * (w*.5 + pitch*2.5);
    const end = Math.min(w, center + 2.5*pitch);
    // Sample one continuous strip. The advancing crest twists and narrows the stock.
    for (let x = 0; x < end; x += 2) {
      const u = x/w;
      const phase = u*6.6 - p*5.2 + 1.1;
      const y = h*(.48 + bend*(.155*Math.sin(phase) + .12*(.5-u)));
      const size = pitch*.75*(1 + bend*.31*Math.cos(phase+.6));
      const sx = (2.5 + (x-center)/pitch)*640;
      const top = y-size/2;
      ctx.drawImage(stock, sx, 0, 2.2*640/pitch, 480, x, top, 2.25, size);
      ctx.fillStyle = "rgba(0,0,0," + (.34*bend*(1-Math.cos(phase+.6))) + ")";
      ctx.fillRect(x, top, 2, size);
    }
    layer.style.opacity = Math.min(1, (1-p)*5);
  }
  return (show, instant = false, finish) => {
    cancelAnimationFrame(raf);
    if (instant || !ctx) {
      progress = Number(show);
      reveal(progress);
      layer.style.opacity = 0;
      finish?.();
      return;
    }
    if (!ready) {
      print();
      ready = images.every(image => image.naturalWidth);
    }
    const scale = Math.min(devicePixelRatio, 1600 / innerWidth, 1200 / innerHeight);
    canvas.width = Math.round(innerWidth * scale);
    canvas.height = Math.round(innerHeight * scale);
    let last = performance.now();
    function advance(now) {
      progress = Math.max(0, Math.min(1, progress + Math.max(0, now-last)/(show ? 1550 : -980)));
      last = now;
      reveal(progress);
      paint(progress);
      if (progress !== Number(show)) raf = requestAnimationFrame(advance);
      else {
        layer.style.opacity = 0;
        finish?.();
      }
    }
    raf = requestAnimationFrame(advance);
  };
}

function setupFilmEntrance(grid) {
  const previous = grid.querySelector('[data-theme="3d"]');
  const film = grid.querySelector('[data-theme="video"]');
  if (!previous || !film) return;
  const runway = element("div", "film-runway");
  film.before(runway);
  runway.append(film);
  const scene = element("div", "film-scene");
  previous.before(scene);
  scene.append(previous, runway);
  const animateRibbon = filmRibbon(runway, film);
  // Decode the stills before the strip slides into view.
  const warmup = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    warmup.disconnect();
    for (const image of film.querySelectorAll(".film-still img")) {
      image.loading = "eager";
      image.decode().catch(() => {});
    }
  }, {rootMargin: "650px"});
  warmup.observe(runway);
  let entered = false, enabled = false, pending = false, height;
  let running = false, extra = 0;
  function finishEntrance() {
    running = false;
    if (!extra) return;
    // Remove the temporary scroll distance and preserve the pinned frame.
    const offset = Math.min(extra, Math.max(0, -runway.getBoundingClientRect().top - height * .78));
    runway.style.removeProperty("--extra");
    extra = 0;
    if (offset) window.scrollBy({top: -offset, behavior: "instant"});
  }
  function follow() {
    pending = false;
    if (!enabled) return;
    const depth = -runway.getBoundingClientRect().top / height;
    // Separate thresholds prevent trackpad jitter from reversing the entrance.
    const show = entered ? depth > 0.025 : depth > 0.12;
    if (running && show) {
      // Extend the sticky section while the reel is unfolding, also on touch.
      if (depth > .5 + extra / height) {
        extra = Math.ceil((depth + .5) * height);
        runway.style.setProperty("--extra", extra + "px");
      }
      return;
    }
    if (show === entered) return;
    entered = show;
    if (!show) finishEntrance();
    running = show && depth < 1.6 && !location.hash.match(/^#(contact|about)$/);
    if (running) {
      extra = height * 2;
      runway.style.setProperty("--extra", extra + "px");
    }
    animateRibbon(show, show ? !running : depth < -.3, finishEntrance);
    runway.classList.toggle("entered", entered);
    film.inert = !entered;
  }
  function update() {
    enabled = !reducedMotion.matches && !previous.hidden && !film.hidden;
    scene.classList.toggle("overlap", enabled);
    height = document.documentElement.clientHeight;
    scene.style.setProperty("--travel", height + "px");
    scene.style.setProperty("--pin", Math.min(0, height - previous.offsetHeight) + "px");
    if (!enabled) {
      running = false;
      extra = 0;
      runway.style.removeProperty("--extra");
      animateRibbon(true, true);
      film.style.removeProperty("pointer-events");
      entered = false;
      runway.classList.remove("entered");
      film.inert = false;
      return;
    }
    if (!entered && !film.inert) animateRibbon(false, true);
    film.inert = !entered;
    follow();
  }
  window.addEventListener("scroll", () => {
    if (enabled && !pending) {
      pending = true;
      requestAnimationFrame(follow);
    }
  }, {passive: true});
  window.addEventListener("resize", update);
  reducedMotion.addEventListener("change", update);
  new ResizeObserver(update).observe(previous);
  return update;
}

function setupLiveEntrance(grid) {
  const live = grid.querySelector('[data-theme="live"]');
  if (!live) return () => {};
  const stage = element("div", "camera-stage");
  const paper = element("div", "camera-paper");
  paper.setAttribute("aria-hidden", "true");
  const camera = element("div", "studio-camera");
  const lens = element("div", "studio-lens");
  const body = element("img", "broadcast-camera");
  body.alt = "";
  body.src = "./assets/broadcast-camera.webp";
  for (let i = 0; i < 9; i++) {
    const blade = element("div", "iris-blade");
    blade.style.transform = "rotate(" + i * 40 + "deg)";
    lens.append(blade);
  }
  const wall = element("div", "studio-wall");
  const sources = ["starting-soon-still", "name-card-still", "cover", "stinger-still"];
  for (const [i, source] of sources.entries()) {
    const monitor = element("div", "studio-feed");
    const still = element("img");
    still.src = "./assets/projects/livestream-graphics/" + source + ".webp";
    still.loading = "lazy";
    still.alt = "";
    monitor.append(still, element("span", "", ["PGM", "PVW", "CAM 03", "FX 04"][i]));
    wall.append(monitor);
  }
  camera.append(body, lens);
  paper.append(wall, camera, element("span", "camera-cue", "LIVE PRODUCTION   ↓"));
  new IntersectionObserver(([entry]) => {
    wall.classList.toggle("on-air", entry.isIntersecting);
  }).observe(paper);
  live.before(stage);
  stage.append(live);
  live.append(paper);
  let enabled = false, pending = false, last = -1;
  function draw() {
    pending = false;
    if (!enabled) return;
    const height = paper.offsetHeight;
    if (!height) return;
    const depth = (innerHeight - height - stage.getBoundingClientRect().top) / height;
    const p = Math.min(1, Math.max(0, (depth - .08) / 1.74));
    if (p === last) return;
    last = p;
    const phase = (start, end) => {
      const t = Math.min(1, Math.max(0, (p-start)/(end-start)));
      return t*t*(3-2*t);
    };
    const aperture = phase(0, .39);
    const ease = phase(.43, 1);
    lens.style.transform = "rotate(" + (aperture * 36) + "deg)";
    lens.style.setProperty("--blade", aperture * 55 + "%");
    lens.style.setProperty("--reflection", 1 - aperture);
    lens.style.visibility = aperture === 1 ? "hidden" : "";
    const radius = Math.hypot(paper.clientWidth, height) / 2;
    const zoom = Math.pow(radius / (lens.offsetWidth * .32), ease);
    camera.style.transform = "scale(" + zoom + ")";
    wall.style.transform = "scale(" + (1 + ease * .38) + ")";
    wall.style.opacity = 1 - ease;
    wall.hidden = p === 1;
    const open = phase(.76, 1);
    paper.style.setProperty("--iris", (radius + 4) * open + "px");
    paper.classList.toggle("opening", open > 0);
    paper.lastElementChild.style.opacity = Math.max(0, 1-p*6);
    paper.hidden = false;
    paper.style.visibility = p === 1 ? "hidden" : "visible";
    live.querySelector(".wrap").inert = p < .94;
  }
  function schedule() {
    if (!pending && enabled) {
      pending = true;
      requestAnimationFrame(draw);
    }
  }
  function update() {
    enabled = !reducedMotion.matches && !live.hidden && !grid.querySelector('[data-theme="video"]')?.hidden;
    stage.classList.toggle("with-camera", enabled);
    live.querySelector(".wrap").inert = false;
    last = -1;
    draw();
  }
  window.addEventListener("scroll", schedule, {passive: true});
  window.addEventListener("resize", update);
  reducedMotion.addEventListener("change", update);
  new ResizeObserver(update).observe(grid);
  return update;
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
        if (model && !frame.matches(".model-active")) hoverTimer = setTimeout(model.activate, 120);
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
      if (id === "video") setupReel(inner, cards);
      const projectGrid = element("div", id === "video" ? "film-program" : "broadcast-program");
      projectGrid.append(...cards.map(({ card }) => card));
      inner.append(projectGrid);
    }
    section.append(inner);
    grid.append(section);
    return [{ section, category, cards }];
  });
  const updateEntrance = setupFilmEntrance(grid);
  const updateCamera = setupLiveEntrance(grid);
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
    updateEntrance?.();
    updateCamera();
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
