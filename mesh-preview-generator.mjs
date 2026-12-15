import { readFile, writeFile } from "node:fs/promises";

const sources = [
  "assets/projects/savorsphere-arena/savorsphere-arena/model.glb",
  "assets/projects/savorsphere-arena/savorsphere-balance/model.glb",
  "assets/projects/savorsphere-arena/savorsphere-sumo/model.glb",
  "assets/projects/savorsphere-food/model.glb"
];

function parseGlb(bytes) {
  if (bytes.toString("ascii", 0, 4) !== "glTF") throw new Error("Not a GLB file");
  let offset = 12;
  let json;
  let binary;
  while (offset < bytes.length) {
    const length = bytes.readUInt32LE(offset);
    const type = bytes.readUInt32LE(offset + 4);
    const data = bytes.subarray(offset + 8, offset + 8 + length);
    if (type === 0x4e4f534a) json = JSON.parse(data.toString("utf8"));
    if (type === 0x004e4942) binary = Buffer.from(data);
    offset += 8 + length;
  }
  if (!json || !binary) throw new Error("GLB must contain JSON and BIN chunks");
  return { json, binary };
}


const topology = JSON.parse(await readFile("source-edges.json", "utf8"));
function originalEdges(json, binary, position, name) {
  const [vertices, edges] = topology[name];
  const accessor = json.accessors[position];
  const view = json.bufferViews[accessor.bufferView];
  const key = point => point.map(x => Math.round(x * 100000)).join(",");
  const lookup = new Map();
  for (let i = 0; i < accessor.count; i++) {
    const start = view.byteOffset + (accessor.byteOffset ?? 0) + i * (view.byteStride ?? 12);
    lookup.set(key([0,4,8].map(d => binary.readFloatLE(start+d))), i);
  }
  const ids = vertices.map(v => lookup.get(key(name === "Arena2Grass" ? v.map(x => x*5) : v)));
  const lines = edges.filter(([a,b]) => ids[a] !== undefined && ids[b] !== undefined);
  if (lines.length !== edges.length) throw new Error("Unmatched Blender edges: " + name);
  return lines.flatMap(([a,b]) => [ids[a],ids[b]]);
}

function makeMeshPreview(json, originalBinary) {
  // Keep geometry and instance transforms, omit embedded texture data.
  const images = new Set(json.images.map(image => image.bufferView));
  const mapping = new Map();
  const parts = [];
  let offset = 0;
  json.bufferViews = json.bufferViews.filter((view, index) => {
    if (images.has(index)) return false;
    mapping.set(index, mapping.size);
    const start = view.byteOffset ?? 0;
    const padding = (4 - view.byteLength % 4) % 4;
    parts.push(originalBinary.subarray(start, start + view.byteLength), Buffer.alloc(padding));
    view.byteOffset = offset;
    offset += view.byteLength + padding;
    return true;
  });
  originalBinary = Buffer.concat(parts);
  for (const accessor of json.accessors) accessor.bufferView = mapping.get(accessor.bufferView);
  for (const key of ["images", "textures", "samplers"]) delete json[key];
  json.materials = [];
  const chunks = [originalBinary];
  let binaryLength = originalBinary.length;
  const appendIndices = (values, positions = false) => {
    const padding = (4 - binaryLength % 4) % 4;
    if (padding) {
      chunks.push(Buffer.alloc(padding));
      binaryLength += padding;
    }
    const offset = binaryLength;
    const size = positions || values.some(i => i >= 65535) ? 4 : 2;
    const buffer = Buffer.alloc(values.length * size);
    values.forEach((value, i) => positions ? buffer.writeFloatLE(value, i * size)
      : buffer.writeUIntLE(value, i * size, size));
    chunks.push(buffer);
    binaryLength += buffer.length;
    const bufferView = json.bufferViews.length;
    json.bufferViews.push({ buffer: 0, byteOffset: offset, byteLength: buffer.length, target: positions ? 34962 : 34963 });
    const accessor = json.accessors.length;
    json.accessors.push({
      bufferView,
      componentType: positions ? 5126 : size === 2 ? 5123 : 5125,
      count: values.length / (positions ? 3 : 1),
      type: positions ? "VEC3" : "SCALAR"
    });
    return accessor;
  };

  const neutral = json.materials.length;
  json.materials.push({
    name: "Mesh preview surface",
    pbrMetallicRoughness: { baseColorFactor: [0.095, 0.13, 0.17, 1], metallicFactor: 0, roughnessFactor: 0.85 }
  });
  const edgeMaterial = json.materials.length;
  json.materials.push({
    name: "Edit mesh edges",
    pbrMetallicRoughness: { baseColorFactor: [0.46, 0.75, 0.9, 1] },
    emissiveFactor: [0.06, 0.1, 0.13]
  });

  let edgeCount = 0;
  const treeEdges = new Map();
  for (const [index, mesh] of json.meshes.entries()) {
    const additions = [];
    for (const primitive of mesh.primitives) {
      const position = primitive.attributes?.POSITION;
      if (position === undefined) continue;
      const name = json.nodes.find(node => node.mesh === index).name;
      if (topology[name]?.quads) {
        const {points, quads} = topology[name];
        const pos = appendIndices(points.flat(), true);
        for (const bound of ["min", "max"]) {
          json.accessors[pos][bound] = [0,1,2].map(axis => Math[bound](...points.map(p => p[axis])));
        }
        const lines = new Map();
        for (const quad of quads) {
          quad.forEach((a,i) => {
            const b = quad[(i+1)%4];
            lines.set(Math.min(a,b)*points.length + Math.max(a,b), [a,b]);
          });
        }
        // Only the solid fill needs triangles. Draw the four perimeter edges separately.
        primitive.attributes = {POSITION: pos};
        primitive.indices = appendIndices(quads.flatMap(([a,b,c,d]) => [a,b,c,a,c,d]));
        primitive.material = neutral;
        additions.push({attributes: {POSITION: pos}, indices: appendIndices([...lines.values()].flat()),
          material: edgeMaterial, mode: 1});
        edgeCount += lines.size;
        continue;
      }
      const edges = name.endsWith(" distant instances")
        ? treeEdges.get(name.split(" ")[0]).filter(i => i < json.accessors[position].count)
        : originalEdges(json, originalBinary, position, name);
      if (["GreenTrees", "Sakuras"].includes(name)) {
        // Distant copies use the same vertex order as the first tree.
        treeEdges.set(name, edges);
      }
      if (!edges.length) continue;
      primitive.material = neutral;
      const edgeAccessor = appendIndices(edges);
      additions.push({ attributes: { POSITION: position }, indices: edgeAccessor, material: edgeMaterial, mode: 1 });
      edgeCount += edges.length / 2;
    }
    mesh.primitives.push(...additions);
  }
  if (!edgeCount) throw new Error("No triangle geometry found for mesh preview");
  json.buffers[0].byteLength = binaryLength;
  return { binary: Buffer.concat(chunks), edgeCount };
}

function packGlb(json, binary) {
  const jsonChunk = Buffer.from(JSON.stringify(json));
  const jsonPad = (4 - jsonChunk.length % 4) % 4;
  const binPad = (4 - binary.length % 4) % 4;
  const paddedJson = Buffer.concat([jsonChunk, Buffer.alloc(jsonPad, 0x20)]);
  const paddedBinary = Buffer.concat([binary, Buffer.alloc(binPad)]);
  const total = 12 + 8 + paddedJson.length + 8 + paddedBinary.length;
  const header = Buffer.alloc(12);
  header.write("glTF", 0, "ascii");
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(total, 8);
  const jsonHeader = Buffer.alloc(8);
  jsonHeader.writeUInt32LE(paddedJson.length, 0);
  jsonHeader.writeUInt32LE(0x4e4f534a, 4);
  const binHeader = Buffer.alloc(8);
  binHeader.writeUInt32LE(paddedBinary.length, 0);
  binHeader.writeUInt32LE(0x004e4942, 4);
  return Buffer.concat([header, jsonHeader, paddedJson, binHeader, paddedBinary]);
}

for (const source of sources) {
  const { json, binary } = parseGlb(await readFile(source));
  const { binary: preview, edgeCount } = makeMeshPreview(json, binary);
  const destination = source.replace(/model\.glb$/, "mesh.glb");
  await writeFile(destination, packGlb(json, preview));
  console.log(destination, edgeCount, preview.length);
}
