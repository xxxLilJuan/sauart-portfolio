// Run with Node and sharp installed. Original model.glb files stay untouched.
const fs = require("node:fs");
const sharp = require("sharp");

async function optimize(path) {
  const file = fs.readFileSync(path);
  const end = 20 + file.readUInt32LE(12);
  const scene = JSON.parse(file.toString("utf8", 20, end));
  const binary = file.subarray(end + 8);
  const chunks = [];
  let length = 0;
  for (const [index, view] of scene.bufferViews.entries()) {
    const start = view.byteOffset ?? 0;
    let data = binary.subarray(start, start + view.byteLength);
    const image = scene.images.find(item => item.bufferView === index);
    if (image) {
      const normal = scene.materials.some(m =>
        m.normalTexture && scene.textures[m.normalTexture.index].source === scene.images.indexOf(image));
      data = await sharp(data).resize({width: 2048, height: 2048, fit: "inside", withoutEnlargement: true})
        .webp({quality: normal ? 95 : 90, smartSubsample: true, effort: 5}).toBuffer();
      image.mimeType = "image/webp";
    }
    view.byteOffset = length;
    view.byteLength = data.length;
    const padding = (4 - data.length % 4) % 4;
    chunks.push(data, Buffer.alloc(padding));
    length += data.length + padding;
  }
  for (const texture of scene.textures) {
    texture.extensions ??= {};
    texture.extensions.EXT_texture_webp = {source: texture.source};
    delete texture.source;
  }
  for (const key of ["extensionsUsed", "extensionsRequired"]) {
    (scene[key] ??= []).push("EXT_texture_webp");
  }
  scene.buffers[0].byteLength = length;
  const json = Buffer.from(JSON.stringify(scene));
  const padded = Buffer.concat([json, Buffer.alloc((4 - json.length % 4) % 4, 32)]);
  const header = Buffer.from(file.subarray(0, 20));
  header.writeUInt32LE(28 + padded.length + length, 8);
  header.writeUInt32LE(padded.length, 12);
  const binHeader = Buffer.from(file.subarray(end, end + 8));
  binHeader.writeUInt32LE(length);
  const output = Buffer.concat([header, padded, binHeader, ...chunks]);
  fs.writeFileSync(path.replace(/model\.glb$/, "web.glb"), output);
  console.log(path, file.length, output.length);
}

(async () => {
  for (const {model} of require("./data/projects.json")) {
    if (model && !model.endsWith("/savorsphere-arena/model.glb")) await optimize(model.replace(/web\.glb$/, "model.glb"));
  }
})();
