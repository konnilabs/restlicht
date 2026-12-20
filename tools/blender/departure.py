"""Slim, wall-mounted airport departure display. Local +Z faces the viewer."""

from math import cos, pi, sin

ANCHORS = {
    'wall': (0, 0, 0),
    'display': (0, 0, .112),
    'mountL': (-.8, 0, 0),
    'mountR': (.8, 0, 0),
}
# The deepest scaled casing stops 14.16 cm in front of the wall.
# The player's 30 cm collision radius keeps the camera clear.
COLLISION = []


def departure(api):
    paint, box, rod, part, bridge = api.paint, api.box, api.rod, api.part, api.bridge
    case = paint('DepartureCase', '536372', .36, .44)
    trim = paint('DepartureTrim', 'bcc9d0', .56, .32)
    seal = paint('DepartureSeal', '121b24', .08, .61)
    display = paint('DepartureDisplay', '193544', 0, .56)
    for mat in (case, trim, seal, display):
        mat.use_backface_culling = True

    def surround(name, material, profile, hollow=False):
        # Sections are half-width, half-height, corner radius and depth.
        # Sweeping one perimeter gives each part mitre-free rounded corners.
        points = []
        for w, h, r, depth in profile:
            for j, (sx, sy) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))):
                for i in range(5):
                    a = (j + i / 4) * pi / 2
                    points.append((sx*(w-r) + r*cos(a), sy*(h-r) + r*sin(a), depth))
        n = len(points) // len(profile)
        faces = bridge(n, len(profile), hollow)
        if not hollow:
            faces.extend((tuple(reversed(range(n))), tuple(range(len(points)-n, len(points)))))
        part(name, material, points, faces)

    # Stand-offs keep the back plate clear of the vertical joints in the wall.
    for side in (-1, 1):
        x = side * .8
        box('Wandkonsole', seal, (x, 0, .006), (.09, 1.16, .012), .003)
        box('Einhängeschiene', trim, (x, 0, .015), (.061, 1.08, .016), .003)
    surround('Rückwand', case, [
        (1.477, .837, .024, .019), (1.483, .843, .026, .021),
        (1.521, .881, .031, .042), (1.524, .884, .033, .047),
        (1.524, .884, .033, .072), (1.52, .88, .03, .077)])
    surround('Gehäusedichtung', seal, [
        (1.52, .88, .031, .075), (1.531, .891, .033, .078),
        (1.531, .891, .033, .083), (1.51, .87, .026, .109)])

    # Bezel with a bright machined outer chamfer and a recessed black gasket.
    surround('Frontrahmen', case, [
        (1.533, .893, .033, .081), (1.539, .899, .039, .088),
        (1.539, .899, .039, .112), (1.533, .893, .033, .117),
        (1.493, .853, .012, .117), (1.489, .849, .008, .114),
        (1.489, .849, .008, .082)], True)
    surround('Aluminiumfase', trim, [
        (1.54, .9, .04, .11), (1.54, .9, .04, .113),
        (1.534, .894, .034, .118), (1.531, .891, .031, .118),
        (1.531, .891, .031, .115)], True)
    surround('Scheibenfalz', seal, [
        (1.49, .85, .008, .107), (1.49, .85, .008, .115),
        (1.486, .846, .006, .115), (1.481, .841, .003, .111),
        (1.481, .841, .003, .107)], True)
    part('Flugplan', display,
         [(-1.48,-.84,.112), (1.48,-.84,.112), (1.48,.84,.112), (-1.48,.84,.112)],
         [(0,1,2,3)], uv=[(0,0),(1,0),(1,1),(0,1)])

    for side in (-1, 1):
        # Side intakes have real ribs above a dark recessed backing.
        for center in (-.49, .49):
            box('Lüftungskanal', seal, (side*1.524, center, .06), (.004, .356, .023), .002)
            for i in range(-8, 9):
                box('Luftleitblech', case, (side*1.528, center+i*.021, .06), (.008, .008, .024))
        box('Seitenfuge', seal, (side*1.524, 0, .06), (.004, .51, .025))
        box('Revisionseinsatz', case, (side*1.528, 0, .06), (.006, .498, .021), .002)
        for y in (-.211, .211):
            rod('Arretierung', trim, (side*1.531, y, .06), (side*1.533, y, .06), .0055, 10)
        # Captive hex sockets, with the rim just proud of the fascia.
        for y in (-.872, .872):
            for x in (side*1.511, side*.69):
                rod('Senkschraube', trim, (x,y,.116), (x,y,.119), .008, 12, .001)
                rod('Innensechskant', seal, (x,y,.118), (x,y,.12), .0045, 6)
        for y in (-.872, .872):
            box('Wartungsfuge', seal, (side*1.367, y, .117), (.004, .038, .002))

    # Small IR window and the same five-bar mark as on the office copier.
    box('Empfänger', seal, (1.28,-.872,.117), (.116,.021,.005), .002)
    rod('Sensorfassung', trim, (1.249,-.872,.119), (1.249,-.872,.12), .006, 12)
    box('Typenschild', seal, (0,-.872,.117), (.123,.032,.005), .002)
    for i in range(5):
        box('Lamellensignet', trim, (-.028+i*.014,-.872,.119), (.007,.024-i*.003,.002))
