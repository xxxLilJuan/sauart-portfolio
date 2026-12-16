export const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
export const finePointer = matchMedia("(hover: hover) and (pointer: fine)");

export function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

export function coverImage(project, alt = "") {
  const image = element("img", "cover");
  image.src = project.cover;
  image.alt = alt;
  return image;
}

export async function fetchJson(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Could not load ${url}`);
  return response.json();
}

// Every player uses the same slot. A preview releases it as soon as its cover returns.
let activePlayer;

export function stopPlayback() {
  const previous = activePlayer;
  activePlayer = undefined;
  previous?.stop();
}

function claimPlayback(player) {
  if (activePlayer === player) return;
  stopPlayback();
  activePlayer = player;
}

function releasePlayback(player) {
  if (activePlayer === player) activePlayer = undefined;
}

document.addEventListener("visibilitychange", () => {
  if (document.hidden) stopPlayback();
});
window.addEventListener("pagehide", stopPlayback);

export function nativeVideo(src, title, poster) {
  const video = element("video");
  video.preload = "none";
  video.src = src;
  video.ariaLabel = title;
  video.controls = true;
  video.playsInline = true;
  if (poster) video.poster = poster;

  const player = { stop: () => video.pause() };
  video.addEventListener("play", () => {
    if (document.hidden || !video.isConnected) video.pause();
    else claimPlayback(player);
  });
  for (const event of ["pause", "ended", "error"]) {
    video.addEventListener(event, () => {
      if (video.paused || video.ended || video.error) releasePlayback(player);
    });
  }
  return video;
}

export function playFilm(video) {
  stopPlayback();
  if (!document.hidden) video.play().catch(() => {});
}

const paletteCache = new Map();

function getPalette(url) {
  if (!paletteCache.has(url)) {
    const samples = fetchJson(url).then(({ samples }) => samples
      .filter(({ t, color }) => Number.isFinite(t) && /^#[\da-f]{6}$/i.test(color))
      .map(({ t, color }) => ({
        t,
        rgb: color.slice(1).match(/../g).map(channel => parseInt(channel, 16))
      }))
      .sort((a, b) => a.t - b.t))
      .catch(() => []);
    paletteCache.set(url, samples);
  }
  return paletteCache.get(url);
}

function interpolate(samples, time) {
  let left = 0;
  let right = samples.length - 1;
  while (right - left > 1) {
    const middle = Math.floor((left + right) / 2);
    if (samples[middle].t <= time) left = middle;
    else right = middle;
  }
  const a = samples[left];
  const b = samples[right];
  const mix = b.t === a.t ? 0 : Math.min(1, Math.max(0, (time - a.t) / (b.t - a.t)));
  return a.rgb.map((value, index) => Math.round(value + (b.rgb[index] - value) * mix)).join(" ");
}

export function filmPalette(surface, project, settings) {
  if (!project.palette) return () => () => {};
  surface.classList.add("palette-surface");
  if (settings) {
    const setting = element("label", "static-setting");
    const checkbox = element("input", "static-light");
    checkbox.type = "checkbox";
    checkbox.checked = reducedMotion.matches;
    setting.append(checkbox, "Static background");
    settings.append(setting);
  }

  let samples = [];
  let readTime = () => project.coverTime ?? 0;
  function paint() {
    if (samples.length) surface.style.setProperty("--frame-color", interpolate(samples, readTime()));
  }
  getPalette(project.palette).then(result => {
    samples = result;
    paint();
  });

  return (video, offset = 0) => {
    readTime = () => video.currentTime + offset;
    const events = ["timeupdate", "seeked", "loadedmetadata", "pause", "ended"];
    for (const event of events) video.addEventListener(event, paint);
    paint();
    return () => {
      for (const event of events) video.removeEventListener(event, paint);
      readTime = () => project.coverTime ?? 0;
      paint();
    };
  };
}

const audioKey = "artsau-preview-audio";
const audio = { volume: 0.4, muted: false };
try {
  const saved = JSON.parse(sessionStorage.getItem(audioKey));
  if (saved && Number.isFinite(saved.volume)) audio.volume = Math.min(1, Math.max(0, saved.volume));
  if (typeof saved?.muted === "boolean") audio.muted = saved.muted;
} catch {
  // A restricted browser can still keep the preference for this page.
}

function saveAudio() {
  try {
    sessionStorage.setItem(audioKey, JSON.stringify(audio));
  } catch {
    // The preference remains in memory.
  }
}

function streamPreview(project, frame, controls) {
  // The card already owns the poster until the first decoded frame.
  const video=nativeVideo(project.preview, project.title);
  video.controls=false;
  video.loop=video.muted=true;
  video.preload="none";
  video.hidden=true;
  frame.prepend(video);
  const toggle=element("button","media-button","Play preview");
  toggle.type="button";
  controls.append(toggle);
  let visible=false, paused=false;
  const stop=()=>video.pause();
  const start=()=>video.play().catch(()=>{ toggle.textContent="Play preview"; });
  video.onplaying=()=>{
    video.hidden=false;
    toggle.textContent="Pause preview";
  };
  video.onpause=()=>{ toggle.textContent=video.currentTime?"Resume preview":"Play preview"; };
  toggle.onclick=()=>{
    paused=!video.paused;
    if(paused) stop();
    else start();
  };
  const sync=()=>{
    const blocked=frame.closest("[inert], [hidden]") || frame.parentElement.querySelector("details[open]");
    if(!visible || blocked || document.hidden) stop();
    else if(!paused && !reducedMotion.matches && !activePlayer) start();
  };
  new IntersectionObserver(([entry])=>{
    visible=entry.intersectionRatio>=.3;
    sync();
  },{threshold:[0,.3]}).observe(frame);
  // The sticky player is in the viewport even while the camera covers it.
  queueMicrotask(()=>{
    const observer=new MutationObserver(sync);
    observer.observe(frame.closest(".wrap"),{attributes:true,attributeFilter:["inert"]});
    frame.parentElement.querySelector("details")?.addEventListener("toggle",sync);
  });
  document.addEventListener("visibilitychange",sync);
  return {start,stop};
}

export function previewController(project, frame, controls, attachPalette) {
  if(project.id==="livestream-graphics") return streamPreview(project,frame,controls);
  const toggle = element("button", "media-button", "Play preview");
  const sound = element("button", "media-button");
  const volumeControl = element("label", "volume-control");
  const volume = element("input");
  toggle.type = sound.type = "button";
  volume.type = "range";
  volume.min = "0";
  volume.max = "1";
  volume.step = "0.05";
  volume.ariaLabel = "Preview volume";
  volumeControl.append(volume);
  controls.append(toggle, sound, volumeControl);

  let session;
  function renderControls() {
    toggle.textContent = session ? "Stop preview" : "Play preview";
    sound.hidden = volumeControl.hidden = !session?.playing || !project.previewHasSound;
    if (session) sound.textContent = session.video.muted ? "Enable sound" : "Mute sound";
    volume.value = audio.volume;
  }
  renderControls();

  function start() {
    if (session || document.hidden) return;
    const video = element("video");
    if (project.preview === project.film && project.cover) video.poster = project.cover;
    video.src = project.preview;
    video.loop = video.playsInline = true;
    video.volume = audio.volume;
    video.muted = !project.previewHasSound || audio.muted;
    video.hidden = true;
    video.setAttribute("aria-hidden", "true");
    frame.prepend(video);

    const player = {
      video,
      playing: false,
      attempt: 0,
      detachPalette: null,
      stop() {
        if (session !== player) return;
        session = undefined;
        releasePlayback(player);
        video.pause();
        video.remove();
        player.detachPalette?.();
        frame.classList.remove("preview-active");
        renderControls();
      }
    };
    session = player;
    frame.classList.add("preview-active");
    claimPlayback(player);
    renderControls();
    video.addEventListener("error", player.stop);
    attemptPlay(player, true);
  }

  async function attemptPlay(player, retryMuted) {
    const attempt = ++player.attempt;
    const { video } = player;
    const isCurrent = () => session === player && player.attempt === attempt;
    try {
      await video.play();
      if (!isCurrent()) return;
      if (document.hidden) {
        player.stop();
        return;
      }
      video.hidden = false;
      player.playing = true;
      player.detachPalette ??= attachPalette(video, project.previewOffset ?? 0);
      renderControls();
    } catch (error) {
      if (!isCurrent()) return;
      if (retryMuted && error.name === "NotAllowedError" && !video.muted) {
        video.muted = true;
        attemptPlay(player, false);
      } else {
        player.stop();
      }
    }
  }

  toggle.addEventListener("click", () => {
    if (session) session.stop();
    else start();
  });
  sound.addEventListener("click", () => {
    if (!session) return;
    const { video } = session;
    audio.muted = !video.muted;
    video.muted = audio.muted;
    video.volume = audio.volume;
    saveAudio();
    renderControls();
    if (!audio.muted) attemptPlay(session, false);
  });
  volume.addEventListener("input", () => {
    if (!session) return;
    audio.volume = Number(volume.value);
    session.video.volume = audio.volume;
    saveAudio();
  });
  return { start, stop: () => session?.stop() };
}

let viewerLibrary;
// Parse the viewer on the first scroll towards the work section. A direct
// jump or a model click still uses the same in-flight import.
if(document.querySelector("#projects") && !navigator.connection?.saveData){
  window.addEventListener("scroll",()=>{
    const section=document.querySelector(".model-track");
    if(section?.offsetHeight && section.getBoundingClientRect().top>-innerHeight)
      loadViewer().catch(()=>{});
  },{once:true,passive:true});
}
function loadViewer() {
  return viewerLibrary ??= import("./vendor/model-viewer/dist/model-viewer.min.js").catch(error => {
    viewerLibrary = undefined;
    throw error;
  });
}

const nearbyModels = "IntersectionObserver" in window && !navigator.connection?.saveData
  ? new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      nearbyModels.disconnect();
      loadViewer().catch(() => {});
    }, { rootMargin: "145px" })
  : null;
let webGLAvailable = false;

function supportsWebGL() {
  if (!webGLAvailable) {
    const context = document.createElement("canvas").getContext("webgl2");
    webGLAvailable = Boolean(context);
    context?.getExtension("WEBGL_lose_context")?.loseContext();
  }
  return webGLAvailable;
}

async function applyModelFinish(viewer, project) {
  if (project.modelMaterials) {
    await Promise.allSettled(viewer.model.materials.map(async material => {
      const path = project.modelMaterials[material.name]?.baseColor;
      if (!path) return;
      const texture = await viewer.createTexture(path);
      if (viewer.isConnected) material.pbrMetallicRoughness.baseColorTexture.setTexture(texture);
    }));
  }
  const paths = project.modelTextures;
  if (!paths && project.modelFinish !== "clay" && !project.modelDoubleSided) return;
  const [material] = viewer.model.materials;
  const pbr = material?.pbrMetallicRoughness;
  if (project.modelDoubleSided) material?.setDoubleSided(true);
  if (pbr && project.modelFinish === "clay") {
    pbr.setBaseColorFactor("#91959e");
    pbr.setMetallicFactor(0.08);
    pbr.setRoughnessFactor(0.68);
  }
  if (!paths) return;
  const targets = {
    baseColor: pbr?.baseColorTexture,
    normal: material?.normalTexture,
    occlusion: material?.occlusionTexture
  };
  await Promise.allSettled(Object.entries(targets).map(async ([name, target]) => {
    if (!target || !paths[name]) return;
    const texture = await viewer.createTexture(paths[name]);
    if (!viewer.isConnected) return;
    target.setTexture(texture);
    if (name === "baseColor" && project.modelFinish === "clay") pbr.setBaseColorFactor("#ffffff");
  }).concat(paths.metallic && paths.roughness && pbr ? [applyMetallicRoughness(viewer, pbr, paths)] : []));
}

async function applyMetallicRoughness(viewer, pbr, paths) {
  const [roughness, metallic] = await Promise.all([paths.roughness, paths.metallic].map(async path => {
    const response = await fetch(path);
    if (!response.ok) throw new Error(`Could not load ${path}`);
    return createImageBitmap(await response.blob(), { colorSpaceConversion: "none" });
  }));
  const canvas = document.createElement("canvas");
  canvas.width = roughness.width;
  canvas.height = roughness.height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  context.drawImage(roughness, 0, 0);
  const packed = context.getImageData(0, 0, canvas.width, canvas.height);
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.drawImage(metallic, 0, 0, canvas.width, canvas.height);
  const metal = context.getImageData(0, 0, canvas.width, canvas.height);
  roughness.close();
  metallic.close();
  for (let i = 0; i < packed.data.length; i += 4) {
    packed.data[i + 1] = packed.data[i];
    packed.data[i + 2] = metal.data[i];
    packed.data[i] = packed.data[i + 3] = 255;
  }
  context.putImageData(packed, 0, 0);
  const blob = await new Promise(resolve => canvas.toBlob(resolve));
  if (!blob || !viewer.isConnected) return;
  const url = URL.createObjectURL(blob);
  try {
    const texture = await viewer.createTexture(url);
    if (viewer.isConnected) {
      pbr.metallicRoughnessTexture.setTexture(texture);
      pbr.setMetallicFactor(1);
      pbr.setRoughnessFactor(1);
    }
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function modelController(project, frame, controls, status, onActivate) {
  if (!viewerLibrary) nearbyModels?.observe(frame);
  if (project.modelView) frame.classList.add("arena-frame");
  const slot = element("div", "model-slot");
  const toggle = element("button", "media-button", "Explore 3D");
  const meshToggle = project.meshView ? element("button", "media-button", "Show mesh") : null;
  // Keep native pinch and orbit controls. Unmodified wheel events belong
  // to the page, including when a model loaded under a stationary pointer.
  slot.addEventListener("wheel",event=>{
    if(!event.shiftKey && !event.ctrlKey)event.stopPropagation();
  },{capture:true,passive:true});
  const zoomButtons = [];
  let heightControl;
  let heightInput;
  toggle.type = "button";
  frame.querySelector(".cover").after(slot);
  if(!project.modelView){
    const tip=element("span","model-gesture-tip");
    tip.hidden=true;
    tip.setAttribute("role","status");
    frame.append(tip);
    let hideTip;
    function showTip(touch){
      tip.textContent=touch?"Drag to rotate · Pinch to zoom":"Drag to rotate · Shift + wheel to zoom";
      tip.hidden=false;
      clearTimeout(hideTip);
      hideTip=setTimeout(()=>{tip.hidden=true;},3100);
    }
    slot.addEventListener("pointerdown",event=>{
      if(event.isPrimary && event.button===0)showTip(event.pointerType==="touch");
    },{capture:true,passive:true});
    slot.addEventListener("focusin",event=>{
      if(event.target.matches(":focus-visible"))showTip(false);
    });
    frame.addEventListener("modelreset",()=>{clearTimeout(hideTip);tip.hidden=true;});
  }
  if (project.petals) {
    slot.classList.add("sakura-sky");
    const petals = element("div", "arena-petals");
    petals.setAttribute("aria-hidden", "true");
    for (let i = 0; i < 12; i++) {
      const petal = element("span");
      petal.style.setProperty("--start", `${(i * 37) % 100}%`);
      petal.style.setProperty("--delay", `${-i * 1.37}s`);
      petal.style.setProperty("--duration", `${8 + i % 5}s`);
      petals.append(petal);
    }
    slot.append(petals);
  }
  controls.append(toggle);
  if (meshToggle) {
    meshToggle.type = "button";
    meshToggle.hidden = true;
    controls.append(meshToggle);
  }
  let viewer;
  let meshMode = false;
  const framingMargin = 6;
  let baseFov = project.modelView?.fov;
  function updateFramingZoom() {
    viewer.fieldOfView = `${baseFov + framingMargin * Number(heightInput.value)}deg`;
  }
  function updateCameraTarget() {
    const { target: [x, y, z], lift } = project.modelView;
    viewer.cameraTarget = `${x}m ${y + lift * Number(heightInput.value)}m ${z}m`;
    updateFramingZoom();
  }
  if (project.modelView) {
    for (const [label, delta] of [["Zoom in", -3], ["Zoom out", 3]]) {
      const button = element("button", "media-button", label);
      button.type = "button";
      button.hidden = true;
      button.addEventListener("click", () => {
        baseFov = Math.min(project.modelView.fov, Math.max(12, baseFov + delta));
        updateFramingZoom();
      });
      controls.append(button);
      zoomButtons.push(button);
    }
    heightControl = element("label", "arena-height");
    heightControl.append(element("span", "", "Raise view ↓"));
    heightInput = element("input");
    heightInput.type = "range";
    heightInput.min = "0";
    heightInput.max = "1";
    heightInput.step = "0.05";
    heightInput.value = "0";
    heightInput.addEventListener("input", updateCameraTarget);
    heightControl.append(heightInput);
    heightControl.hidden = true;
    frame.append(heightControl);
  }

  function reset() {
    frame.dispatchEvent(new Event("modelreset"));
    viewer?.remove();
    viewer = undefined;
    slot.classList.remove("is-ready");
    frame.classList.remove("model-active");
    toggle.textContent = "Explore 3D";
    for (const button of zoomButtons) button.hidden = true;
    if (heightControl) heightControl.hidden = true;
    if (meshToggle) meshToggle.hidden = true;
    meshMode = false;
  }

  async function activate(preload=false) {
    if (viewer) return;
    if(preload!==true) onActivate?.();
    status.hidden = true;
    const model = element("model-viewer");
    viewer = model;
    frame.classList.add("model-active");
    toggle.textContent = "Cancel 3D";

    function unavailable() {
      if (model !== viewer) return;
      reset();
      status.textContent = "Interactive 3D is unavailable. Showing the project cover.";
      status.hidden = false;
    }

    try {
      await loadViewer();
      if(model!==viewer)return;
      if (!supportsWebGL()) {
        unavailable();
        return;
      }
      if(preload===true && project.id==="medieval-sword"){
        // Avoid competing with the knight's shader setup on the same frame.
        await new Promise(resolve=>setTimeout(resolve,240));
      }
      if (model !== viewer) return;
      model.setAttribute("alt", `Interactive model of ${project.title}`);
      model.setAttribute("camera-controls", "");
      model.setAttribute("touch-action", "pan-y");
      model.setAttribute("interaction-prompt", "none");
      model.setAttribute("loading", "eager");
      model.setAttribute("tone-mapping", "neutral");
      model.setAttribute("shadow-intensity", "0.6");
      if (project.modelFinish === "clay") model.setAttribute("camera-orbit", "18deg 68deg auto");
      if (project.modelView) {
        const { theta, phi, radius, fov, top, bottom } = project.modelView;
        const orbit = (azimuth, polar, distance = radius) => `${azimuth}deg ${polar}deg ${distance}m`;
        model.setAttribute("camera-orbit", orbit(theta, phi));
        model.setAttribute("min-camera-orbit", orbit(theta - 18, top, radius * 0.75));
        model.setAttribute("max-camera-orbit", orbit(theta + 18, bottom));
        heightInput.value = "0";
        baseFov = fov;
        updateCameraTarget();
        model.setAttribute("field-of-view", `${fov}deg`);
        model.setAttribute("min-field-of-view", "12deg");
        model.setAttribute("max-field-of-view", `${fov + framingMargin}deg`);
        model.setAttribute("disable-pan", "");
      }
      if (project.modelEnvironment) {
        if (!project.petals) model.setAttribute("skybox-image", project.modelEnvironment);
        model.setAttribute("environment-image", project.modelLighting ?? project.modelEnvironment);
      }
      model.addEventListener("load", async () => {
        const showingMesh = meshMode;
        if (!showingMesh) await applyModelFinish(model, project);
        if (model !== viewer) return;
        slot.classList.add("is-ready");
        frame.dispatchEvent(new Event("modelready"));
        for (const button of zoomButtons) button.hidden = false;
        if (heightControl) heightControl.hidden = false;
        if (meshToggle) {
          meshToggle.hidden = false;
          meshToggle.disabled = false;
          meshToggle.textContent = showingMesh ? "Material preview" : "Show mesh";
          model.jumpCameraToGoal();
        }
        status.textContent = showingMesh ? "Mesh view · polygon edges." :
          project.modelView ? "Drag the model to rotate. Pull the Raise view slider down to see higher." :
          "Drag to rotate. Shift + wheel or pinch to zoom.";
        status.hidden = false;
        toggle.textContent = "Show cover";
      });
      model.addEventListener("error", () => {
        if (model === viewer && meshMode) {
          meshMode = false;
          model.src = project.model;
        } else {
          unavailable();
        }
      });
      model.setAttribute("src", project.model);
      slot.append(model);
    } catch {
      unavailable();
    }
  }

  function showCover() {
    reset();
    status.hidden = true;
  }

  toggle.addEventListener("click", () => {
    if (viewer) showCover();
    else activate();
  });
  meshToggle?.addEventListener("click", () => {
    const { theta, phi, radius } = viewer.getCameraOrbit();
    const { x, y, z } = viewer.getCameraTarget();
    viewer.cameraOrbit = `${theta}rad ${phi}rad ${radius}m`;
    viewer.cameraTarget = `${x}m ${y}m ${z}m`;
    viewer.fieldOfView = `${viewer.getFieldOfView()}deg`;
    meshToggle.disabled = true;
    meshMode = !meshMode;
    viewer.src = meshMode ? project.meshView : project.model;
  });
  return { activate, showCover };
}
