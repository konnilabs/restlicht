"""Airport public address array. The mounting pad is on Z=0, facing +Z."""

from math import cos, sin

ANCHORS = {
    'wall': (0, 0, 0),
    'grille': (-.147, 0, .171),
    'hatch': (.765, 0, .175),
    'vent': (.765, .066, .19125),
}
COLLISION = []


def speaker(api):
    enamel = api.paint('SpeakerFrame', 'd4d7d4', .30, .40)
    mesh = api.paint('SpeakerGrille', '404f59', .25, .53)
    for material in (enamel, mesh):
        material.use_backface_culling = True

    # The baffle is raked downwards towards the waiting area. A depth given
    # here is always measured at the horizontal centreline of the enclosure.
    def face(x, y, z):
        return x, y, z + .125*y

    def loop(x, y, w, h, cut, z, angled=True):
        return [face(x+dx, y+dy, z) if angled else (x+dx, y+dy, z)
                for dx, dy in ((-w+cut, -h), (w-cut, -h), (w, -h+cut), (w, h-cut),
                               (w-cut, h), (-w+cut, h), (-w, h-cut), (-w, -h+cut))]

    def press(name, mat, *sections):
        count = len(sections)
        ends = [tuple(range(8)), tuple(range(8*count-8, 8*count))]
        api.part(name, mat, [p for ring in sections for p in ring], api.bridge(8, count) + ends)

    press('Elastische Wandauflage', mesh,
          loop(0, 0, .914, .165, .023, 0, False),
          loop(0, 0, .914, .165, .023, .017, False))
    press('Pultgehäuse mit eingelassener Schallwand', enamel,
          loop(0, 0, .919, .169, .024, .015, False),
          loop(0, 0, .930, .180, .027, .026, False),
          loop(0, 0, .930, .180, .027, .169),
          loop(0, 0, .922, .172, .023, .1785),
          loop(0, 0, .910, .160, .019, .1785),
          loop(0, 0, .905, .155, .016, .173),
          loop(0, 0, .905, .155, .016, .151))

    press('Gelochtes Stahlblech mit Bördelkante', mesh,
          loop(-.147, 0, .759, .155, .016, .150),
          loop(-.147, 0, .759, .155, .016, .163),
          loop(-.147, 0, .751, .147, .013, .171))
    for x in (-.875, -.147, .581):
        for y in (-.125, .125):
            p = face(x, y, .169)
            api.rod('Zierschraube', enamel, p, face(x, y, .174), .008, 8)
            api.box('Schlitz', mesh, face(x, y, .1742), (.010, .002, .0006))

    # Closed service hatch with two real hinge barrels and a recessed black
    # air inlet. The five folded louvres span the aperture in the hatch.
    press('Klappendichtung und Luftkanal', mesh,
          loop(.760, 0, .146, .155, .015, .150),
          loop(.760, 0, .146, .155, .015, .163))
    press('Wartungsklappe', enamel,
          loop(.765, 0, .133, .148, .010, .162),
          loop(.765, 0, .133, .148, .010, .171),
          loop(.765, 0, .129, .144, .008, .175),
          loop(.765, .066, .098, .051, .007, .175),
          loop(.765, .066, .095, .048, .004, .171),
          loop(.765, .066, .095, .048, .004, .161))
    for i in range(-2, 3):
        y = .066 + i*.018
        fold = [(.007, .163), (.002, .183), (-.003, .183),
                (-.003, .181), (0, .181), (.005, .163)]
        api.shell('Abkantlamelle', enamel, .765, .191,
                  [(y+dy, face(0, y+dy, z)[2]) for dy, z in fold], 0)
    for side in (-1, 1):
        y = side*.086
        api.rod('Klappenscharnier', enamel, face(.623, y-.028, .169),
                face(.623, y+.028, .169), .012, 8)

    # A recessed quarter-turn catch and a raised horn pictogram.
    p = face(.854, -.066, .172)
    api.rod('Vierteldrehverschluss', mesh, p, face(.854, -.066, .179), .017, 12)
    api.box('Schließzunge', enamel, face(.854, -.066, .179), (.019, .003, .002))
    outline = [(-.022, -.012), (-.010, -.012), (.008, -.029),
               (.008, .029), (-.010, .012), (-.022, .012)]
    for k in range(3):
        if k:
            outline = [(r*cos(j*.36), r*sin(j*.36)) for r, steps in
                       ((.022*k, range(-2, 3)), (.022*k+.005, range(2, -3, -1))) for j in steps]
        n = len(outline)
        points = [face(.705+x, -.066+y, z) for z in (.174, .177) for x, y in outline]
        ends = [tuple(range(n)), tuple(range(n, 2*n))]
        api.part('Schallzeichen', mesh, points, api.bridge(n, 2) + ends)
