import {
  coverImage, element, fetchJson, filmPalette, finePointer, modelController, nativeVideo,
  playFilm, previewController, reducedMotion
} from "./media.js";

import { arenaIntro } from "./arena-intro.js";
import { modelingIntro } from "./modeling-intro.js";
const projectOrder = [
  "medieval-knight", "medieval-sword",
  "savorsphere-balance", "savorsphere-arena", "savorsphere-sumo", "savorsphere-food",
  "emotions-lighting", "minions-scene",
  "nature-edit-01", "nature-edit-02",
  "livestream-graphics"
];
const descriptions = {
  "savorsphere-food": "A selection of textured objects made for SavorSphere."
};
const workSections = [
  { category: "3D", id: "3d", title: "3D Modeling" },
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
  header.prepend(element("div", "film-stock", "SAUART"));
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

// Explicit navigation to another section should still work during a transition.
let navigatingPastWork=false;
document.addEventListener("click",event=>{
  if(event.target.closest('a[href="#about"],a[href="#contact"]')) navigatingPastWork=true;
  else if(event.target.closest('a[href^="#"],.filters button')) navigatingPastWork=false;
});
for(const event of ["wheel","touchstart","keydown"]){
  window.addEventListener(event,()=>{ navigatingPastWork=false; },{passive:true});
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
    const show = previous.hidden || (entered ? depth > 0.025 : depth > 0.12);
    if(navigatingPastWork && running) {
      animateRibbon(true,true);
      finishEntrance();
    }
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
    running = show && !navigatingPastWork;
    if (running) {
      transitionAudio.play("film");
      if(depth>1) window.scrollBy({top:(.6-depth)*height,behavior:"instant"});
      extra = height * 2;
      runway.style.setProperty("--extra", extra + "px");
    }
    animateRibbon(show, show ? !running : depth < -.3, finishEntrance);
    runway.classList.toggle("entered", entered);
    film.inert = !entered;
  }
  function update(replay=false) {
    enabled = !reducedMotion.matches && !film.hidden;
    scene.classList.toggle("film-only",previous.hidden);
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
    if(replay===true){
      finishEntrance();
      entered=false;
      animateRibbon(false,true);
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

// Coordinates follow the hood and optical axis in the 900 × 700 camera photo.
function makeLensHousing() {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("class", "lens-housing");
  svg.setAttribute("viewBox", "-252 -189 504 378");
  const ridges = Array.from({length: 17}, (_, i) => {
    const w = 213 - i * 5.85, h = 130 - i * 3.42;
    return `<rect x="${-w}" y="${5-h}" width="${2*w}" height="${2*h}" rx="14"
      fill="url(#hood-shade)" stroke="url(#ridge)" stroke-width="2.4"/>`;
  }).join("");
  svg.innerHTML = `
    <defs>
      <linearGradient id="hood-shade" x2="0" y2="1">
        <stop stop-color="#131419"/><stop offset=".45" stop-color="#22252b"/>
        <stop offset="1" stop-color="#31333a"/>
      </linearGradient>
      <linearGradient id="ridge" x2=".22" y2="1">
        <stop stop-color="#08090c"/><stop offset=".68" stop-color="#0e1014"/>
        <stop offset="1" stop-color="#1b1c21"/>
      </linearGradient>
      <linearGradient id="alloy" x2=".7" y2="1">
        <stop stop-color="#545862"/><stop offset=".4" stop-color="#25282f"/>
        <stop offset=".8" stop-color="#393c42"/><stop offset="1" stop-color="#16181e"/>
      </linearGradient>
      <radialGradient id="barrel">
        <stop offset=".58" stop-color="#030409"/><stop offset=".72" stop-color="#34373d"/>
        <stop offset=".76" stop-color="#101117"/><stop offset=".82" stop-color="#282a31"/>
        <stop offset=".96" stop-color="#181a1f"/><stop offset="1" stop-color="#06070a"/>
      </radialGradient>
      <clipPath id="hood-window"><rect x="-119" y="-71" width="240" height="151" rx="14"/></clipPath>
      <path id="engraving" d="M-89 0 A89 89 0 0 0 89 0"/>
      <g id="fastener">
        <circle r="5.6" fill="#08090b" stroke="#61646b" stroke-width=".7"/>
        <circle r="4.3" fill="url(#alloy)"/>
        <path d="M-3 0H3M0-3V3" stroke="#0a0b0c" stroke-width="1.6"/>
      </g>
    </defs>
    <path d="M-188-150H194Q204-150 211-143L237-118Q243-112 243-102V130Q243 139 236 145L214 166Q208 172 198 172H-191Q-199 172-206 165L-231 140Q-237 134-237 126V-100Q-237-110-230-117L-204-143Q-198-150-188-150Z" fill="url(#alloy)" stroke="#101116" stroke-width="3"/>
    <rect x="-209" y="-120" width="430" height="265" rx="18" fill="#0b0c10"/>
    ${ridges}
    <g clip-path="url(#hood-window)">
      <rect x="-119" y="-71" width="240" height="151" fill="url(#hood-shade)"/>
      <circle r="101" fill="url(#barrel)" stroke="#0e1013" stroke-width="2"/>
      <circle r="96" fill="none" stroke="#43474e" stroke-width=".55"/>
      <circle r="79" fill="none" stroke="#07090e" stroke-width="3"/>
      <circle r="76" fill="none" stroke="#75787e" stroke-width=".6"/>
      <circle r="68" fill="none" stroke="#08090e" stroke-width="4"/>
      <circle r="63" fill="none" stroke="#686972" stroke-width=".65"/>
      <text fill="#c6c8c9" font-family="Arial,sans-serif" font-size="5.3" letter-spacing=".95">
        <textPath href="#engraving" startOffset="4%">20× OPTICAL ZOOM  Ø67</textPath>
        <textPath href="#engraving" startOffset="96%" text-anchor="end">8.8–176 mm  1:2.8–4.5</textPath>
      </text>
      <use href="#fastener" transform="translate(-86 1) scale(.6)"/>
      <use href="#fastener" transform="translate(86 1) scale(.6)"/>
    </g>
    <use href="#fastener" x="-185" y="-133"/><use href="#fastener" x="190" y="-133"/>
    <use href="#fastener" x="-185" y="154"/><use href="#fastener" x="190" y="154"/>`;
  return svg;
}

// Render once when sound is enabled, outside the animation frame.
function glassImpact(audio) {
  const hz=audio.sampleRate;
  const buffer=audio.createBuffer(2,Math.ceil(hz*2.35),hz);
  const tau=Math.PI*2;
  for(let channel=0;channel<2;channel++){
    const samples=buffer.getChannelData(channel);
    let low=0, mid=0, air=0;
    const pole=f=>1-Math.exp(-tau*f/hz);
    const a=pole(108), b=pole(390), c=pole(1150);
    for(let i=0;i<samples.length;i++){
      const t=i/hz;
      const n=Math.random()*2-1;
      low+=a*(n-low);
      mid+=b*(n-mid);
      air+=c*(mid-air);
      // A shared bass transient falls from 112 to 43 Hz. The diffuse
      // stereo tail has no sustained glass oscillators or discrete echoes.
      const phase=tau*(43*t+4.6*(1-Math.exp(-15*t)));
      const thud=(.205*Math.sin(phase)+.055*Math.sin(phase*2))*Math.exp(-5.4*t);
      const fracture=(air-low)*(.47*Math.exp(-21*t)+.18*Math.exp(-9*t));
      const bloom=low*1.12*(1-Math.exp(-9*t))*Math.exp(-2.6*t);
      samples[i]=(thud+fracture+bloom)*(1-Math.exp(-230*t))*Math.min(1,(2.35-t)*6);
    }
  }
  return buffer;
}

// Both cues share the impact's low register. Keep the bass centred and
// move only the damped texture through the stereo field.
function transitionResonance(audio,fall){
  const hz=audio.sampleRate, tau=2*Math.PI;
  const duration=fall?1.86:1.96;
  const buffer=audio.createBuffer(2,Math.ceil(hz*duration),hz);
  const pole=f=>1-Math.exp(-tau*f/hz);
  const a=pole(108), b=pole(fall?480:315), c=pole(530);
  const pulses=fall
    ? [[.08,.54,.044],[.29,-.58,.058],[.47,-.28,.032],[.68,.37,.075]]
    : [[.07,-.74,.043],[1.22,.44,.085]];
  for(let channel=0;channel<2;channel++){
    const data=buffer.getChannelData(channel);
    const side=channel?1:-1;
    let low=0, mid=0, velvet=0;
    for(let i=0;i<data.length;i++){
      const t=i/hz;
      const n=Math.random()*2-1;
      low+=a*(n-low);
      mid+=b*(n-mid);
      velvet+=c*(mid-velvet);
      let value=0;
      if(!fall){
        // Soft reel flutter accelerates, coasts and settles into a low stop.
        const u=Math.min(1,t/1.43);
        const travel=Math.sin(Math.PI*u)**1.4;
        const roll=.5+.5*Math.cos(tau*(7*t+4*t*t));
        const texture=.55*low+.42*(velvet-low);
        value=travel*texture*(.52+.48*roll**3)*(1+side*(u-.5));
      }
      for(const [at,pan,level] of pulses){
        const x=t-at;
        if(x<0) continue;
        const phase=tau*(43*x+3.6*(1-Math.exp(-12*x)));
        const weight=level*(1-Math.exp(-65*x))*Math.exp(-5*x);
        value+=weight*(Math.sin(phase)+.29*Math.sin(2*phase));
        const diffuse=low*3.6+(velvet-low)*(fall?2.45:1.5);
        value+=level*diffuse*(1-Math.exp(-32*x))*Math.exp(-3.9*x)*(1+side*pan);
      }
      data[i]=value*Math.min(1,(duration-t)*6);
    }
  }
  return buffer;
}

function createMusic(context){
  const gain=context.createGain();
  gain.gain.value=0;
  gain.connect(context.destination);
  let buffer, loading, source, started, offset=0, timer, duckUntil=0;
  let active=false;
  try { offset=Math.max(0,Number(sessionStorage.getItem("sauart-position"))||0); } catch {}
  function remember(){
    if(source) offset=(context.currentTime-started)%buffer.duration;
    try { sessionStorage.setItem("sauart-position",String(offset)); } catch {}
  }
  function pause(){
    if(!source) return;
    remember();
    source.stop();
    source.disconnect();
    source=null;
  }
  function mix(){
    if(!active || document.hidden || context.state!=="running"){
      pause();
      return;
    }
    if(!buffer){
      loading ??= fetch("./assets/audio/space-arp.mp3")
        .then(response=>{
          if(!response.ok) throw new Error("Music unavailable");
          return response.arrayBuffer();
        })
        .then(data=>context.decodeAudioData(data))
        .then(decoded=>{ buffer=decoded; mix(); })
        .catch(error=>{ loading=null; console.warn(error); });
      return;
    }
    const now=context.currentTime;
    const fadeIn=!source;
    if(fadeIn){
      source=context.createBufferSource();
      source.buffer=buffer;
      source.loop=true;
      source.connect(gain);
      started=now-offset%buffer.duration;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(0,now);
      source.start(now,offset%buffer.duration);
    }
    const audible=[...document.querySelectorAll("video")].some(v=>!v.paused && !v.ended && !v.muted && v.volume>0);
    const duck=performance.now()<duckUntil;
    const target=audible ? 0 : duck ? .041 : .105;
    const smoothing=audible ? .035 : duck ? .065 : fadeIn ? .65 : .38;
    gain.gain.setTargetAtTime(target,now,smoothing);
  }
  for(const name of ["play","pause","ended","volumechange","emptied"]){
    document.addEventListener(name,event=>{if(event.target instanceof HTMLVideoElement) mix();},true);
  }
  // Hover previews may be removed before their pause event reaches the document.
  document.addEventListener("play",event=>{
    if(event.target instanceof HTMLVideoElement) event.target.addEventListener("pause",mix,{once:true});
  },true);
  document.addEventListener("visibilitychange",mix);
  window.addEventListener("pagehide",pause);
  window.addEventListener("pageshow",mix);
  return {
    enable(value){active=value;mix();},
    duck(seconds){
      duckUntil=performance.now()+seconds*1000;
      clearTimeout(timer);
      timer=setTimeout(mix,seconds*1000+25);
      mix();
    }
  };
}

function createTransitionAudio(){
  if(!window.AudioContext) return {play(){},addControl(){}};
  let audio, music, enabled=true, version=0;
  const buffers=new Map(), controls=new Set(), sources=new Set(), last=new Map();
  function refresh(){
    const on=enabled && audio?.state==="running";
    music?.enable(on);
    for(const button of controls){
      button.textContent=on?"Sound on":enabled?"Start sound":"Sound off";
      button.setAttribute("aria-pressed",String(on));
      button.title=on?"Mute sound":enabled?"Start background music and effects":"Enable sound";
    }
  }
  function unlock(){
    if(!enabled) return;
    if(!audio){
      audio=new AudioContext();
      music=createMusic(audio);
      audio.onstatechange=refresh;
    }
    if(audio.state!=="running") return audio.resume().then(refresh);
    refresh();
  }
  function prime(event){
    if(event.target.closest?.(".impact-sound") || audio?.state==="running") return;
    unlock()?.catch(refresh);
  }
  for(const event of ["pointerdown","keydown","touchend","click"]){
    window.addEventListener(event,prime,{capture:true,passive:true});
  }
  function stop(){
    version++;
    for(const source of sources) source.stop();
    sources.clear();
  }
  document.addEventListener("visibilitychange",()=>{if(document.hidden) stop();});
  function addControl(parent){
    const button=element("button","impact-sound");
    button.type="button";
    button.ariaLabel="Background music and transition sounds";
    controls.add(button);
    unlock()?.catch(refresh);
    parent.querySelector(".menu-toggle").before(button);
    refresh();
    button.onclick=()=>{
      // When autoplay is blocked, the first click should resume, not mute.
      enabled=button.getAttribute("aria-pressed")!=="true";
      if(enabled) unlock()?.catch(refresh);
      else stop();
      refresh();
    };
  }
  async function play(name){
    if(!enabled || document.hidden || reducedMotion.matches) return;
    const now=performance.now();
    if(now-(last.get(name)??-Infinity)<(name==="impact"?3000:1800)) return;
    const token=++version;
    try{
      // Wait for the first resume, but never replay stale cues after a later click.
      if(audio?.state!=="running") await unlock();
      if(token!==version || audio.state!=="running" || performance.now()-now>320) return;
      if(!buffers.has(name)) buffers.set(name,name==="impact"?glassImpact(audio):transitionResonance(audio,name==="fall"));
      const source=audio.createBufferSource();
      source.buffer=buffers.get(name);
      source.connect(audio.destination);
      source.onended=()=>sources.delete(source);
      music.duck(name==="impact"?1.5:source.buffer.duration);
      sources.add(source);
      source.start();
      last.set(name,now);
    }catch{refresh();}
  }
  return {play,addControl};
}

function makeShards(project) {
  const field = element("div", "shard-field");
  field.setAttribute("role", "group");
  field.ariaLabel = "Live production clips";
  const dialog = element("dialog", "reel-dialog shard-player");
  const title = element("strong");
  const close = element("button", "media-button", "Close ×");
  const row = element("div", "shard-caption");
  row.append(title, close);
  dialog.append(row);
  document.body.append(dialog);
  close.onclick = () => dialog.close();
  dialog.onclose = () => {
    dialog.querySelector("video")?.pause();
    dialog.querySelector("video")?.remove();
  };
  const clips = new Map(project.extras.map(item => [exampleKey(item), item]));
  clips.set("reel", {title:"Livestream Graphics", src:project.preview, thumbnail:project.cover});
  // Independent landing positions and cut profiles, clockwise from upper left.
  const layout = [
    ["starting-soon",17,33,-9,"1,26 60,3 97,20 83,81 33,97 12,67"],
    ["stinger",46,20,6,"0,50 22,8 97,0 77,77 34,98"],
    ["reel",78,32,-4,"3,17 89,0 99,48 75,85 16,99 0,58"],
    ["ending-soon",81,75,10,"0,36 47,2 99,10 85,80 25,97"],
    ["name-card-nothing",50,69,-6,"3,14 75,0 98,35 76,96 35,83 0,55"],
    ["titlecard",20,79,5,"0,32 72,0 99,53 84,85 29,99"]
  ];
  const dust = element("canvas","glass-dust");
  dust.ariaHidden = "true";
  field.append(dust);
  const hint = element("span","shard-hint","Select a shard to play");
  field.append(hint);
  const ctx = dust.getContext("2d");
  const particles = Array.from({length:105}, () => ({
    x:Math.random(), y:Math.random(), z:Math.random()
  }));
  const lensImage = new Image();
  lensImage.src = "./assets/lens-detail.webp";
  // Contiguous fractured rings, using the same sample of the lens on both sides of each cut.
  const count = 19;
  const rings = [0,.16,.49,1.8].map((r,k) => Array.from({length:count}, (_,i) => {
    const a = (i + .34*Math.sin(i*17+k*5))*2*Math.PI/count;
    const d = r*(1+.19*Math.sin(i*4+k));
    return [d*Math.cos(a),d*Math.sin(a)];
  }));
  const debris = [];
  for(let k=0;k<3;k++) for(let i=0;i<count;i++) {
    const j=(i+1)%count;
    const points=[rings[k][i],rings[k+1][i],rings[k+1][j],rings[k][j]];
    const [x,y]=[0,1].map(axis=>points.reduce((sum,p)=>sum+p[axis],0)/4);
    debris.push({points,x,y,spin:Math.sin(i*47+k)*5,speed:.7+Math.random()*1.3,delay:Math.random()*.06});
  }
  const pieces = layout.map(([key,x,y,angle,points],i) => {
    const item = clips.get(key);
    const button = element("button","glass-piece");
    button.ariaLabel = "Open " + item.title;
    button.style.clipPath = "polygon(" + points.split(" ").map(pair => pair.split(",").join("% ")+"%").join(",") + ")";
    const img = element("img");
    img.alt = "";
    img.loading = "lazy";
    const focus = key === "titlecard" || key === "name-card-nothing";
    img.src = focus ? item.thumbnail.replace(/\.webp$/, ".png") : item.thumbnail;
    if (focus) button.classList.add("focused-card");
    const edge = document.createElementNS("http://www.w3.org/2000/svg","svg");
    edge.setAttribute("viewBox","0 0 100 100");
    edge.setAttribute("preserveAspectRatio","none");
    edge.innerHTML = `<polygon points="${points}" fill="none" stroke="#c5eaff" stroke-width="3" vector-effect="non-scaling-stroke"/>`;
    button.append(img, element("span","",item.title+" ↗"), edge);
    button.onclick = () => {
      title.textContent = item.title;
      const player = nativeVideo(item.src,item.title,item.thumbnail || "");
      dialog.append(player);
      dialog.showModal();
      playFilm(player);
    };
    const plane = element("div","glass-plane");
    plane.classList.add("facet-"+i);
    const side = element("div","glass-side");
    side.style.clipPath = button.style.clipPath;
    plane.append(side,button);
    field.append(plane);
    const z = [-165,0,76,-130,95,-75][i];
    plane.style.zIndex = 200 + z;
    return {plane,angle,x,y,z,i};
  });
  const impact = document.createElementNS("http://www.w3.org/2000/svg","svg");
  impact.setAttribute("viewBox","0 0 100 100");
  impact.setAttribute("preserveAspectRatio","none");
  impact.innerHTML = `<path fill="none" stroke="#e0f6ff" vector-effect="non-scaling-stroke"
    d="M51 48L42 45 39 40 33 39 31 33 M42 45L40 48 36 49 M51 48L50 42 54 37 53 33 58 26 M54 37L60 36 61 32 M51 48L60 47 64 43 70 45 78 39 M64 43L63 40 M51 48L57 56 60 57 64 68 69 70 M60 57L65 56 M51 48L47 57 43 58 41 65 34 71 M47 57L48 62 M51 48L39 53 32 51 24 54 M39 53L37 56"/>`;
  field.append(impact);
  let lensSize = 0;
  function scatter(t,w,h) {
    if (!lensImage.naturalWidth || t>=.68) return;
    const size = lensSize;
    if (!t) {
      ctx.drawImage(lensImage,(w-size)/2,(h-size)/2,size,size);
      return;
    }
    for(const {points,x,y,spin,speed,delay} of debris) {
      const u=Math.max(0,t-delay);
      const z=1+u*speed;
      const a=spin*u;
      const c=Math.cos(a),s=Math.sin(a);
      const tilt=Math.cos(u*speed*6);
      const travel=size*(.5+u*speed*2.7);
      ctx.save();
      ctx.translate(w/2+x*travel,h/2+y*travel+u*u*h*.32);
      ctx.transform(c*z,s*z,-s*tilt*z,c*tilt*z,0,0);
      ctx.translate(-x*size/2,-y*size/2);
      ctx.globalAlpha=Math.min(1,(.68-t)*3);
      ctx.beginPath();
      for(const [px,py] of points) ctx.lineTo(px*size/2,py*size/2);
      ctx.closePath();
      ctx.strokeStyle="rgba(210,234,255,"+Math.min(.85,t*15)+")";
      ctx.lineWidth=1.3;
      ctx.stroke();
      ctx.clip();
      ctx.drawImage(lensImage,-size/2,-size/2,size,size);
      ctx.fillStyle="rgba(206,232,255,"+(1-Math.abs(tilt))*.52+")";
      ctx.fillRect(-size,-size,size*2,size*2);
      ctx.restore();
    }
  }
  let time = 0, target = 0, frame, lastTime, visible = false, fall = 0;
  function animate(now) {
    frame = null;
    const dt = lastTime ? Math.min(60, now-lastTime) : 0;
    lastTime = now;
    time = target ? Math.min(1,time+dt/1650) : Math.max(0,time-dt/640);
    const t = Math.max(0,(time-.09)/.91);
    const split=Math.min(1,t*3);
    const reveal=Math.min(1,Math.max(0,(t-.12)*2.3));
    impact.style.opacity = Math.min(1,time*45) * Math.max(0,1-t*6);
    field.inert = reveal < .95 || fall > .28;
    hint.style.opacity = Math.min(1,Math.max(0,(t-.55)*4)) * Math.max(0,1-fall*5);
    field.style.setProperty("--show",reveal);
    field.style.setProperty("--crack",Math.min(1,time*24));
    const clock = reducedMotion.matches ? 0 : now*.00052;
    const w=dust.width, h=dust.height;
    if(ctx){
      ctx.clearRect(0,0,w,h);
      for(const {x,y,z} of particles){
        ctx.fillStyle="rgba(255,255,255,"+(.1+.32*z)+")";
        ctx.fillRect(x*w+Math.sin(clock+y*20)*5,(y*h+clock*z*6)%h,.55+z,.55+z);
      }
      scatter(t,w,h);
    }
    const portrait=w<h;
    for (const {plane,angle,x,y,z,i} of pieces) {
      const u=Math.min(1,Math.max(0,(t-.055-i*.022)/.82));
      const fly=1-(1-u)**3;
      const drift=reducedMotion.matches?0:Math.sin(clock+i*2.5)*fly;
      const tx=portrait?[24,73,73,74,25,26][i]:x;
      const ty=portrait?[18,16,48,81,49,82][i]:y;
      // Keep projected centres stable while nearer pieces appear larger.
      const distance=1-z/Math.max(1050,innerWidth*1.05);
      const dx=(tx-50)*w*distance/100,dy=(ty-50)*h*distance/100;
      const q=Math.max(0,Math.min(1,(fall-[.12,.04,.22,0,.17,.08][i])/.78));
      const gravity=q*q;
      const spin=i%2?1:-1;
      const turn=(1-u)**2;
      const rx=spin*(turn*128+gravity*105)+[-16,22,-9,16,-7,11][i]+drift*2;
      const ry=(i%3?1:-1)*turn*184+[-27,13,22,-24,8,19][i]+drift*3+spin*q*42;
      plane.style.opacity=Math.min(1,u*7);
      const px=dx*fly-dy*.28*turn*fly+spin*w*q*.09;
      const py=dy*fly+dx*.16*turn*fly+drift*6+gravity*h*1.65;
      const pz=-510*turn+z*fly+gravity*z;
      const rz=angle+turn*angle*14+drift+spin*gravity*56;
      plane.style.transform=`translate3d(${px}px,${py}px,${pz}px) rotateZ(${rz}deg) rotateY(${ry}deg) rotateX(${rx}deg) scale(${.34+.66*fly})`;
    }
    if (visible && fall<1 && !reducedMotion.matches && (time || target)) frame=requestAnimationFrame(animate);
  }
  function wake() {
    if (frame == null) { lastTime=0; animate(performance.now()); }
  }
  new IntersectionObserver(([entry]) => { visible=entry.isIntersecting; if (visible) wake(); }).observe(field);
  function render(broken,size,instant=false,drop=0) {
    fall=drop;
    field.style.visibility=fall===1?"hidden":"";
    lensSize=size;
    if (dust.width !== field.clientWidth || dust.height !== field.clientHeight) {
      dust.width=field.clientWidth;
      dust.height=field.clientHeight;
    }
    target=Number(broken);
    if (instant) time=target;
    wake();
  }
  return {field,render};
}

function setupLiveEntrance(grid, project) {
  const live = grid.querySelector('[data-theme="live"]');
  if (!live) return () => {};
  const stage = element("div", "camera-stage");
  const paper = element("div", "camera-paper");
  paper.setAttribute("aria-hidden", "true");
  const camera = element("div", "studio-camera");
  const lens = element("div", "studio-lens");
  const body = element("img", "broadcast-camera");
  body.alt = "";
  body.src = "./assets/panasonic-ag-cx370.png";
  const housing = element("div", "camera-housing");
  housing.append(body);
  const glass = element("div", "camera-optics");
  const macro = element("img", "lens-detail");
  macro.alt = "";
  macro.src = "./assets/lens-detail.webp";
  macro.decoding = "async";
  const rim = makeLensHousing();
  glass.append(rim, macro, lens);
  for (let i = 0; i < 9; i++) {
    const blade = element("div", "iris-blade");
    blade.style.transform = "rotate(" + i * 40 + "deg)";
    lens.append(blade);
  }
  const wall = element("div", "studio-wall");
  camera.append(housing);
  paper.append(wall, camera, glass, element("span", "camera-cue", "LIVE PRODUCTION   ↓"));
  live.before(stage);
  stage.append(live);
  const shards = makeShards(project);
  live.prepend(shards.field, paper);
  const content=live.querySelector(".wrap");
  let enabled = false, pending = false, last = -1;
  let approachAt=null, impactAt=null, lastTick=0, drop=0, falling=false;
  let runway=1.2;
  function setRunway(value){
    if(value===runway)return;
    runway=value;
    stage.style.setProperty("--camera-runway",value);
  }
  let impactArmed=true, fallArmed=false;
  function draw() {
    pending = false;
    if (!enabled) return;
    const height = paper.offsetHeight;
    if (!height) return;
    const depth = (innerHeight - height - stage.getBoundingClientRect().top) / height;
    const now=performance.now();
    // Let the first small scroll open the iris, then finish the dolly on time.
    const cue=.14;
    if(depth<-.03){
      approachAt=null;
      setRunway(1.2);
    }
    if(depth>=cue && approachAt===null) approachAt=now;
    const elapsed=approachAt===null?0:Math.min(1,(now-approachAt)/1900);
    const p=navigatingPastWork || elapsed===1 ? 1 :
      approachAt===null ? .09*Math.max(0,depth/cue) : .09+.6*elapsed;
    if(approachAt!==null && elapsed<1 && !navigatingPastWork)schedule();
    if(depth>0 && drop<1 && !navigatingPastWork && depth>runway-.22)setRunway(depth+.6);
    if (p<.69) {
      if(p<.32) impactArmed=true;
      impactAt=null;
      drop=0;
      falling=false;
    } else {
      if(impactAt===null && impactArmed && !navigatingPastWork){
        impactArmed=false;
        fallArmed=true;
        transitionAudio.play("impact");
      }
      impactAt ??= now;
      // Scrolling cues the exit. The animation clock drives the fall.
      if(depth<.24) falling=false;
      if(depth>.44) falling=true;
      const step=Math.max(0,Math.min(50,now-lastTick))/1080;
      if(navigatingPastWork) drop=1;
      else if(!falling) drop=Math.max(0,drop-step);
      else if(now-impactAt>2200) drop=Math.min(1,drop+step);
      if(fallArmed && drop>0 && !navigatingPastWork){
        fallArmed=false;
        transitionAudio.play("fall");
      }
      if(drop!==Number(falling)) schedule();
      if(drop===1 && last<2 && !navigatingPastWork && depth<runway)setRunway(Math.max(.45,depth));
    }
    lastTick=now;
    if (p+drop === last) return;
    last = p+drop;
    const progress=Math.min(1,Math.max(0,(drop-.24)/.76));
    const reveal=progress*progress*(3-2*progress);
    content.style.opacity=reveal;
    content.style.transform=reveal===1?"":`translateY(${(1-reveal)*height*.22}px) scale(${.88+.12*reveal})`;
    const phase = (start, end) => {
      const t = Math.min(1, Math.max(0, (p-start)/(end-start)));
      return t*t*(3-2*t);
    };
    const aperture = phase(0, .25);
    const ease = phase(.28, .69);
    lens.style.transform = "rotate(" + (aperture * 36) + "deg)";
    lens.style.setProperty("--blade", aperture * 55 + "%");
    lens.style.setProperty("--reflection", 1 - aperture);
    lens.style.visibility = aperture === 1 ? "hidden" : "";
    const radius = Math.hypot(paper.clientWidth, height) / 2;
    const diameter = camera.offsetWidth * 126 / 900;
    const zoom = Math.pow(2.12 * radius / diameter, ease);
    const lift = Math.min(height * .13, camera.offsetWidth * .12) * (1-phase(.12,.32));
    camera.style.transform = "translateY(" + lift + "px) scale(" + zoom + ")";
    // Render the lens at its displayed size instead of magnifying a small bitmap layer.
    glass.style.width = diameter * zoom + "px";
    glass.style.top = "calc(50% + " + lift + "px)";
    wall.style.transform = "scale(" + (1 + ease * .38) + ")";
    wall.hidden = p === 1;
    shards.render(p >= .69,2.12*radius, p < .69 || drop===1,drop);
    paper.lastElementChild.style.opacity = Math.max(0, 1-p*6);
    paper.hidden = false;
    paper.style.visibility = p >= .69 ? "hidden" : "visible";
    if (content.inert !== (drop < .94)) content.inert = drop < .94;
  }
  function schedule() {
    if (!pending && enabled) {
      pending = true;
      requestAnimationFrame(draw);
    }
  }
  function update() {
    enabled = !reducedMotion.matches && !live.hidden;
    stage.classList.toggle("with-camera", enabled);
    if (!enabled) {
      impactArmed=true;
      fallArmed=false;
      impactAt=null;
      approachAt=null;
      setRunway(1.2);
      drop=0;
      falling=false;
      shards.render(true,0,true);
      content.style.opacity=content.style.transform="";
      content.inert=false;
    }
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
    const linkLabel = project.category === "Live Production" ? "Watch full demo ↗" :
      project.film && !project.model ? "Watch film ↗" : "View project ↗";
    const link = element("a", "project-link", linkLabel);
    link.href = mediaLink.href;
    information.append(link);

    let hoverTimer;
    card.addEventListener("pointerenter", event => {
      if (expansion) return;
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
      if (!expansion && finePointer.matches) preview?.stop();
    });

    return {
      card,
      model,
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
      picker = createExamplePicker(project.extras, options, media, caption);
      const firstExample = project.extras.findIndex(example => exampleKey(example) === "starting-soon");
      picker.select(Math.max(0, firstExample));
    });
    return details;
  }

  const groups = workSections.flatMap(({ id, category, title, intro }) => {
    const featured = ["medieval-knight","medieval-sword"];
    const cards = projects.filter(project => project.category === category)
      .map(project => createCard(project, id === "3d" && !featured.includes(project.id) ? "h5" : "h4"));
    if (!cards.length) return [];
    const section = element("section", "ambient-stage project-group");
    section.dataset.theme = id;
    const heading = element("h3", "group-title", title);
    heading.id = `work-${id}-title`;
    section.setAttribute("aria-labelledby", heading.id);
    const inner = element("div", "wrap");
    const header = element("header", "group-header");
    if (id === "3d") {
      const heroes=cards.filter(({project})=>featured.includes(project.id));
      inner.append(modelingIntro(heading,heroes,()=>navigatingPastWork));
      const isSavorSphere = ({ project }) => project.id.startsWith("savorsphere-");
      const savor=cards.filter(isSavorSphere);
      inner.append(arenaIntro(savor.filter(item=>item.project.modelView),()=>navigatingPastWork));
      addModelCollection(inner, "SavorSphere · Food collection", savor.filter(item=>!item.project.modelView));
      addModelCollection(inner, "Animation & lighting", cards.filter(item=>!isSavorSphere(item)&&!heroes.includes(item)));
    } else {
      header.append(heading, element("p", "group-intro", intro));
      inner.append(header);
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
  const updateCamera = setupLiveEntrance(grid, projects.find(item => item.id === "livestream-graphics"));
  const cards = groups.flatMap(group => group.cards);
  const buttons = [...document.querySelectorAll(".filters [data-filter]")];
  const status = $("#filter-status");
  function filter(button) {
    let total = 0;
    for (const { section, category, cards: items } of groups) {
      const matches = button.dataset.filter === "all" || button.dataset.filter === category;
      if (matches) total += items.length;
      section.hidden = !matches;
      if (!matches) items.forEach(item => item.stop());
    }
    updateEntrance?.(button.dataset.filter==="Video Editing");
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

function createExamplePicker(extras, options, media, caption) {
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
    const player = imageExample ? element("img") : nativeVideo(src, title, thumbnail);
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
  if (!project.film || project.category === "Live Production") $("#extras-title").textContent = "Graphics examples";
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

const transitionAudio=createTransitionAudio();
transitionAudio.addControl($(".header-inner"));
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
