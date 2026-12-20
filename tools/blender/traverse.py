"""Suspended support for the four 250 mm pipes. Origin at the concrete soffit."""

from math import cos, sin, tau


CENTRES = (-.875, -.505, .505, .875)
ANCHORS = {'ceiling': (0, 0, 0), **{f'pipe{i}': (x, -.29, 0) for i, x in enumerate(CENTRES, 1)}}
COLLISION = []


def _channel(api, rail, steel, rubber, ochre):
    """A folded channel, open underneath, with slots in both webs."""
    # The flanges cover the long edges of each web. Adjacent slots share
    # their boundary vertices and the cutouts continue through the material.
    api.box('Rücken', rail, (0,-.444,0), (2.506,.012,.110), .003)
    for sign in (-1, 1):
        vertices, faces = [], []
        outline = [(-.053,-.011),(.053,-.011),(.062,-.004),(.062,.004),
                   (.053,.011),(-.053,.011),(-.062,.004),(-.062,-.004)]
        for i in range(10):
            x = (i-4.5)*.278
            vertices.extend((x,y,sign*z) for z in (.044,.053) for y in (-.497,-.448))
        for i in range(9):
            j, n = i*4, len(vertices)
            vertices.extend(((i-4)*.278+x, -.4725+y, sign*z) for z in (.044,.053) for x,y in outline)
            faces.extend(tuple(n+k for k in f) for f in api.bridge(8, 2))
            for side in range(2):
                q, a = j+2*side, n+8*side
                corners = (q, q+4, q+5, q+1)
                for k, corner in enumerate(corners):
                    p = a+k*2
                    faces.append((corner, p, p+1, corners[(k+1)%4]))
                    faces.append((corner, a+(k*2-1)%8, p))
            for k in (j, j+1):
                faces.append((k,k+4,k+6,k+2))
        faces.extend([(j,j+1,j+3,j+2) for j in (0,36)])
        api.part('Langlochprofil', rail, vertices, faces)
        api.shell('Rückkantung', steel, 0, 2.506, [
            (-.495,sign*.054), (-.503,sign*.054), (-.506,sign*.051),
            (-.506,sign*.019), (-.503,sign*.016), (-.487,sign*.016),
            (-.487,sign*.025), (-.495,sign*.025)], .001)
        api.box('Abschlusskappe', rubber, (sign*1.262,-.472,0), (.026,.076,.116), .004)
        api.box('Kennring', ochre, (sign*1.238,-.472,0), (.023,.071,.112), .002)


def _suspension(api, x, rail, steel, rubber):
    def fastener(name, material, a, b, r, sides=6):
        api.rod(name, material, (x,a,0), (x,b,0), r, sides)

    api.box('Ankerplatte', rail, (x,-.011,0), (.166,.022,.18), .005)
    for s in (-1, 1):
        for z in (-.059, .059):
            dx = x+s*.055
            api.rod('Deckenanker', steel, (dx,-.033,z), (dx,-.021,z), .014, 6)
    api.lathe('Gewindemuffe', steel, (x,0,0), api.Y,
              [(-.071,.024), (-.035,.024), (-.028,.044), (-.021,.044)], 12)
    fastener('Kontermutter', rail, -.091, -.070, .026)

    # Profiled ends of the studs. The uninterrupted centre reads cleanly
    # from down the hall without a fine thread pattern shimmering in motion.
    thread = [(-.56,.010), (-.557,.013)]
    for y in (-.409, -.113):
        for i in range(4):
            thread.extend([(y+i*.006,.013), (y+i*.006+.003,.010)])
    thread.append((-.089,.013))
    api.lathe('Zugstange', steel, (x,0,0), api.Y, thread, 10)
    fastener('Spannmutter', steel, -.433, -.410, .026)
    fastener('Scheibe', rubber, -.439, -.432, .033, 12)
    api.box('Gegenplatte', rail, (x,-.511,0), (.094,.012,.107), .002)
    fastener('Sicherungsscheibe', rubber, -.523, -.516, .033, 12)
    fastener('Tragmutter', steel, -.545, -.522, .027)


def _bearing(api, x, rail, steel, rubber):
    # The Three.js tubes are 12-sided. Match even the flats of the bore,
    # then transition to a round outer ring without a sliver of daylight.
    y = -.29
    vertices = []
    for z, outer in ((-.045,False), (-.045,True), (.045,True), (.045,False)):
        for i in range(24):
            a = tau*i/24
            r = .135 if outer else .125*(cos(tau/24) if i%2 else 1)
            vertices.append((x+r*cos(a), y+r*sin(a), z))
    api.part('Gummieinlage', rubber, vertices, api.bridge(24, 4, True))

    # Two shells terminate in clamping ears either side of the centre line.
    for side in (-1, 1):
        vertices = []
        for i in range(13):
            a = .022 + (tau/2-.044)*i/12
            for r, z in ((.134,-.035),(.146,-.035),(.146,.035),(.134,.035)):
                vertices.append((x+r*cos(a), y+side*r*sin(a), z))
        faces = api.bridge(4, 13) + [(0,1,2,3), (48,49,50,51)]
        api.part('Halbschelle', steel, vertices, faces)
        for s in (-1, 1):
            dx = x+s*.160
            api.box('Spannlasche', steel, (x+s*.157,y+side*.010,0), (.042,.013,.067))
            api.rod('Schraubenkopf', rail, (dx,y+side*.016,0), (dx,y+side*.031,0), .014, 6)
    for s in (-1, 1):
        dx = x+s*.160
        api.rod('Spannbolzen', rubber, (dx,y-.017,0), (dx,y+.017,0), .008, 8)

    # Contoured saddle transfers the load onto the top of the channel.
    profile = [(-.087,-.44), (-.087,-.403), (-.04,-.427), (0,-.432),
               (.04,-.427), (.087,-.403), (.087,-.44)]
    n = len(profile)
    vertices = [(x+dx,h,z) for z in (-.031,.031) for dx,h in profile]
    api.part('Rohrsattel', rail, vertices, api.bridge(n,2)+[tuple(range(n)), tuple(range(n,2*n))])


def traverse(api):
    rail = api.paint('TraverseRail', '7b8f94', .26, .53)
    steel = api.paint('TraverseSteel', 'cfdbde', .4, .37)
    rubber = api.paint('TraverseGrip', '293138', .06, .74)
    ochre = api.paint('TraverseMark', 'f1ac35', .13, .52)
    _channel(api, rail, steel, rubber, ochre)
    for x in (-1.165, 1.165):
        _suspension(api, x, rail, steel, rubber)
    for x in CENTRES:
        _bearing(api, x, rail, steel, rubber)
