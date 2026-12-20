"""Surface-mounted exhaust grille. Game coordinates in metres, flange facing +Z."""

from math import cos, sin

ANCHORS = {
    'wall': (0, 0, 0),
    'left': (-.524, 0, .09),
    'right': (.524, 0, .09),
    'blade': (0, .0105, .073),
}
COLLISION = []


def grille(api):
    frame = api.paint('GrilleFrame', '929b99', .35, .57)
    zinc = api.paint('GrilleBlade', 'adb8bc', .58, .42)
    back = api.paint('GrilleBack', '161d20', .12, .86)

    # Each ring is a succession of rectangular loops (half-width, half-height,
    # depth). The angled corners meet at a mitre, including the inner rebate.
    def surround(name, material, loops):
        points = [(sx*w, sy*h, depth) for w, h, depth in loops
                  for sx, sy in [(-1, -1), (1, -1), (1, 1), (-1, 1)]]
        api.part(name, material, points, api.bridge(4, len(loops), True))

    api.box('Rückblech', back, (0, 0, .007), (1.078, .478, .014), .002)
    surround('Moosgummidichtung', back, [
        (.548, .248, 0), (.548, .248, .008), (.535, .235, .008), (.535, .235, 0),
    ])
    surround('Pulverbeschichtete Zarge', frame, [
        (.544, .244, .007), (.544, .244, .064), (.55, .25, .069),
        (.55, .25, .078), (.546, .246, .082), (.506, .206, .082),
        (.502, .202, .079), (.502, .202, .073), (.497, .197, .069),
        (.497, .197, .014), (.535, .235, .007),
    ])
    surround('Abgesetzter Bördelrand', zinc, [
        (.51, .21, .081), (.509, .209, .083), (.506, .206, .083), (.505, .205, .081),
    ])

    # Sheet-metal vanes with a rear upstand and a doubled, downturned nose.
    # A thin support behind the folds breaks up the deep shadow in each slot.
    api.box('Mittelsteg', frame, (0, 0, .021), (.015, .396, .014), .002)
    profile = [(.017, .028), (.009, .028), (-.004, .069), (-.007, .073),
               (-.015, .073), (-.015, .070), (-.008, .070), (-.006, .068),
               (.007, .026), (.017, .026)]
    for i in range(10):
        y = .1755 - i * .039
        api.shell(f'Abkantlamelle {i+1:02}', zinc, 0, .996, [(y+dy, z) for dy, z in profile], 0)

    # Rubber seats, turned stainless heads and individual screwdriver slots.
    for side in (-1, 1):
        for row in (-1, 0, 1):
            x, y = side*.524, row*.224
            api.rod('Dichtscheibe', back, (x, y, .081), (x, y, .084), .013, 12)
            head = api.lathe('Linsenschraube', zinc, (x, y, 0), api.Z,
                             [(.084, .01), (.087, .01), (.0892, .0075)], 12)
            head.data.set_sharp_from_angle(angle=.75)
            angle = side*.49 + row*1.1
            dx, dy = .0065*cos(angle), .0065*sin(angle)
            api.beam('Schlitz', back, (x-dx, y-dy, .0895), (x+dx, y+dy, .0895), .001, .0025)
