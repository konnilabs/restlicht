"""Fixed access ladder and sealed inspection hatch. +Z points into the room."""

from math import cos, pi, sin

from mathutils import Vector

ANCHORS = {
    'wall': (0, 0, 0),
    'ceiling': (0, 2.93, .61),
    'mountL': (-.25, .22, 0),
    'mountR': (.25, .22, 0),
    'guard': (0, .9, .157),
    'lock': (.182, .93, .18),
}
COLLISION = []  # 180 mm wall projection. Only the ceiling hatch extends farther.


def ladder(api):
    box, rod, part = api.box, api.rod, api.part
    zinc = api.paint('LadderZinc', 'a4b2b5', .34, .43)
    iron = api.paint('LadderIron', '3d494c', .19, .62)
    guard = api.paint('LadderGuard', 'ffffff', .12, .57)
    for material in (zinc, iron, guard):
        material.use_backface_culling = True

    def bolt(point, axis, r, h):
        screw = rod('Sechskant', zinc, point-axis*.001, point+axis*h, r, 6)
        screw.data.set_sharp_from_angle(angle=.75)

    # Six wall shoes support the two closed rectangular uprights. Keep
    # their bolt heads accessible on either side of the stand-off.
    for side in ('mountL', 'mountR'):
        x, y0, _ = ANCHORS[side]
        box('Holm', zinc, (x,1.405,.111), (.046,2.786,.062), .004)
        for y in (.006, 2.804):
            box('Endkappe', iron, (x,y,.111), (.05,.012,.066))
        for y in (y0, 1.405, 2.59):
            box('Wandfuß', iron, (x,y,.007), (.08,.17,.014))
            box('Abstandhalter', zinc, (x,y,.047), (.038,.072,.068))
            for dy in (-.059, .059):
                bolt(Vector((x,y+dy,.014)), api.Z, .014, .012)

    # Roll-formed anti-slip sections. Only the exposed rungs need the
    # serrations on the upper edge. A single rung shows below the guard.
    for i in range(10):
        y = .123 + i*.285
        if 1 <= i <= 5:
            box('Verdeckte Sprosse', zinc, (0,y,.11), (.46,.032,.036))
        else:
            profile = [(-.016,-.016),(-.016,.016),(-.013,.019),(.013,.019)]
            for j in range(4):
                z = .014-j*.009
                profile.extend([(.017,z),(.012,z-.004)])
            profile += [(.013,-.019),(-.013,-.019)]
            api.shell('Riffelsprosse', zinc, 0, .46, [(y+h,.11+z) for h,z in profile], 0)
            for x in (-.25,.25):
                rod('Rundniet', iron, (x,y,.141), (x,y,.146), .008, 8)

    def octagon(w, h, cut):
        return [(-w+cut,-h),(w-cut,-h),(w,-h+cut),(w,h-cut),
                (w-cut,h),(-w+cut,h),(-w,h-cut),(-w,-h+cut)]

    # The print and corrosion follow the sheet across its return and both
    # stamped stiffeners. The closed plate stands clear of the rung faces.
    def pressing(name, cx, cy, rings):
        points = [(cx+x,cy+y,z) for w,h,cut,z in rings for x,y in octagon(w,h,cut)]
        faces = api.bridge(8,len(rings))
        faces += [tuple(reversed(range(8))),tuple(range(len(points)-8,len(points)))]
        uv = [(.5+x/.44,.5+(y-.9)/1.34) for x,y,z in points]
        part(name, guard, points, faces, uv=uv)

    pressing('Sperrblech', 0, .9, [(.22,.67,.015,.133),(.22,.67,.015,.15),
             (.213,.663,.012,ANCHORS['guard'][2])])
    for x in (-.115,.115):
        pressing('Versteifungssicke', x, .685, [(.021,.235,.015,.156),(.012,.226,.007,.166)])
    for i in range(3):
        y = .295+i*.047
        box('Lüftungsschlitz', iron, (0,y,.157), (.294,.019,.004))
        pressing('Regenlippe', 0, y+.01, [(.153,.012,.007,.156),(.147,.006,.003,.168)])

    for y in (.46,1.34):
        box('Scharnierlasche', iron, (-.196,y,.16), (.061,.048,.008))
        box('Gegenlasche', iron, (-.249,y,.151), (.046,.048,.019))
        rod('Scharnierbolzen', iron, (-.226,y-.06,.166), (-.226,y+.06,.166), .009, 8)
        rod('Scharnierhülse', zinc, (-.226,y-.05,.166), (-.226,y+.05,.166), .013, 10)
        bolt(Vector((-.18,y,.164)), api.Z, .008, .005)

    # A squared hasp on the right upright crosses the joint. The shackle
    # passes through its projecting eye and returns into the padlock.
    x, y, z = ANCHORS['lock']
    box('Überfalle', zinc, (.222,.982,.161), (.103,.031,.009))
    box('Bandöse', iron, (.251,.982,.151), (.034,.04,.021))
    eye = api.lathe('Schließöse', iron, (x,.999,.171), api.X,
                    [(-.006,.0057),(-.006,.009),(.006,.009),(.006,.0057)], 10, True)
    eye.data.set_sharp_from_angle(angle=.75)
    bolt(Vector((.25,.982,.166)), api.Z, .009, .006)
    points = []
    bend = [(-.019,.95,-1,0)]
    for i in range(9):
        a = pi*(1-i/8)
        bend.append((.019*cos(a),.98+.019*sin(a),cos(a),sin(a)))
    bend.append((.019,.95,1,0))
    for dx, h, nx, ny in bend:
        for i in range(6):
            r = .004*cos(pi*i/3)
            points.append((x+dx+nx*r,h+ny*r,.172+.004*sin(pi*i/3)))
    part('Schlossbügel', zinc, points, api.bridge(6,len(bend)), smooth=True)
    box('Vorhängeschloss', zinc, (x,y,z-.012), (.061,.058,.02), .004)
    box('Schutzband', iron, (x,y-.006,z-.002), (.061,.014,.004))

    # From local Y 2.85 upwards the hatch may project past the ladder.
    # A dark backing plate meets the concrete. The raised frame surrounds
    # a recessed solid lid, with two hinge pins and a folded pull handle.
    cy = ANCHORS['ceiling'][2]
    box('Dichtung', iron, (0,2.92,cy), (.874,.02,.874))

    def hatch(name, profile):
        points = [(x,y,cy+z) for w,y in profile for x,z in octagon(w,w,.019)]
        faces = api.bridge(8,len(profile),True)
        part(name, iron, points, faces)

    hatch('Zarge', [(.44,2.918),(.44,2.885),(.433,2.878),(.387,2.878),(.38,2.885),(.38,2.918)])
    box('Lukendeckel', zinc, (0,2.9,cy), (.738,.025,.738), .005)
    for side in (-1,1):
        cx = side*.235
        # Raised channels stiffen the lid between the hinges and the grip.
        box('Deckelsicke', zinc, (side*.182,2.881,cy), (.058,.016,.49), .006)
        box('Scharnierblatt', zinc, (cx,2.882,.283), (.112,.012,.101))
        rod('Drehzapfen', iron, (cx-.078,2.874,.232), (cx+.078,2.874,.232), .014, 8)
        for dx in (-.033, .033):
            bolt(Vector((cx+dx,2.876,.304)), -api.Y, .009, .006)
        for z in (.201, 1.019):
            bolt(Vector((side*.407,2.878,z)), -api.Y, .013, .008)
        box('Griffhalter', iron, (side*.085,2.87,.887), (.035,.036,.035))
    rod('Bügelgriff', zinc, (-.097,2.86,.887), (.097,2.86,.887), .01, 8)
