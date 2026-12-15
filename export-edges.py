# blender -b --factory-startup -Y -P export-edges.py -- <SavorSphere directory>
# Then run node mesh-preview-generator.mjs from the repository root.
import bpy, bmesh, json, pathlib, sys

root = pathlib.Path(sys.argv[-1])
edges = {}
for name in ("ARENOS", "FoodPack"):
    bpy.ops.wm.open_mainfile(filepath=str(root / (name + ".blend")), use_scripts=False)
    graph = bpy.context.evaluated_depsgraph_get()
    for obj in bpy.context.scene.objects:
        if obj.type != "MESH":
            continue
        mesh = obj.evaluated_get(graph).data
        if name == "FoodPack" or obj.name in {"flat", "PradStog.001", "BoksoRIngas", "MetalBeams"}:
            bm = bmesh.new()
            bm.from_mesh(mesh)
            bmesh.ops.join_triangles(bm, faces=[f for f in bm.faces if len(f.verts)==3],
                                     angle_face_threshold=0.45, angle_shape_threshold=1.3)
            # Split only connected components containing non-quads.
            pending = [f for f in bm.faces if len(f.verts) != 4]
            split = set(pending)
            while pending:
                for edge in pending.pop().edges:
                    for other in edge.link_faces:
                        if other not in split:
                            split.add(other)
                            pending.append(other)
            bm.verts.index_update()
            points = [v.co.copy() for v in bm.verts]
            def add(co):
                points.append(co)
                return len(points)-1
            mids = {e: add((e.verts[0].co + e.verts[1].co)*0.5) for e in bm.edges
                    if any(f in split for f in e.link_faces)}
            quads = []
            for f in bm.faces:
                if f not in split:
                    quads.append([v.index for v in f.verts])
                    continue
                center = add(f.calc_center_median())
                for loop in f.loops:
                    quads.append([loop.vert.index, mids[loop.edge], center, mids[loop.link_loop_prev.edge]])
            assert all(len(q)==4 for q in quads)
            edges[obj.name] = {"points": [[v.x,v.z,-v.y] for v in points], "quads": quads}
            bm.free()
            continue
        edges[obj.name] = [[[v.co.x, v.co.z, -v.co.y] for v in mesh.vertices],
                           [list(e.vertices) for e in mesh.edges]]
pathlib.Path("source-edges.json").write_text(json.dumps(edges))
