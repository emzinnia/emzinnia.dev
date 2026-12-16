"""Rebuild the article artwork using Blender 5, cwebp and ffmpeg.

blender --background --factory-startup --python scripts/render-article.py
blender --background --factory-startup --python scripts/render-article.py -- roll
blender --background --factory-startup --python scripts/render-article.py -- fear

The models live here. Only their transparent renders are shipped to the browser.
"""
import random
import subprocess
import sys
import tempfile
from math import cos, sin, pi, radians
from pathlib import Path

import bpy
from mathutils import Vector
from mathutils.geometry import interpolate_bezier

OUT = Path(__file__).resolve().parents[1] / "src/lib/images/optimized"
args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
scratch = tempfile.TemporaryDirectory()
work = Path(scratch.name)
if "fear" in args:
    # Keep an open Blender project intact when invoked through Blender MCP.
    bpy.context.window.scene = bpy.data.scenes.new("Fear & Respect")
else:
    bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.samples = 12 if "roll" in args else 40
scene.cycles.max_bounces = 4
scene.cycles.use_denoising = True
scene.render.film_transparent = True
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGBA"
scene.render.resolution_percentage = 100
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = "AgX - Medium High Contrast"
scene.world = bpy.data.worlds.new("Sky")
scene.world.color = (0.32, 0.37, 0.55)
bpy.ops.object.camera_add(location=(0, -18, 0), rotation=(pi/2, 0, 0))
camera = scene.camera = bpy.context.object
camera.data.type = "ORTHO"


def light(position, color, power, size):
    bpy.ops.object.light_add(type="AREA", location=position)
    source = bpy.context.object
    source.rotation_euler = (-source.location).to_track_quat("-Z", "Y").to_euler()
    source.data.energy, source.data.size, source.data.color = power, size, color


light((-4, -4, 6), (1, .87, .65), 950, 3)
light((4, -2, .5), (.45, .58, 1), 175, 4)
light((1, 2, 5), (1, .76, .37), 1050, 2)


def material(name, color, metal=0, rough=.42, grain=0):
    mat = bpy.data.materials.new(name)
    nodes, link = mat.node_tree.nodes, mat.node_tree.links.new
    bsdf = nodes.get("Principled BSDF")
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = metal
    bsdf.inputs["Base Color"].default_value = (*color, 1)
    if grain:
        noise = nodes.new("ShaderNodeTexNoise")
        noise.inputs["Scale"].default_value = grain
        noise.inputs["Detail"].default_value = 5
        noise.inputs["Roughness"].default_value = .68
        ramp = nodes.new("ShaderNodeValToRGB")
        dark, bright = ramp.color_ramp.elements
        dark.position, bright.position = .32, .62
        dark.color = (*(c*.55 for c in color), 1)
        bright.color = (*color, 1)
        link(noise.outputs["Fac"], ramp.inputs[0])
        link(ramp.outputs[0], bsdf.inputs["Base Color"])
        bump = nodes.new("ShaderNodeBump")
        bump.inputs["Strength"].default_value = .25
        bump.inputs["Distance"].default_value = .009
        link(noise.outputs["Fac"], bump.inputs["Height"])
        link(bump.outputs[0], bsdf.inputs["Normal"])
    return mat


def finish(obj, mat, bevel=0):
    obj.data.materials.append(mat)
    if bevel:
        mod = obj.modifiers.new("Soft edges", "BEVEL")
        mod.width, mod.segments = bevel, 3
    return obj


def mesh(name, points, faces, mat):
    data = bpy.data.meshes.new(name)
    data.from_pydata(points, [], faces)
    for face in data.polygons:
        face.use_smooth = True
    obj = bpy.data.objects.new(name, data)
    scene.collection.objects.link(obj)
    return finish(obj, mat)


def block(z, width, height, mat):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, z))
    bpy.context.object.dimensions = (width, width, height)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    finish(bpy.context.object, mat, .017)


def lathe(name, profile, mat):
    # Cross-sections are (height, radius, flute depth). The shaft swells slightly at its foot.
    n = 240
    points, faces = [], []
    for i, (z, radius, *depth) in enumerate(profile):
        for j in range(n):
            a = 2*pi*j/n
            r = radius - (depth[0] if depth else 0) * abs(sin(10*a))**.9
            points.append((r*cos(a), r*sin(a), z))
            if i:
                k = i*n+j
                l = i*n+(j+1)%n
                faces.append((k-n, l-n, l, k))
    obj = mesh(name, points, faces + [tuple(reversed(range(n))),
                                      tuple(range(len(points)-n, len(points)))], mat)
    for cap in obj.data.polygons[-2:]:
        cap.use_smooth = False


def band(z, r, h, mat):
    lathe("Fillet", [(z-h/2, r-.025), (z-h*.36, r), (z+h*.36, r), (z+h/2, r-.025)], mat)


def column():
    stone = material("Pentelic marble", (.97, .92, .84), grain=18)
    gold = material("Burnished brass", (1, .5, .075), .69, .3)
    blue = material("Lapis", (.018, .054, .24), .18, grain=8)
    block(.105, 1.47, .21, stone)
    block(.22, 1.41, .055, gold)
    lathe("Foot", [(.24,.65),(.27,.72),(.32,.73),(.38,.7),(.42,.59),
                   (.46,.55),(.49,.6),(.53,.65),(.58,.61)], stone)
    band(.47, .62, .054, blue)
    band(.58, .635, .055, gold)
    lathe("Twenty flutes", [(.6,.594),(.67,.59,.046),(.78,.59,.064),
                             (1.8,.578,.065),(3.3,.546,.062),(5.52,.475,.053),
                             (5.57,.475,.047),(5.64,.48)], stone)
    band(5.65, .5, .072, gold)
    band(5.72, .51, .088, blue)
    band(5.79, .53, .05, gold)
    lathe("Echinus", [(5.8,.51),(5.88,.55),(5.97,.68),(6.06,.74),(6.14,.75)], stone)
    band(6.13, .756, .058, gold)
    block(6.18, 1.51, .074, stone)
    block(6.295, 1.54, .16, blue)
    # Repeated key motif on the four faces of the capital.
    for side in range(4):
        a = side*pi/2
        for i in range(6):
            path = [(-.128,-.055),(.067,-.055),(.067,.02),(-.04,.02),(-.04,-.018),
                    (-.087,-.018),(-.087,.057),(.116,.057),(.116,-.055),(.128,-.055)]
            line = []
            for x, z in path:
                u = (i-2.5)*.256+x
                line.append((u*cos(a)+.773*sin(a),u*sin(a)-.773*cos(a),6.295+z))
            stem(line, .011, gold)
    block(6.4, 1.61, .064, gold)
    block(6.5, 1.65, .14, stone)
    bpy.ops.object.empty_add(type="PLAIN_AXES")
    pivot = bpy.context.object
    for obj in list(scene.objects):
        if obj.type in {"MESH", "CURVE"}:
            obj.location.z -= 3.285
            obj.parent = pivot
    pivot.rotation_mode = 'ZXY'
    pivot.rotation_euler.z = radians(-13)
    return pivot


def stem(points, radius, mat):
    curve = bpy.data.curves.new("Stem", "CURVE")
    curve.dimensions, curve.bevel_depth, curve.bevel_resolution = "3D", radius, 2
    spline = curve.splines.new("POLY")
    spline.points.add(len(points)-1)
    for p, co in zip(spline.points, points):
        p.co = (*co, 1)
    obj = bpy.data.objects.new("Stem", curve)
    scene.collection.objects.link(obj)
    finish(obj, mat)


def render(name, width, height, span):
    scene.render.resolution_x, scene.render.resolution_y = width, height
    camera.data.ortho_scale = span
    scene.render.filepath = str(work / f"{name}.png")
    bpy.ops.render.render(write_still=True)


def encode(name, quality):
    subprocess.run(["cwebp", "-quiet", "-m", "6", "-q", str(quality),
                    str(work / f"{name}.png"), "-o", str(OUT / f"{name}.webp")], check=True)


def encode_strip(name, count, quality):
    subprocess.run(["ffmpeg", "-loglevel", "error", "-i", str(work/"%d.png"), "-vf",
                    f"tile={count}x1", "-frames:v", "1", str(work/f"{name}.png")], check=True)
    encode(name, quality)


def render_column():
    pivot = column()
    if "roll" in args:
        # Match the first and last poses to the high-resolution still.
        for frame in range(36):
            phase = frame/35
            pivot.rotation_euler.x = radians(8 + 360*(phase - sin(2*pi*phase)*.115))
            render(str(frame), 126, 350, 7)
        encode_strip("doric-roll", 36, 72)
    else:
        pivot.rotation_euler.x = radians(8)
        render("doric-marble", 324, 900, 7)
        encode("doric-marble", 87)


def olive():
    rng = random.Random(54)
    wood = material("Twig", (.32, .15, .027))
    vein = material("Midrib", (.46, .56, .07))
    fruit = material("Olives", (.045, .01, .087), rough=.22)
    leaves = [material("Olive leaf", rgb, grain=8) for rgb in [
        (.035,.23,.041), (.12,.39,.034), (.045,.31,.083), (.29,.48,.034)
    ]]

    def base(t):
        return Vector((-2.78+4.55*t, .12*sin(8*t), -1.04+.36*t+1.38*t*t))

    def blade(t, angle, length, shade):
        p = base(t)
        direction = Vector((cos(angle), rng.uniform(-.23, .2), sin(angle)))
        side = Vector((-sin(angle), 0, cos(angle)))
        front = Vector((0, -1, 0))
        width = length*rng.uniform(.134,.19)
        twist = rng.uniform(-.75,.75)
        curl = rng.uniform(-.23,.15)
        points, faces, rib = [], [], []
        for i in range(21):
            u = i/20
            w = width*sin(pi*u)**.8
            mid = p + direction*(u*length) + front*(.23*sin(pi*u) + curl*u*u)
            mid += side*(.09*sin(pi*u))
            rib.append(mid + front*.009)
            for j in range(9):
                v = j/4-1
                fold = twist*v*(.26+u) - .44*abs(v) + .21*v*v
                points.append(mid + side*(w*v) + front*(fold*w))
                if i and j:
                    k = i*9 + j
                    faces.append((k-10, k-1, k, k-9))
        mesh("Folded blade", points, faces, leaves[shade])
        stem(rib[:17], .011, vein)

    stem([base(i/64) for i in range(65)], .033, wood)
    for i in range(7):
        t = .06+.14*i
        a = .12+.47*t
        length = 1.39-.42*t
        blade(t, a+1.39-.69*t, length, [1,0,2,1,3,0,2][i])
        blade(t+.04, a-.7+.07*t, length*1.07, [0,2,3,0,1,2,1][i])
    blade(1,.49,1.24,3)
    for t, dz in [(.18,-.19),(.27,.16),(.5,.25),(.57,-.06),(.82,.15)]:
        pos = base(t) + Vector((.05,-.34,dz))
        stem([base(t-.04), pos], .022, wood)
        bpy.ops.mesh.primitive_uv_sphere_add(segments=28, ring_count=16, radius=.15, location=pos)
        berry = bpy.context.object
        berry.scale.z = 1.42
        berry.rotation_euler.y = -.42
        finish(berry, fruit)
        bpy.ops.object.shade_smooth()
    render("olive-sprig", 640, 384, 6.05)
    encode("olive-sprig", 87)


def sweep(name, points, mat, reverse=False):
    """Join successive 32-point cross sections around the spine of a curved model."""
    faces = []
    for k in range(32, len(points)):
        l = k + 1 if k % 32 != 31 else k - 31
        quad = (k - 32, l - 32, l, k)
        faces.append(quad[::-1] if reverse else quad)
    mesh(name, points, faces, mat)


TAIL_FRAMES = 24


def devil_tail(gold, edge=None, frame=None):
    ruby = material("Oxblood enamel", (.72, .021, .016), .34, .29, grain=58)
    # Keep the barb and neck registered to the same point in all three poses.
    neck = ((-.62,-.13,.91), (-1.95,-.20,-.50), (.49,-.59,-.72), (1.19,-.46,-1.41))
    turn = (neck[-1], (2.46,-.20,-2.66), (-.19,.17,-3.32), (-1.42,.26,-2.13))
    end = (turn[-1], (-2.67,.5,-.51), (-.20,.57,.26), (.59,.38,-1.73))
    phase = frame / (TAIL_FRAMES - 1) if frame is not None else float(edge is not None)
    if edge == "left":
        def bend(start, target):
            return [Vector(a).lerp(Vector(b), phase) for a, b in zip(start, target)]

        elbow = (-1.61,.01,-3.43)
        turn = bend(turn, (neck[-1], (2.68,-.21,-2.88), (-1.61,-.15,-2.08), elbow))
        end = bend(end, (elbow, (-1.61,.38,-4.53), (-.25,.44,-4.82), (1.79,.42,-3.95)))
        # Separate the two strands in depth as the loop turns edge-on.
        twist = sin(pi * phase)
        turn[2].y -= .9 * twist
        end[1].y += .9 * twist
        end[2].y += 1.3 * twist
        end[3].x -= .31 * twist
    elif edge == "top":
        turn = (neck[-1], (2.46,-.28,-2.66), (-.19,-.18,-3.32), (-1.42,-.06,-2.13))
        end = (turn[-1], (-2.70,.10,-.90), (-.93,.65,.16), (.09,.67,-2.07))
    path, points = [], []
    for section in (neck, turn, end):
        path.extend(interpolate_bezier(*section, 49)[:-1])
    path.append(Vector(end[-1]))
    last = len(path) - 1
    for i, center in enumerate(path):
        t = i / last
        radius = (.153 + .093*sin(pi*t)) * (1 - t**(5 + 21*phase**6))
        tangent = (path[min(i+1, last)] - path[max(0, i-1)]).normalized()
        side = tangent.cross(Vector((0, 1, 0))).normalized()
        depth = tangent.cross(side)
        for j in range(32):
            angle = 2*pi*j/32
            points.append(center + radius*(side*cos(angle) + depth*sin(angle)))
    sweep("Curl", points, ruby)

    # Two convex faces converge at the ridge of the barbed tip.
    root = path[0]
    axis = Vector((.63, 0, .78)).normalized()
    across = Vector((axis.z, 0, -axis.x))
    tip = (.185, 0, 2.44)
    spine = interpolate_bezier((0,0,0), (-.08,0,.76), (-.52,0,1.54), tip, 49)
    for sign in (-1, 1):
        outline = interpolate_bezier((sign*.98,0,-.44), (sign*.60-.07,0,.49),
                                     (sign*.32-.55,0,1.51), tip, 49)
        points, faces, rim = [], [], []
        for i, (a, b) in enumerate(zip(spine, outline)):
            t = i / 48
            for j in range(17):
                v = j / 16
                p = a.lerp(b, v)
                z = p.z + .235*sin(pi*v)*(1-t)**3
                y = -.275*(1-v**1.13)*(1-t*t)
                points.append(root + axis*z + across*p.x + Vector((0, y, 0)))
                if i and j:
                    k = len(points) - 1
                    quad = (k-18, k-17, k, k-1)
                    faces.append(quad if sign > 0 else quad[::-1])
            rim.append(points[-1])
        fin = mesh("Barb", points, faces, ruby)
        fin.modifiers.new("Edge", "SOLIDIFY").thickness = .05
        stem(rim, .019, gold)

    for dist, radius, tube in [(-.23,.172,.029), (-.137,.205,.052), (-.041,.22,.029)]:
        bpy.ops.mesh.primitive_torus_add(major_radius=radius, minor_radius=tube,
                                       major_segments=64, minor_segments=16, location=root + dist*axis)
        ring = finish(bpy.context.object, gold)
        ring.rotation_euler = axis.to_track_quat("Z", "Y").to_euler()
        bpy.ops.object.shade_smooth()
    width, height = 544, 1044 if edge == "left" else 800
    span = 6.32 * height / 800
    if edge:
        # A holdout cuts only the strand behind the sheet. Align the same edge
        # in the reader at 62.5% of the width or 72% of the height on phones.
        if edge == "left":
            # By the time the paper fades in, the free end is behind it.
            cut = .625 + 2 * max(0, .75 - phase)
            location = (6 + (cut - .5) * span * width / height, .12, 0)
        else:
            location = (0, .24, (.5 - .72) * span - 6)
        bpy.ops.mesh.primitive_plane_add(size=12, location=location, rotation=(pi/2, 0, 0))
        bpy.context.object.is_holdout = True
    camera.location.z = (6.32 - span) / 2
    if frame is not None:
        render(str(frame), 170, 326, span)
    else:
        name = f"devil-tail-{edge}" if edge else "devil-tail"
        render(name, width, height, span)
        encode(name, 91)
    camera.location.z = 0


def wings():
    light((2, -4, -.1), (1, .88, .7), 125, 3)
    ivory = material("Carved ivory marble", (.97, .92, .84), grain=18)
    shaft = material("Polished marble", (.98, .88, .68), rough=.32)

    def feather(side, x, z, radius, y, lift):
        # Arch the blade in depth and fold it around the raised shaft.
        path = interpolate_bezier((.15,y,-.84), (.42,y-.02,lift),
                                  (x*.79,y+.10,z-.31-.61*max(z,0)), (x,y+.12,z), 41)
        points, spine = [], []
        for i, p in enumerate(path):
            u = i / 40
            direction = path[min(40, i+1)] - path[max(0, i-1)]
            normal = Vector((-direction.z, 0, direction.x)).normalized()
            width = radius*sin(pi*u)**.67*(1.11-.12*u)
            for j in range(32):
                a = 2*pi*j/32
                v = sin(a)
                depth = -.47*cos(a) + .31*abs(v) + .10*v
                pt = p + width*(normal*v + Vector((0, depth, 0)))
                pt.x *= side
                pt.y -= .085*abs(pt.x)
                points.append(pt)
                if j == 0:
                    spine.append(pt)
        sweep("Flight feather", points, ivory, reverse=side == 1)
        stem(spine[10:35], .012, shaft)

    # Fan the primaries out behind two shorter, overlapping rows of coverts.
    for side in (-1, 1):
        for i, (x, z) in enumerate([(3.12,1.53), (2.93,.77), (2.64,.10), (2.28,-.38),
                                    (1.84,-.82), (1.34,-1.16), (.83,-1.36)]):
            feather(side, x, z, .317-.017*i, .055*i, .63-.302*i)
        for i, (x, z) in enumerate([(2.22,.97), (2.08,.34), (1.85,-.16),
                                    (1.55,-.52), (1.16,-.86), (.71,-1.15)]):
            feather(side, x, z, .239-.014*i, -.251+.061*i, .56-.29*i)
        for i, (x, z) in enumerate([(1.42,.58), (1.32,.03), (1.11,-.36), (.86,-.70), (.62,-1.07)]):
            feather(side, x, z, .194-.014*i, -.456+.061*i, .44-.327*i)
    render("angel-wings", 800, 432, 6.56)
    encode("angel-wings", 92)


def halo(gold):
    bpy.ops.mesh.primitive_torus_add(major_radius=1.36, minor_radius=.099,
                                    major_segments=168, minor_segments=32, rotation=(radians(16),0,0))
    finish(bpy.context.object, gold)
    bpy.ops.object.shade_smooth()
    render("angel-halo", 480, 176, 3.1)
    encode("angel-halo", 93)


def clear_models():
    for obj in list(scene.objects):
        if obj.type not in {"LIGHT", "CAMERA"}:
            bpy.data.objects.remove(obj, do_unlink=True)


if "fear" in args:
    gold = material("Burnished brass", (1, .5, .075), .8, .235)
    for edge in (None, "left", "top"):
        devil_tail(gold, edge)
        clear_models()
    scene.cycles.samples = 12
    for frame in range(TAIL_FRAMES):
        devil_tail(gold, "left", frame)
        clear_models()
    encode_strip("devil-tail-curl", TAIL_FRAMES, 78)
    scene.cycles.samples = 40
    wings()
    clear_models()
    halo(gold)
else:
    if "leaves" not in args:
        render_column()
    if "roll" not in args:
        clear_models()
        olive()

scratch.cleanup()
