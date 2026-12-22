"""Mechanical 21:17 punch clock and eight-pocket timecard rack. +Z faces the room."""

from math import cos, sin, tau

DIAL = (-.145, .418, .124)
INK = (560, 480)
RED = (630, 480)
PAPER = (700, 480)
ANCHORS = {
    'wall': (0,0,0), 'dial': DIAL, 'slot': (-.145,.204,.123),
    'lever': (.068,.366,.114), 'rack': (.2035,.33,.007),
    'card1': (.218,.206,.067), 'card2': (.218,.486,.067),
}
COLLISION = []  # Both parts fit within the solid wall's walking clearance.


def uv(x, y):
    return x/1024, 1-y/512


def swatch(obj, color):
    layer = obj.data.uv_layers.new(name='Screen')
    for loop in layer.data:
        loop.uv = uv(*color)


def timeclock(api):
    case = api.paint('TimeclockCase', '648083', .12, .48)
    steel = api.paint('TimeclockSteel', 'c8c9bf', .45, .34)
    paper = api.paint('TimeclockPrint', 'fffaec', 0, .74)
    for mat in (case, steel, paper):
        mat.use_backface_culling = True

    def print_area(name, x, y, z, width, height, region, slope=0):
        a,b,w,h = region
        corners = [(0,1),(1,1),(1,0),(0,0)]
        points = [(x+width*(u-.5),y+height*(.5-v),z+slope*height*(.5-v)) for u,v in corners]
        api.part(name, paper, points, [(0,1,2,3)], uv=[uv(a+w*u,b+h*v) for u,v in corners])

    # Rounded die casting. Extra profile rings catch the light on both
    # steps around the access cover, leaving a narrow gap between them.
    points = []
    section = [(0,.011),(.009,.004),(.082,.004),(.086,.007),(.089,0),(.108,0),(.118,.010)]
    for z, inset in section:
        for i in range(4):
            sx, sy = (1 if i in (0,3) else -1), (1 if i < 2 else -1)
            for k in range(4):
                t = (i+k/3)*tau/4
                points.append((-.145+sx*.124+(.026-inset)*cos(t),
                               .322+sy*.235+(.026-inset)*sin(t), z))
    n = len(points)
    api.part('Gussgehäuse', case, points, api.bridge(16,len(section))+
             [tuple(range(16)),tuple(range(n-16,n))])

    # Clock, raised hands and a rolled bezel over the printed minute track.
    x,y,z = DIAL
    api.lathe('Vernickelter Ring', steel, (x,y,0), api.Z, [
        (.115,.117),(.134,.117),(.142,.112),(.142,.105),(.136,.102),(.115,.102)
    ], 32, True)
    circle = [(cos(k*tau/32),sin(k*tau/32)) for k in range(32)]
    api.part('Zifferblatt', paper, [(x+.103*u,y+.103*v,z) for u,v in circle],
             [tuple(range(32))], uv=[uv(256+230*u,256-230*v) for u,v in circle])
    for name, turn, height, length, width in (
        ('Stundenzeiger', (9+17/60)/12, .128, .058, .006),
        ('Minutenzeiger', 17/60, .133, .091, .0035)
    ):
        c,s = cos(tau*turn),sin(tau*turn)
        outline = [(-width,-.014),(width,-.014),(width,length-.008),(0,length),(-width,length-.008)]
        hand = [(x+c*u+s*v,y-s*u+c*v,w) for w in (height,height+.0025) for u,v in outline]
        swatch(api.part(name, paper, hand, api.bridge(5,2)+[(0,1,2,3,4),(5,6,7,8,9)]), INK)
    api.rod('Zeigerachse',steel,(x,y,.117),(x,y,.139),.009,10)
    swatch(api.rod('Achskappe',paper,(x,y,.138),(x,y,.141),.0055,10), RED)

    # Stamp throat, folded card guide, mechanical lock and hand lever.
    api.box('Schildträger', steel, (x,.26,.119), (.225,.044,.006), .002)
    print_area('Buchungsart',x,.26,.1235,.214,.035,(544,356,448,74))
    swatch(api.box('Einzug',paper,(x,.204,.120),(.19,.035,.006)), INK)
    api.box('Druckwerk',steel,(x,.221,.130),(.194,.012,.030),.003)
    api.shell('Führung',steel,x,.201,[
        (.174,.116),(.187,.155),(.190,.160),(.195,.160),(.193,.153),(.187,.116)
    ],0)
    for s in (-1,1):
        api.box('Anschlag',case,(x+s*.1,.203,.133),(.012,.036,.034),.002)
        for h in (.098,.546):
            api.rod('Deckelschraube',steel,(x+s*.116,h,.116),(x+s*.116,h,.121),.005,6)
    api.rod('Schließzylinder',steel,(x,.127,.116),(x,.127,.128),.016,12)
    swatch(api.box('Schlüsselloch',paper,(x,.127,.1285),(.004,.016,.002)), INK)
    api.rod('Hebelwelle',steel,(.002,.225,.070),(.043,.225,.070),.017,12)
    api.beam('Stempelhebel',steel,(.034,.225,.07),(.068,.366,.114),.015,.018)
    swatch(api.lathe('Bakelitgriff',paper,ANCHORS['lever'],api.Y,
                     [(-.033,.013),(-.019,.022),(.018,.021),(.028,.016),(.033,.009)],12),RED)

    # The stamp and register each fasten to the same wall. Shingled steel
    # lips leave a real opening at the top of each inclined pocket.
    api.box('Register',case,(.2035,.33,.007),(.183,.66,.014),.003)
    for sx in (.118,.289):
        api.box('Registerwange',case,(sx,.305,.034),(.012,.586,.047),.002)
    print_area('Fachüberschrift',.2035,.626,.0155,.157,.031,(774,462,224,42))
    for i in range(8):
        lip = .09+.07*i
        api.shell('Einsteckfach',steel,.2035,.162,[
            (lip-.07,.012),(lip-.07,.018),(lip-.006,.053),(lip-.003,.057),
            (lip,.057),(lip,.050)
        ],0)
        print_area('Kartenindex',.14,lip-.033,.040,.026,.021,(528+i*59,296,49,41),.547)

    for i, index in enumerate((1,5)):
        lip = .09+.07*index
        # The clipped corner identifies the top of a paper timecard.
        corners = [(0,0),(1,0),(1,.92),(.92,1),(0,1)]
        points = [(.218+(u-.5)*.117, lip-.04+v*.132, .024+v*.066+dz)
                  for dz in (-.0015,0) for u,v in corners]
        front = [uv(537+239*i+u*216,14+(1-v)*253) for u,v in corners]
        obj = api.part('Stempelkarte',paper,points,
                       [(4,3,2,1,0),(5,6,7,8,9)]+api.bridge(5,2),
                       uv=[uv(*PAPER)]*5+front)
        layer = obj.data.uv_layers.active
        for f in obj.data.polygons:
            if f.index >= 2:
                for j in f.loop_indices:
                    layer.data[j].uv = uv(*PAPER)
