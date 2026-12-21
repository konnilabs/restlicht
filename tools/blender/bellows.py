"""Restrained expansion joint fitted around an uninterrupted 250 mm pipe."""

from math import cos, pi, sin, tau

from mathutils import Vector


ANCHORS = {
    'axis': (0, 0, 0),
    'inlet': (0, 0, -.24),
    'outlet': (0, 0, .24),
    'flangeA': (0, 0, -.188),
    'flangeB': (0, 0, .188),
    'crest': (0, -.145, .024),
}
COLLISION = []  # A sleeve attached to the ceiling pipe, above head height.


def bellows(api):
    steel = api.paint('BellowsSteel', 'ccd5d8', .37, .44)
    iron = api.paint('BellowsIron', '66747b', .21, .59)
    for mat in (steel, iron):
        mat.use_backface_culling = True

    # Place the flats of the bore tangent to the 125 mm radius, including
    # at top and bottom. This fits both 14- and 12-sided supply lines.
    sides = 16
    bore = .125/cos(pi/sides)

    def revolve(name, mat, profile, sharp):
        vertices = []
        for z, r in profile:
            for i in range(sides):
                a = tau*(i+(.5 if r == bore else 0))/sides
                vertices.append((r*cos(a),r*sin(a),z))
        part = api.part(name, mat, vertices, api.bridge(sides,len(profile),True), smooth=True)
        part.data.set_sharp_from_angle(angle=sharp)

    # Six 48 mm pitches. Each pair of crest rings spans a 12 mm crown.
    # Return through the central bore instead of capping the ends.
    profile = [(-.168,bore),(-.168,.131),(-.144,.13)]
    for i in range(6):
        z = (i-2.5)*.048
        profile.extend([(z-.006,.145),(z+.006,.145),(z+.024,.13)])
    profile.extend([(.168,.131),(.168,bore)])
    revolve('Edelstahlbalg', steel, profile, 1.48)

    # Integral stepped collars meet the original straight pipe. The dark
    # flanges carry four tie rods outside the maximum radius of the folds.
    for sign in (-1,1):
        collar = [(.168,bore),(.168,.161),(.172,.165),(.204,.165),
                  (.208,.161),(.208,.135),(.24,.135),(.24,bore)]
        revolve('Losflansch mit Bund', iron, [(sign*z,r) for z,r in collar], .62)
    for i in range(4):
        a = (i+.5)*tau/4
        p = Vector((.154*cos(a),.154*sin(a),0))
        api.rod('Zuganker', iron, p-api.Z*.229, p+api.Z*.229, .0055, 6)
        for axis in (api.Z, -api.Z):
            nut = api.rod('Sechskantmutter', steel, p+axis*.208, p+axis*.222, .01, 6)
            nut.data.set_sharp_from_angle(angle=.75)
