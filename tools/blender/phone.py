"""Desk telephone. Coordinates below are in millimetres, front towards +Z."""

from math import cos, sin, tau

from mathutils import Vector


def metres(x, y, z):
    return tuple(round(v / 1000, 8) for v in (x, y, z))


def deck(x, h, z):
    return metres(x, 44 - .18*z + h, z)


FEET = {'frontL': (-62, 76), 'frontR': (89, 76),
        'rearL': (-62, -94), 'rearR': (89, -94)}
ANCHORS = {
    'tabletop': (0, 0, 0),
    'display': deck(28, 5, -63),
    'keypad': deck(22, 6, 34),
    'receiver': deck(-51, 40, 0),
    **{key: metres(x, 0, z) for key, (x, z) in FEET.items()},
}
COLLISION = []  # Supported by the desktop.


def phone(api):
    case = api.paint('PhoneShell', '58626c', .025, .38)
    rubber = api.paint('PhoneSeal', '262f3a', .015, .57)
    print_ = api.paint('PhonePrint', 'eeefeb', .02, .38)
    for mat in (case, rubber, print_):
        mat.use_backface_culling = True

    # Octagonal shells: lower half, separation groove, inclined upper moulding.
    def outline(w, d, r):
        x, z = w / 2, d / 2
        return [(-x+r, -z), (x-r, -z), (x, -z+r), (x, z-r),
                (x-r, z), (-x+r, z), (-x, z-r), (-x, -z+r)]

    def closed(name, mat, points, sides):
        faces = api.bridge(sides, len(points)//sides)
        faces += [tuple(range(sides)), tuple(range(len(points)-sides, len(points)))]
        api.part(name, mat, points, faces)

    for x, z in FEET.values():
        api.box('Gummifuß', rubber, metres(x, 2, z), metres(20, 4, 15))
    for name, mat, profile in [
        ('Bodenwanne', rubber, [(4, 7), (10, 1), (16, 1), (17, 3), (19, 3)]),
        ('Oberschale', case, [(18, 2), (20, 0), (-3, 0), (-1, 1), (0, 3)]),
    ]:
        closed(name, mat, [(deck if h <= 0 else metres)(13.5+x, h, z-9.75)
                           for h, pad in profile
                           for x, z in outline(193-2*pad, 215.5-2*pad, 8-pad*.5)], 8)

    # Recessed cradle and two shoulders supporting the receiver.
    def rim(name, x, z, w, d, h):
        closed(name, rubber, [deck(x+a, y, z+b) for y, pad in [(-.3, 0), (h, 1.5)]
                              for a, b in outline(w-pad, d-pad, 4)], 8)

    rim('Hörermulde', -51, -9, 56, 192, 1)
    for z in (-77, 65):
        rim('Auflage', -51, z, 55, 55, 5)
    rim('LCD-Fassung', 28, -63, 88, 42, 4.8)
    rim('Ziffernblock', 22, 33, 73, 102, 1.4)
    rim('Kurzwahl', 80, 34, 36, 99, 1.4)

    # Rounded handset loft with a hollow grip between the two ear cups.
    # Each ring gives station, half width, bottom, crown above the deck.
    grip = [
        (-102, 12, 16, 34), (-100, 19, 10, 39), (-95, 24, 6, 44),
        (-88, 26, 5, 48), (-80, 26, 5, 51.6), (-63, 25, 5, 51),
        (-54, 22, 10, 49), (-46, 18, 20, 46), (-36, 16, 24, 43),
        (0, 16, 24, 40), (30, 17, 23, 40), (41, 19, 17, 40),
        (47, 21, 8, 41), (56, 24, 5, 42), (73, 24, 5, 40),
        (81, 22, 6, 37), (87, 18, 10, 32), (89, 12, 15, 28),
    ]
    def rounded(v):
        return (1 if v > 0 else -1) * abs(v)**.65
    handle = [deck(-51+w*rounded(cos(i*tau/12)), (lo+hi+(hi-lo)*rounded(sin(i*tau/12)))/2, z)
              for z, w, lo, hi in grip for i in range(12)]
    api.part('Handapparat', case, handle, api.bridge(12, len(grip)) +
             [tuple(range(12)), tuple(range(len(handle)-12, len(handle)))], smooth=True)
    api.lathe('Knickschutz', rubber, metres(-51, 49, 85), api.Z,
              [(0, .005), (.005, .005), (.006, .0035), (.012, .003)], 8)

    # Carry the phone wire from the handset down onto the table. Use the
    # helix axis as a stable reference along all turns of the coil.
    path = [(-51,49,96), (-51,48,104), (-54,45,111), (-59,40,115),
            (-66,34,116.07), (-76,25,114), (-86,16,109), (-91,8,105), (-94,4,99), (-94,5,95)]
    turns, steps = 11, 12
    for i in range(turns*steps+1):
        theta = i*tau/steps
        path.append((-101+7.5*cos(theta), 9+7.5*sin(theta), 93-12.8*i/steps))
    path.extend([(-92, 12, -54), (-89, 16, -58), (-82, 21, -61), (-80, 23, -61)])
    path = [Vector(metres(*v)) for v in path]
    wire = []
    axis = api.X
    for i, p in enumerate(path):
        tangent = (path[min(len(path)-1, i+1)] - path[max(i-1, 0)]).normalized()
        # Transport the cross-section with no abrupt twist at either end.
        axis = (axis - tangent*axis.dot(tangent)).normalized()
        other = tangent.cross(axis)
        wire.extend(p+.0015*(axis*cos(j*tau/5)+other*sin(j*tau/5)) for j in range(5))
    api.part('Spiralschnur', rubber, wire, api.bridge(5, len(path)), smooth=True)

    # UV islands correspond to the legends in src/phone.ts. The sidewalls
    # sample the edge of each key's swatch, leaving the glyph on the top.
    def cap(name, x, z, w, d, h, u, v, sw, sh, raised=True):
        points, uv = [], []
        for y, lip in ([(.8, 2)] if raised else []) + [(h, 0)]:
            for a, b in outline(w+lip, d+lip, min(2, d*.18)):
                points.append(deck(x+a, y, z+b))
                uv.append(((u+sw*a/w)/512, 1-(v+sh*b/d)/512))
        faces = [tuple(reversed(range(len(points)-8, len(points))))]
        if raised:
            faces += [tuple(reversed(face)) for face in api.bridge(8, 2)]
        api.part(name, print_, points, faces, uv=uv)

    cap('LCD', 28, -63, 80, 34, 5, 192, 416, 366, 156, False)
    cap('Freisprecher', 89, -63, 21, 35, .2, 448, 412, 100, 170, False)
    cap('Nebenstelle', 41, -96, 95, 10, .2, 320, 290, 350, 38, False)
    for i, digit in enumerate('123456789*0#'):
        col, row = i % 3, i // 3
        cap('Wahltaste ' + digit, 22+23*(col-1), 34+24*(row-1.5),
            18, 17, 6, 40+80*col, 32+64*row, 62, 54)
    for i in range(5):
        cap('Funktion', 80, -4+19*i, 28, 12, 5, 324, 25+50*i, 136, 36)
    for i in range(3):
        cap('Menü', 4+31*i, -29, 24, 8, 4, 460, 28+62*i, 78, 28)
