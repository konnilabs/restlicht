"""A wall-mounted hose reel, looking along +Z. One unit is one metre."""

from math import cos, sin, tau

from mathutils import Vector


ANCHORS = {
    'wall': (0, 0, 0),
    'hub': (0, 0, .218),
    'inlet': (-.15, -.555, .132),
    'nozzle': (.47, .22, .132),
}
COLLISION = []  # At most 218 mm from the wall, inside the 300 mm player margin.


def _tube(api, name, mat, path, normal, radius, sides=10):
    """Sweep a circular section in the plane of a pipe or a hose."""
    points = []
    for i, point in enumerate(path):
        tangent = path[min(i+1, len(path)-1)] - path[max(i-1, 0)]
        side = tangent.cross(normal).normalized()
        for j in range(sides):
            angle = tau*j/sides
            points.append(point + (side*cos(angle) + normal*sin(angle))*radius)
    caps = [tuple(range(sides)), tuple(range(len(points)-sides, len(points)))]
    api.part(name, mat, points, api.bridge(sides, len(path))+caps, smooth=True)


def _water(api, red, steel, brass, rubber):
    # The branch saddle wraps the existing 138 mm wall pipe. Use exactly the
    # same twelve flats on the bore and roll both edges of the outer jacket.
    x, y, z = ANCHORS['inlet']
    rings = [(-.042,.069), (-.042,.079), (-.039,.082),
             (.039,.082), (.042,.079), (.042,.069)]
    vertices = [(x+dx,y+r*cos(tau*i/12),z+r*sin(tau*i/12)) for dx,r in rings for i in range(12)]
    api.part('Anbohrschelle', steel, vertices, api.bridge(12,len(rings),True))
    for s in (-1, 1):
        a = x+s*.026
        api.box('Schellenfuß', steel, (a,y+.0785,z), (.022,.015,.065), .002)
        api.rod('Sechskant', brass, (a,y+.085,z), (a,y+.094,z), .010, 6)

    # A stopcock and two elbows lead behind the drum, then into its rotary union.
    api.lathe('Absperrhahn', brass, (x,0,z), api.Y,
              [(-.481,.026),(-.451,.026),(-.446,.021),(-.414,.021),(-.401,.025),(-.39,.025)], 16)
    for h in (-.465, -.403):
        api.rod('Verschraubung', brass, (x,h-.009,z), (x,h+.009,z), .031, 6, .002)
    api.rod('Küken', brass, (x,-.431,z), (x,-.431,.173), .014, 12)
    api.box('Sperrhebel', red, (x-.046,-.431,.172), (.126,.022,.011), .004)
    api.rod('Hebelmutter', steel, (x,-.431,.176), (x,-.431,.186), .010, 6)
    api.box('Grifftülle', rubber, (x-.092,-.431,.172), (.049,.028,.018), .004)
    pipe = [Vector((x,-.396,z))]
    for j in range(7):
        a = j*tau/24
        pipe.append(Vector((x,-.382+.041*sin(a),.091+.041*cos(a))))
    for j in range(7):
        a = j*tau/24
        pipe.append(Vector((x,-.300-.041*cos(a),.069-.041*sin(a))))
    pipe.append(Vector((x,-.083,.028)))
    _tube(api, 'Zulaufbogen', steel, pipe, api.X, .015)
    api.box('Winkelfitting', brass, (x,-.072,.028), (.047,.05,.044), .006)
    api.rod('Zulauf', brass, (x,-.072,.028), (-.089,-.072,.028), .016, 12)


def _mount(api, red, steel, rubber):
    # Two cross plates carry a central enclosed bearing and stand off the drum.
    for s in (-1, 1):
        y = s*.231
        api.box('Grundschiene', steel, (0,y,.009), (.548,.075,.018), .005)
        for t in (-1, 1):
            x = t*.245
            api.rod('Wandscheibe', rubber, (x,y,.017), (x,y,.023), .019, 12)
            api.rod('Wandanker', steel, (x,y,.022), (x,y,.037), .013, 6, .001)
        api.box('Wange', red, (s*.072,0,.033), (.043,.501,.036), .005)
    api.box('Montageplatte', rubber, (0,0,.008), (.17,.149,.016), .002)
    api.box('Lagerbock', steel, (0,0,.043), (.196,.179,.062), .01)
    api.rod('Drehdurchführung', rubber, (0,0,.071), (0,0,.091), .078, 32, .003)


def _winding(api, rubber):
    # A continuous spiral of five 36.8 mm pitches, then a tangent run below
    # the rim, a return bend with an 85 mm radius and the nozzle connection.
    turns, steps = 5, 40
    path = []
    for i in range(turns*steps+1):
        a = -tau*i/steps
        r = .116 + .0368*i/steps
        path.append(Vector((r*cos(a),r*sin(a),.132)))
    path.append(Vector((.30,-.025,.132)))
    for i in range(17):
        a = tau*i/32
        path.append(Vector((.385-.085*cos(a),-.307-.085*sin(a),.132)))
    path.append(Vector((.47,-.183,.132)))
    _tube(api, 'Wasserschlauch', rubber, path, api.Z, .0175, 8)


def _drum(api, red, steel, rubber, enamel):
    def wheel(name, mat, profile, n=48, hollow=False):
        obj = api.lathe(name, mat, (0,0,0), api.Z, profile, n, hollow)
        obj.data.set_sharp_from_angle(angle=.94)

    wheel('Hintere Bordscheibe', red, [(.087,.334),(.092,.34),(.101,.34),(.104,.336),(.104,.329),(.098,.325)])
    wheel('Wickelkern', rubber, [(.094,.101),(.17,.101)], 32)
    wheel('Bördelrand', red, [(.157,.326),(.157,.335),(.162,.34),(.174,.34),(.181,.334),
                            (.181,.329),(.179,.326),(.179,.298),(.174,.293),(.164,.293),(.164,.323)], hollow=True)
    wheel('Nabe', red, [(.159,.113),(.18,.113),(.187,.107),(.187,.093),(.199,.084),(.199,.071)], 40)
    wheel('Dichtring', rubber, [(.197,.076),(.204,.076)], 40)
    wheel('Fassung', steel, [(.201,.072),(.209,.072),(.212,.068),(.212,.063)], 40)
    wheel('Kappe', red, [(.209,.063),(.215,.063),(.216,.061)], 40)

    # Stamped steel spokes with flared ends, reinforcing beads and bright fasteners.
    for j in range(4):
        angle = tau*(j/4+.037)
        along = api.X*cos(angle)+api.Y*sin(angle)
        across = api.Y*cos(angle)-api.X*sin(angle)

        def pressed(name, edge, z1, z2, bevel):
            profile = edge+[(r,-w) for r,w in reversed(edge)]
            n = len(profile)
            vertices = [along*r+across*w+api.Z*z for z in (z1,z2) for r,w in profile]
            api.part(name, red, vertices, api.bridge(n,2)+[tuple(range(n)),tuple(range(n,n*2))],bevel)

        pressed('Speiche', [(.093,.066),(.133,.041),(.168,.033),(.255,.033),(.284,.04),(.30,.052)],
                .1645,.177,.003)
        pressed('Sicke', [(.133,.008),(.145,.014),(.255,.014),(.269,.008)], .176,.184,.003)
        for r, z in ((.1,.186),(.314,.178)):
            p = along*r+api.Z*z
            api.rod('Niet', steel, p, p+api.Z*.006, .009, 10, .0015)

    # Raised enamel water pictogram and two arcs on the painted face.
    drop = [(0,.043),(-.021,.011),(-.026,-.004)]
    drop.extend((.026*cos(tau*i/16),-.004+.026*sin(tau*i/16)) for i in range(9,17))
    drop.append((.021,.011))
    n = len(drop)
    points = [(x,y,z) for z in (.215,.218) for x,y in drop]
    api.part('Wassertropfen', enamel, points, api.bridge(n,2)+[tuple(range(n)),tuple(range(n,n*2))], .0006)
    for s in (-1,1):
        vertices = []
        for j in range(9):
            a = tau*(.265+j*.0055)
            for r,z in ((.304,.178),(.324,.178),(.324,.18),(.304,.18)):
                vertices.append((s*r*cos(a), s*r*sin(a), z))
        api.part('Markierungsbogen', enamel, vertices, api.bridge(4,9)+[(0,1,2,3),(32,33,34,35)])


def _nozzle(api, red, steel, rubber, brass):
    x, top, z = ANCHORS['nozzle']
    api.box('Düsenhalter', red, (x,0,.01), (.14,.316,.02), .007)
    for s in (-1, 1):
        for t in (-1, 1):
            p = Vector((x+.05*s,.13*t,.019))
            api.rod('Dübel', steel, p, p+.012*api.Z, .01, 6)
        y = .098*s
        api.box('Konsolenfuß', steel, (x,y,.049), (.05,.029,.064), .004)
        # Open retaining clips, so the nozzle can be lifted out towards +Z.
        vertices = []
        for i in range(17):
            a = tau*(i-8)/24
            for r,h in ((.034,-.012),(.042,-.012),(.042,.012),(.034,.012)):
                vertices.append((x+r*sin(a),y+h,z-r*cos(a)))
        api.part('Halteklammer', steel, vertices, api.bridge(4,17)+[(0,1,2,3),(64,65,66,67)])
        api.box('Klammersteg', steel, (x,y,.086), (.032,.022,.02), .003)

    def barrel(name, mat, profile, n=16, hollow=False):
        obj = api.lathe(name, mat, (x,0,z), api.Y, profile, n, hollow)
        obj.data.set_sharp_from_angle(angle=.74)

    barrel('Überwurf', brass, [(-.201,.021),(-.195,.025),(-.16,.025),(-.14,.033),
                               (-.089,.033),(-.074,.028),(.083,.028),(.086,.036),(.12,.036)])
    barrel('Kupplungsmutter', brass, [(-.154,.035),(-.15,.039),(-.127,.039),(-.123,.035)], 8)
    barrel('Presshülse', steel, [(-.196,.024),(-.194,.027),(-.178,.027),(-.176,.024)])
    barrel('Raste', rubber, [(-.115,.035),(-.079,.035)])
    grip = [(-.082,.033),(-.075,.037),(-.069,.037)]
    for i in range(6):
        h = -.066+.021*i
        grip.extend([(h,.03),(h+.004,.033),(h+.014,.033)])
    grip.extend([(.058,.034),(.063,.036),(.071,.036)])
    barrel('Profilgriff', rubber, grip)
    barrel('Sperrring', red, [(.062,.035),(.064,.038),(.083,.038),(.085,.035)])
    barrel('Mundstück', brass, [(.113,.034),(.141,.034),(.176,.023),(.206,.023),(.206,.014),
                              (.138,.014),(.113,.018)], 16, True)
    barrel('Düsenbohrung', rubber, [(.19,.019),(.209,.019)])
    barrel('Strahlregler', rubber, [(.173,.025),(.182,.032),(.212,.032),(top,.026),
                                  (top,.014),(.208,.014),(.208,.022),(.173,.022)], 16, True)
    barrel('Kennung', brass, [(.19,.033),(.198,.033),(.198,.031),(.19,.031)], 16, True)
    api.rod('Hebelachse', steel, (x,.125,z), (x+.055,.125,z), .015, 12)
    api.box('Abzug', red, (x+.051,.058,z), (.016,.161,.026), .005)
    api.rod('Stift', steel, (x+.051,.125,z), (x+.051,.125,z+.018), .007, 10)


def hosereel(api):
    red = api.paint('HoseRed', 'b82c23', .19, .37)
    steel = api.paint('HoseSteel', 'a6b0bd', .43, .37)
    brass = api.paint('HoseBrass', 'ce9652', .52, .31)
    rubber = api.paint('HoseRubber', '374252', .02, .54)
    enamel = api.paint('HoseEnamel', 'fff3cc', .07, .42)
    _water(api, red, steel, brass, rubber)
    _mount(api, red, steel, rubber)
    _winding(api, rubber)
    _drum(api, red, steel, rubber, enamel)
    _nozzle(api, red, steel, rubber, brass)
