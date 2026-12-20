"""Surface junction box. Two bent steel conduits terminate at wall seals."""

from math import cos, sin, tau

from mathutils import Vector

ANCHORS = {
    'wall': (0, 0, 0),
    'left': (-.50, .48, 0),
    'right': (.50, .60, 0),
    'glandL': (-.09, .15, .076),
    'glandR': (.09, .15, .076),
    'warning': (0, .026, .136),
    'plate': (0, -.091, .138),
}
COLLISION = []  # Entire assembly within the existing wall margin.


def conduit(api, side, zinc, seal):
    x, y, z = ANCHORS['glandL' if side < 0 else 'glandR']
    end = ANCHORS['left' if side < 0 else 'right']
    height = end[1]
    # Two opposed spanner flats separated by the compression sleeve.
    api.rod('Dichtscheibe', seal, (x, y-.001, z), (x, y+.005, z), .031, 12)
    for lower, upper in ((.005, .020), (.035, .055)):
        nut = api.rod('Sechskantmutter', zinc, (x, y+lower, z), (x, y+upper, z), .029, 6, .002)
        nut.data.set_sharp_from_angle(angle=.62)
    api.lathe('Klemmhülse', seal, (x, y, z), api.Y,
              [(.019,.023), (.054,.023), (.061,.020), (.066,.016)], 12)

    # The first elbow turns outward in elevation, the second returns into the
    # wall. Both curves share their tangent rings with the straight sections.
    vertices = []
    def section(point, u, v):
        vertices.extend(Vector(point) + .015*(u*cos(tau*j/12) + v*sin(tau*j/12))
                        for j in range(12))
    section((x, .21, z), side*api.X, api.Z)
    for i in range(7):
        a = i*tau/24
        section((x + side*.105*(1-cos(a)), height-.105*(1-sin(a)), z),
                side*cos(a)*api.X - sin(a)*api.Y, api.Z)
    for i in range(6):
        a = i*tau/20
        section((end[0] - side*.055*(1-sin(a)), height, z-.055*(1-cos(a))),
                -api.Y, side*sin(a)*api.X + cos(a)*api.Z)
    section((end[0], height, 0), -api.Y, side*api.X)
    api.part('Gebogenes Schutzrohr', zinc, vertices, api.bridge(12, 15), smooth=True)
    # Open annuli surround the final straight length. Both the tube and the
    # sealing flange end in the plane of the concrete, with no dangling ends.
    for name, material, profile in [
        ('Wanddichtung', seal, [(0,.0145),(0,.040),(.007,.040),(.007,.0145)]),
        ('Druckring', zinc, [(.006,.019),(.006,.036),(.015,.033),(.015,.019)]),
        ('Dichtlippe', seal, [(.006,.0145),(.006,.020),(.020,.020),(.020,.0145)]),
    ]:
        points = [(end[0]+r*cos(tau*j/12), height+r*sin(tau*j/12), depth)
                  for depth,r in profile for j in range(12)]
        ring = api.part(name, material, points, api.bridge(12, len(profile), True), smooth=True)
        ring.data.set_sharp_from_angle(angle=.6)


def junctionbox(api):
    zinc = api.paint('JunctionZinc', 'a4adab', .43, .43)
    seal = api.paint('JunctionSeal', '1d242a', .04, .71)
    ink = api.paint('JunctionPrint', 'ffffff', 0, .59)
    for mat in (zinc, seal, ink):
        mat.use_backface_culling = True

    # Clipped corners, flared lip, rubber sealing seam and a raised cover.
    def pan(name, material, profile):
        points = []
        for z, inset, radius in profile:
            x, y = .2-inset, .15-inset
            points.extend((a, b, z) for a,b in (
                (-x+radius,-y), (x-radius,-y), (x,-y+radius), (x,y-radius),
                (x-radius,y), (-x+radius,y), (-x,y-radius), (-x,-y+radius)))
        faces = api.bridge(8,len(profile)) + [tuple(range(8)),tuple(range(len(points)-8,len(points)))]
        api.part(name, material, points, faces)

    pan('Gehäusewanne', zinc, [(0,.015,.013),(.009,.005,.017),(.105,0,.020),(.111,.004,.018)])
    pan('Deckeldichtung', seal, [(.110,.006,.018),(.117,.006,.018)])
    pan('Deckel', zinc, [(.116,0,.020),(.127,0,.020),(.135,.008,.016)])
    for sx in (-1, 1):
        conduit(api, sx, zinc, seal)
        for sy in (-1, 1):
            x, y = sx*.164, sy*.114
            api.rod('Schraubensitz', seal, (x,y,.1345), (x,y,.136), .016, 10)
            head = api.lathe('Schlitzschraube', zinc, (x,y,0), api.Z,
                             [(.136,.012),(.138,.012),(.139,.010)], 10)
            head.data.set_sharp_from_angle(angle=.7)
            a = sx*.48 + sy*.93
            dx, dy = .008*cos(a), .008*sin(a)
            api.beam('Schlitz', seal, (x-dx,y-dy,.1395), (x+dx,y+dy,.1395), .001, .003)

    # UV islands correspond to the warning triangle and the rating plate.
    def decal(name, point, coords, uv):
        x, y, z = point
        api.part(name, ink, [(x+u,y+v,z) for u,v in coords], [tuple(range(len(coords)))],
                 uv=[(u/512,1-v/512) for u,v in uv])
    decal('Warnzeichen', ANCHORS['warning'],
          [(-.082,-.071),(.082,-.071),(0,.071)], [(32,404),(480,404),(256,16)])
    api.box('Schildträger', seal, (0,-.091,.136), (.183,.034,.002))
    decal('Typenschild', ANCHORS['plate'],
          [(-.09,-.015),(.09,-.015),(.09,.015),(-.09,.015)],
          [(16,496),(496,496),(496,416),(16,416)])
