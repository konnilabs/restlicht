"""Recessed trench drain. The concrete cut is 940 by 540 mm, centred at y=0."""

from math import cos, sin, tau


ANCHORS = {
    'floor': (0, 0, 0),
    'left': (-.382, -.008, .004),
    'right': (.382, -.008, .004),
}
COLLISION = []


def _grate(api, iron):
    """Single perforated casting with tapered slots and two larger lifting pockets."""
    points, faces, indices = [], [], {}

    def vertex(x, y, z):
        key = (round(x, 7), y, round(z, 7))
        if key not in indices:
            indices[key] = len(points)
            points.append(key)
        return indices[key]

    # Each opening is surrounded by a rectangle. The adjoining cells share
    # their top and bottom vertices, with no faces between neighbouring cells.
    corners = ((1, 1), (-1, 1), (-1, -1), (1, -1))
    edges = {}

    def cell(x, z, w, d, slot_w, slot_d, radius, pocket=False):
        loops = []
        for y, bevel in ((-.001, .003), (-.005, 0), (-.031, .002)):
            hole, border = [], []
            for i, (sx, sz) in enumerate(corners):
                cx, cz = sx*(slot_w-radius), sz*(slot_d-radius)
                for j in range(4):
                    a = (i+j/3)*tau/4
                    hole.append(vertex(x+cx+(radius+bevel)*cos(a), y, z+cz+(radius+bevel)*sin(a)))
                if bevel:
                    border.extend([vertex(x+sx*w, y, z+sz*d)]*4)
                # The longer pocket adjoins both slot rows at z=0.
                if pocket and i % 2:
                    hole.append(vertex(x+sx*(slot_w+bevel), y, 0))
                    if bevel:
                        border.append(vertex(x+sx*w, y, 0))
            loops.append(hole)
            for j, p in enumerate(border):
                q = border[j-1]
                face = (hole[j-1], hole[j], p)
                if p != q:
                    face += (q,)
                    # Only the outer edges of the entire deck need a return.
                    if y == -.001:
                        edge = tuple(sorted((p, q)))
                        if edge in edges:
                            del edges[edge]
                        else:
                            edges[edge] = (p, q)
                faces.append(face)
        verts = sum(loops, [])
        faces.extend(tuple(verts[i] for i in quad) for quad in api.bridge(len(hole), len(loops)))

    for i in range(-6, 7):
        for s in (-1, 1):
            cell(i*.052, s*.1105, .026, .1105, .012, .089, .009)
    for s in (-1, 1):
        cell(s*.382, 0, .044, .221, .032, .041, .018, True)
    for p, q in edges.values():
        a, b = points[p], points[q]
        faces.append((p, q, indices[b[0], -.031, b[2]], indices[a[0], -.031, a[2]]))
    api.part('Schlitzrost', iron, points, faces)


def drain(api):
    cast = api.paint('DrainCast', '90999a', .35, .63)
    iron = api.paint('DrainIron', '728184', .36, .51)
    steel = api.paint('DrainSteel', 'c1cacc', .47, .39)
    well = api.paint('DrainWell', '19222a', .08, .74)

    # Sweep each section around all four corners, keeping the rebate continuous.
    # Each station is (half width, half depth, corner radius, height).
    def surround(name, material, profile):
        points = []
        for w, d, r, y in profile:
            for i, (sx, sz) in enumerate(((1,1), (-1,1), (-1,-1), (1,-1))):
                for j in range(4):
                    a = (i+j/3)*tau/4
                    points.append((sx*(w-r)+r*cos(a), y, sz*(d-r)+r*sin(a)))
        api.part(name, material, points, api.bridge(16, len(profile), True))

    surround('Ablaufwanne', well, [(.458,.258,.019,-.015), (.456,.256,.023,-.113),
             (.421,.221,.024,-.113), (.421,.221,.016,-.016)])
    api.box('Sumpfboden', well, (0,-.112,0), (.892,.012,.492), .004)
    surround('Gusszarge', cast, [
        (.480,.280,.012,-.012), (.480,.280,.012,-.002), (.476,.276,.012,.002),
        (.471,.271,.012,.002), (.467,.267,.011,-.004), (.441,.241,.011,-.004),
        (.434,.234,.011,.001), (.432,.232,.010,-.002), (.432,.232,.01,-.030),
        (.409,.203,.01,-.030), (.409,.203,.01,-.056), (.464,.264,.017,-.056),
        (.464,.264,.017,-.012)])
    _grate(api, iron)

    for s in (-1, 1):
        for t in (-1, 1):
            x, z = s*.454, t*.254
            api.rod('Schraubensitz', well, (x,-.006,z), (x,-.002,z), .013, 12)
            api.rod('Sechskant', steel, (x,-.003,z), (x,.001,z), .009, 6, .001)

    # Both eyes lie below the walking surface, on pins across the end pockets.
    for key in ('left', 'right'):
        x, y, z = ANCHORS[key]
        api.ring('Hebeöse', steel, (x,y,z), api.Y, .023, .006, 24, 8)
        api.rod('Bolzen', steel, (x-.034,y,-.021), (x+.034,y,-.021), .005, 10)
        api.rod('Lager', cast, (x-.012,y,-.021), (x+.012,y,-.021), .007, 12)
        for s in (-1, 1):
            for i in range(5):
                # Cast anti-slip ribs on the broad end lands.
                p = (x, -.0005, s*(.075 + i*.027))
                api.box('Trittrippe', cast, p, (.059,.004,.009), .0015)
