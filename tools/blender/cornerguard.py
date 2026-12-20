"""Bent six millimetre corner guard. The wall extends from the origin towards -Z."""

from math import cos, sin, tau

import bpy
from mathutils import Vector


ANCHORS = {
    'wall': (0, 0, 0),
    'face': (0, 0, .006),
    'left': (-.106, 0, -.055),
    'right': (.106, 0, -.055),
}
COLLISION = []  # The guard stays behind the existing skirting and pipe envelope.


def _sheet(api, paint):
    # At every height, wrap the two 6 mm outside bends around the square
    # concrete corners. Round off the top and bottom of the return flanges.
    levels = []
    for i in range(5):
        a = i*tau/16
        levels.append((.364+.016*sin(a), .098+.016*cos(a), .005 if i == 4 else .006))
    levels = [(-y,d,r) for y,d,r in reversed(levels)] + levels
    vertices = []
    for y, depth, radius in levels:
        bend = [(.1+radius*cos(i*tau/24), radius*sin(i*tau/24)) for i in range(7)]
        outer = [(.1+radius,-depth)] + bend
        inner = [(-.1,-depth),(-.1,0),(.1,0),(.1,-depth)]
        section = outer + [(-x,z) for x,z in reversed(outer)] + inner
        vertices.extend((x,y,z) for x,z in section)
    n = len(section)
    faces = api.bridge(n,len(levels)) + [tuple(range(n)), tuple(range(len(vertices)-n, len(vertices)))]
    return api.part('Kantblech', paint, vertices, faces)


def _holes(api, sheet, mounts, material):
    # One Boolean for the clearance bores and conical seats. Leave the two
    # large planar faces intact between the screws so the grain stays even.
    vertices, faces = [], []
    for p, axis in mounts:
        side = axis.cross(api.Y)
        first = len(vertices)
        for h, r in ((-.002,.005), (.001,.005), (.007,.012)):
            for i in range(16):
                a = tau*i/16
                vertices.append(p + axis*h + r*(side*cos(a) + api.Y*sin(a)))
        part = api.bridge(16,3) + [tuple(range(16)),tuple(range(32,48))]
        faces.extend(tuple(first+i for i in face) for face in part)
    cutter = api.part('Senkbohrungen', material, vertices, faces)
    mod = sheet.modifiers.new('Senkungen', 'BOOLEAN')
    mod.operation = 'DIFFERENCE'
    mod.object = cutter
    mod.solver = 'EXACT'
    bpy.context.view_layer.objects.active = sheet
    bpy.ops.object.modifier_apply(modifier=mod.name)
    bpy.data.objects.remove(cutter, do_unlink=True)

    # Unfold the 200 mm front and its side returns into one continuous map.
    mesh = sheet.data
    uv = mesh.uv_layers.new(name='Warnmarkierung')
    for loop in mesh.loops:
        x, y, z = mesh.vertices[loop.vertex_index].co
        s = x + (1 if x > 0 else -1)*max(y,0)
        uv.data[loop.index].uv = (.5+s/.44, .5+z/.76)
    for polygon in mesh.polygons:
        polygon.use_smooth = True
    mesh.set_sharp_from_angle(angle=.54)


def _fastener(api, p, axis, zinc, dark):
    # The surface of each head lies 0.3 mm below the coating. Transition
    # from a circular rim to the six flats of an actual recessed socket.
    side = axis.cross(api.Y)
    vertices = []
    for h,r,hexagon in ((.002,.0058,False),(.0052,.0101,False),(.0057,.0095,False),
                        (.0057,.0043,True),(.0052,.0038,True),(.002,.0038,True)):
        for i in range(12):
            a = tau*i/12
            size = r*cos(tau/12) if hexagon and i%2 else r
            vertices.append(p + axis*h + size*(side*cos(a) + api.Y*sin(a)))
    head = api.part('Senkschraube', zinc, vertices, api.bridge(12,6,True), smooth=True)
    head.data.set_sharp_from_angle(angle=.66)
    api.rod('Sockel', dark, p+axis*.0001, p+axis*.0024, .0057, 12)


def cornerguard(api):
    paint = api.paint('GuardPaint', 'eab034', .18, .49)
    zinc = api.paint('GuardScrew', 'c8c9c4', .51, .38)
    dark = api.paint('GuardSocket', '272729', .06, .71)
    sheet = _sheet(api, paint)
    mounts = []
    for y in (-.332, .332):
        for s in (-1, 1):
            mounts.append((Vector((s*.062,y,0)), api.Z))
            mounts.append((Vector((s*.1,y,-.071)), s*api.X))
    _holes(api, sheet, mounts, paint)
    for p, axis in mounts:
        _fastener(api, p, axis, zinc, dark)
