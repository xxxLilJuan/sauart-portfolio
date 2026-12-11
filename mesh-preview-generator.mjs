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

function readIndex(json, binary, accessorIndex) {
  const accessor = json.accessors[accessorIndex];
  const view = json.bufferViews[accessor.bufferView];
  const offset = (view.byteOffset ?? 0) + (accessor.byteOffset ?? 0);
  const stride = view.byteStride ?? ({ 5121: 1, 5123: 2, 5125: 4 })[accessor.componentType];
  const read = ({ 5121: "readUInt8", 5123: "readUInt16LE", 5125: "readUInt32LE" })[accessor.componentType];
  if (!read) throw new Error(`Unsupported index type ${accessor.componentType}`);
  return Array.from({ length: accessor.count }, (_, i) => binary[read](offset + i * stride));
}

function trianglesFrom(indices, mode) {
  const triangles = [];
  if (mode === 4) {
    for (let i = 0; i + 2 < indices.length; i += 3) triangles.push([indices[i], indices[i + 1], indices[i + 2]]);
  } else if (mode === 5) {
    for (let i = 0; i + 2 < indices.length; i++) {
      triangles.push(i % 2
        ? [indices[i + 1], indices[i], indices[i + 2]]
        : [indices[i], indices[i + 1], indices[i + 2]]);
    }
  } else if (mode === 6) {
    for (let i = 1; i + 1 < indices.length; i++) triangles.push([indices[0], indices[i], indices[i + 1]]);
  }
  return triangles;
}

function makeLineIndices(triangles) {
  const edges = new Set();
  const result = [];
  for (const [a, b, c] of triangles) {
    for (const [from, to] of [[a, b], [b, c], [c, a]]) {
      if (from === to) continue;
      const lo = Math.min(from, to);
      const hi = Math.max(from, to);
      const key = `${lo}:${hi}`;
      if (edges.has(key)) continue;
      edges.add(key);
      result.push(from, to);
    }
  }
  return result;
}

function makeMeshPreview(json, originalBinary) {
  const chunks = [originalBinary];
  let binaryLength = originalBinary.length;
  const appendIndices = values => {
    const padding = (4 - binaryLength % 4) % 4;
    if (padding) {
      chunks.push(Buffer.alloc(padding));
      binaryLength += padding;
    }
    const offset = binaryLength;
    const buffer = Buffer.alloc(values.length * 4);
    values.forEach((value, i) => buffer.writeUInt32LE(value, i * 4));
    chunks.push(buffer);
    binaryLength += buffer.length;
    const bufferView = json.bufferViews.length;
    json.bufferViews.push({ buffer: 0, byteOffset: offset, byteLength: buffer.length, target: 34963 });
    const accessor = json.accessors.length;
    json.accessors.push({
      bufferView,
      componentType: 5125,
      count: values.length,
      type: "SCALAR",
      ...(values.length ? { min: [Math.min(...values)], max: [Math.max(...values)] } : {})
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
  for (const mesh of json.meshes) {
    const additions = [];
    for (const primitive of mesh.primitives) {
      const position = primitive.attributes?.POSITION;
      if (position === undefined) continue;
      const count = json.accessors[position].count;
      const indices = primitive.indices === undefined
        ? Array.from({ length: count }, (_, i) => i)
        : readIndex(json, Buffer.concat(chunks), primitive.indices);
      const edges = makeLineIndices(trianglesFrom(indices, primitive.mode ?? 4));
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
  console.log(`${destination}: ${edgeCount.toLocaleString()} edges`);
}
