"""Split bulkhead plate for two 250 mm pipes on 370 mm centres."""

from math import cos, sin, pi


CENTRES = (-.185, .185)
ANCHORS = {
    'wall': (0, 0, 0),
    'left': (CENTRES[0], 0, 0),
    'right': (CENTRES[1], 0, 0),
}
COLLISION = []


def _plate(api, surface, sign):
    # Two halves can be fitted after the pipes. Each half has two open
    # semicircular recesses and a 3 mm chamfer along the exposed edges.
    points = []
    for z, inset in ((0, 0), (.014, 0), (.017, .003)):
        a, b = .395 - inset, .19 - inset
        profile = [(-a, .001 + inset)]
        for x in CENTRES:
            for i in range(7):
                angle = pi * (1 - i/6)
                profile.append((x + .137*cos(angle), .001 + inset + .137*sin(angle)))
        profile.extend([(a, .001 + inset), (a, b-.021), (a-.021, b),
                        (-a+.021, b), (-a, b-.021)])
        points.extend((x, sign*y, z) for x, y in profile)
    n = len(profile)
    api.part('Geteilte Ankerplatte', surface, points, api.bridge(n, 3) +
             [tuple(range(n)), tuple(range(2*n, 3*n))])


def _seal(api, x, rubber):
    # The classic risers use twelve flats and the horizontal pipes fourteen.
    # A compliant lip follows the tighter of the two sections, leaving a clear
    # 240 mm bore even in the middle of a flat.
    points = []
    for r, z in ((None, .003), (.141, .003), (.141, .053), (None, .064)):
        for i in range(24):
            radius = r or (.12065 if i % 2 else .1218)
            angle = pi*i/12
            points.append((x + radius*cos(angle), radius*sin(angle), z))
    obj = api.part('EPDM-Dichtlippe', rubber, points, api.bridge(24, 4, True), smooth=True)
    obj.data.set_sharp_from_angle(angle=.6)


def _flange(api, x, steel, iron, sign):
    # A split in the steel pressure ring leaves the black gasket visible.
    points = []
    for i in range(9):
        angle = .015 + (pi - .03) * i/8
        for radius, z in ((.138, .016), (.180, .016), (.176, .043), (.139, .043)):
            points.append((x + radius*cos(angle), sign*radius*sin(angle), z))
    obj = api.part('Flanschhälfte', steel, points,
                   api.bridge(4, 9) + [(0, 1, 2, 3), (32, 33, 34, 35)], smooth=True)
    obj.data.set_sharp_from_angle(angle=.6)
    for i in range(3):
        angle = (i+.5)*pi/3
        px, py = x+.156*cos(angle), sign*.156*sin(angle)
        head = api.rod('Sechskantschraube', iron, (px,py,.042), (px,py,.057), .012, 6)
        head.data.set_sharp_from_angle(angle=.7)


def pipesleeve(api):
    iron = api.paint('SleeveIron', '586166', .23, .62)
    steel = api.paint('SleeveSteel', 'c3c6c1', .4, .39)
    rubber = api.paint('SleeveGrip', '242a30', .02, .78)
    for sign in (-1, 1):
        _plate(api, iron, sign)
        for side in (-1, 1):
            p = (side*.358, sign*.153)
            head = api.rod('Betonanker', steel, (*p,.016), (*p,.031), .015, 6)
            head.data.set_sharp_from_angle(angle=.7)
    for x in CENTRES:
        _seal(api, x, rubber)
        for sign in (-1, 1):
            _flange(api, x, steel, iron, sign)
