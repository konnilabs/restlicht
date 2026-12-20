"""Folded aluminium gate identifier with a replaceable enamel face. +Z faces the hall."""

from math import cos, pi, sin

ANCHORS = {
    'wall': (0, 0, 0),
    'mountL': (-.58, 0, 0),
    'mountR': (.58, 0, 0),
    'print': (0, 0, .065),
}
# The entire assembly is inside the 30 cm clearance at the terminal wall.
COLLISION = []


def gateplate(api):
    alloy = api.paint('PlateAlloy', 'a4b0ba', .54, .39)
    enamel = api.paint('PlateEnamel', '223446', .08, .68)
    seal = api.paint('PlateSeal', '121922', .08, .74)
    for mat in (alloy, enamel, seal):
        mat.use_backface_culling = True

    def fold(name, mat, profile, hollow=False):
        # Sweep the folded edge around all four corners without overlapping mitres.
        points = []
        for half, radius, depth in profile:
            for j, (sx, sy) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))):
                for i in range(5):
                    a = (j + i / 4) * pi / 2
                    points.append((sx*(half-radius) + radius*cos(a),
                                   sy*(half-radius) + radius*sin(a), depth))
        n = len(points) // len(profile)
        faces = api.bridge(n, len(profile), hollow)
        if not hollow:
            faces.extend((tuple(reversed(range(n))), tuple(range(len(points)-n, len(points)))))
        api.part(name, mat, points, faces)

    for side in (-1, 1):
        x = side * .58
        api.box('Wandauflage', seal, (x, 0, .004), (.088, 1.34, .008), .002)
        api.box('Tragschiene', alloy, (x, 0, .013), (.065, 1.306, .014), .003)
    fold('Montagewanne', enamel, [
        (.865, .029, .018), (.884, .036, .026), (.89, .04, .033),
        (.89, .04, .044), (.886, .036, .048)])
    fold('Schattenfuge', seal, [
        (.888, .036, .044), (.893, .039, .047), (.893, .039, .053),
        (.887, .034, .057)])
    fold('Kantenschutz', alloy, [
        (.895, .041, .051), (.9, .046, .056), (.9, .046, .065),
        (.895, .041, .07), (.886, .032, .07), (.883, .029, .067),
        (.883, .029, .051)], True)
    fold('Keder', seal, [
        (.884, .03, .057), (.884, .03, .068), (.875, .021, .068),
        (.875, .021, .057)], True)
    fold('Schildfläche', enamel, [
        (.877, .023, .054), (.877, .023, .061), (.873, .019, .065)])

    # Captive flush fasteners. The print ends at ±.83 m, clear of the sockets.
    for x in (-.851, .851):
        for y in (-.851, .851):
            api.rod('Schraubenfassung', seal, (x, y, .064), (x, y, .067), .017, 16)
            api.rod('Senkkopf', alloy, (x, y, .066), (x, y, .069), .013, 16, .001)
            api.rod('Innensechskant', seal, (x, y, .068), (x, y, .07), .0055, 6)
