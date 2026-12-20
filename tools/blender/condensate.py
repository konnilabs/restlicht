"""Condensate line on the underside of the sixth pipe support. Units in metres."""

from math import cos, sin, tau

from mathutils import Vector

ANCHORS = {
    'inlet': (-.075, 0, -.4),
    'mountA': (-.075, -.506, 0),
    'mountB': (.555, -.506, 0),
    'dropA': (-.075, -.705, .82),
    'dropB': (.735, -.705, .05),
}
COLLISION = []
HEIGHT = -.606


def _elbow(api, copper, corner, incoming, outgoing, radius):
    # Tangent at both sockets. Keep the inside wall of the outlets continuous.
    p = Vector(corner) + radius * (outgoing - incoming)
    axis = incoming.cross(outgoing)
    points, faces = [], []
    n, m = 16, 11
    for gauge in (.018, .013):
        count = len(points)
        for i in range(m):
            a = tau*i/(4*(m-1))
            radial = incoming*sin(a) - outgoing*cos(a)
            for j in range(n):
                b = tau*j/n
                points.append(p + radial*(radius + gauge*cos(b)) + axis*(gauge*sin(b)))
        faces.extend(tuple(count+k for k in f) for f in api.bridge(n,m))
    for j in (0, n*(m-1)):
        faces.extend(tuple(k+j if k<n else k+j+n*(m-1) for k in f) for f in api.bridge(n,2))
    api.part('Kupferbogen', copper, points, faces, smooth=True)


def _joint(api, p, axis, copper, brass, oxide):
    api.lathe('Pressmuffe', copper, p, axis, [
        (-.027,.017), (-.025,.022), (.025,.022), (.027,.017)], 16)
    for sign in (-1, 1):
        api.ring('Presswulst', brass, Vector(p)+sign*.017*axis, axis, .022, .0028, 16, 5)
    api.rod('Patina', oxide, Vector(p)-.003*axis, Vector(p)+.003*axis, .0223, 16)


def _hanger(api, key, z, axis, steel, brass, oxide):
    # Trap both folded lips with a plate wide enough to pick up the offset
    # centreline of the second pipe. The stud sits directly above the saddle.
    x, y, _ = ANCHORS[key]
    api.box('Ankerlasche', steel, (x,y-.006,.008), (.078,.012,.136), .002)
    for dz in (-.033,.033):
        dx = x-.025 if dz*z > 0 else x+.025
        api.rod('Profilanker', brass, (dx,y-.022,dz), (dx,y-.011,dz), .011, 6)
    api.rod('Zugbolzen', steel, (x,y-.011,z), (x,HEIGHT+.021,z), .008, 10)
    for h in (y-.012, HEIGHT+.037):
        api.rod('Kontermutter', brass, (x,h,z), (x,h-.012,z), .015, 6)
    p = Vector((x, HEIGHT, z))
    api.rod('Einlage', oxide, p-axis*.016, p+axis*.016, .021, 16)
    api.rod('Rohrschelle', steel, p-axis*.013, p+axis*.013, .026, 16, .002)
    across = axis.cross(api.Y)
    for s in (-1, 1):
        ear = p + across*(s*.034)
        api.box('Spannlasche', steel, ear, (.025,.011,.025), .0015)
        api.rod('Klemmbolzen', brass, ear-api.Y*.013, ear+api.Y*.012, .007, 6)


def _outlet(api, key, copper, brass, oxide, scale):
    p = Vector(ANCHORS[key])
    # A recessed dark bore behind the turned lip, a faceted union nut and
    # an uneven rim of calcium rising higher on the less exposed side.
    api.lathe('Auslauf', brass, p, api.Y, [
        (0,.013), (0,.019), (.002,.021), (.011,.021), (.014,.019),
        (.032,.019), (.033,.022), (.045,.022), (.047,.017), (.047,.013)], 16, True)
    api.rod('Bohrung', oxide, p+api.Y*.024, p+api.Y*.026, .015, 16)
    nut = api.lathe('Verschraubung', copper, p, api.Y, [
        (.015,.021), (.018,.027), (.031,.027), (.034,.021), (.034,.016), (.015,.016)], 6, True)
    nut.data.set_sharp_from_angle(angle=.63)
    phase = 1.53 if key == 'dropB' else 0
    points = []
    for i in range(32):
        a = tau*i/32
        crust = (.6 + .4*cos(5*a+phase)) * (.56 + .44*sin(9*a))
        h, r = .005 + .009*crust, .0217 + .0021*crust
        for y, radius in ((.0002,.017), (.0003,r-.0015), (h*.62,r), (h,.020)):
            points.append(p + Vector((radius*cos(a), y, radius*sin(a))))
    api.part('Kalkkruste', scale, points, api.bridge(4,32,True), smooth=True)


def _valve(api, copper, brass, steel, oxide):
    p = Vector((.216,HEIGHT,.05))
    api.lathe('Absperrhahn', brass, p, api.X, [
        (-.08,.017), (-.074,.023), (-.05,.023), (-.038,.033),
        (.038,.033), (.05,.023), (.074,.023), (.08,.017)], 16)
    for s in (-1,1):
        nut = api.rod('Überwurfmutter', copper, p+s*.059*api.X, p+s*.079*api.X, .029, 6, .002)
        nut.data.set_sharp_from_angle(angle=.61)
        api.ring('Dichtung', oxide, p+s*.039*api.X, api.X, .0315, .002, 16, 5)
    api.rod('Spindel', brass, p-.024*api.Y, p-.08*api.Y, .011, 12)
    api.rod('Stopfbuchse', steel, p-.032*api.Y, p-.054*api.Y, .021, 6)
    api.box('Hebel', brass, p+Vector((.068,-.065,0)), (.177,.012,.031), .003)
    api.box('Griffstück', oxide, p+Vector((.118,-.065,0)), (.112,.019,.036), .005)
    api.rod('Sechskant', steel, p-.07*api.Y, p-.083*api.Y, .015, 6)


def condensate(api):
    copper = api.paint('CondensateCopper', 'c4623a', .54, .35)
    brass = api.paint('CondensateBrass', 'cd963c', .49, .36)
    steel = api.paint('CondensateSteel', '71818a', .4, .39)
    oxide = api.paint('CondensateOxide', '246058', .14, .68)
    scale = api.paint('CondensateScale', 'efeade', .05, .86)
    x, _, z = ANCHORS['inlet']
    p = Vector((x,0,z))
    flange = api.lathe('Deckenflansch', steel, p, -api.Y, [
        (0,.076), (.01,.076), (.014,.07), (.014,.044), (.033,.029), (.039,.029)], 20)
    flange.data.set_sharp_from_angle(angle=.57)
    for i in range(4):
        a = tau*i/4
        stud = p+Vector((.059*cos(a),0,.059*sin(a)))
        api.rod('Schlaganker', brass, stud-.013*api.Y, stud-.024*api.Y, .0085, 6)
    y = HEIGHT
    api.rod('Fallleitung', copper, (x,-.032,z), (x,y+.063,z), .018)
    _joint(api, (x,-.164,z), api.Y, copper, brass, oxide)
    _elbow(api, copper, (x,y,z), -api.Y, api.Z, .064)
    api.rod('Verteiler', copper, (x,y,z+.063), (x,y,.767), .018)
    _joint(api, (x,y,-.294), api.Z, copper, brass, oxide)
    _hanger(api, 'mountA', -.026, api.Z, steel, brass, oxide)
    _hanger(api, 'mountB', .05, api.X, steel, brass, oxide)
    # Tee and its three separate crimped shoulders.
    api.rod('T-Stück', brass, (x,y,.012), (x,y,.088), .023, 16, .002)
    api.rod('Abgang', brass, (x,y,.05), (x+.052,y,.05), .022, 16, .002)
    for dz in (.021,.079):
        api.ring('Sicke', copper, (x,y,dz), api.Z, .0228, .0027, 16, 5)
    api.ring('Sicke', copper, (x+.041,y,.05), api.X, .022, .0027, 16, 5)
    api.rod('Querleitung', copper, (x+.046,y,.05), (.682,y,.05), .018)
    _valve(api, copper, brass, steel, oxide)
    for key, direction in (('dropA',api.Z), ('dropB',api.X)):
        a, _, b = ANCHORS[key]
        tip = Vector((a,y,b))
        _joint(api, tip-direction*.091, direction, copper, brass, oxide)
        _elbow(api, copper, tip, direction, -api.Y, .054)
        _outlet(api, key, copper, brass, oxide, scale)
