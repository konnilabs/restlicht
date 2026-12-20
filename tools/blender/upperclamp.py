"""Twin wall saddle for the 174 and 104 mm service pipes in the classic tunnels."""

from math import cos, sin, tau

DEPTH = .132
ANCHORS = {
    'wall': (0, 0, 0),
    'large': (0, .095, DEPTH),
    'small': (0, -.095, DEPTH),
    'top': (0, .207, .155),
    'bottom': (0, -.174, .155),
}
COLLISION = []


def upperclamp(api):
    grip = api.paint('UpperGrip', '25292b', .02, .72)
    band = api.paint('UpperBand', '7b8186', .42, .42)
    zinc = api.paint('UpperZinc', 'd4cbb7', .48, .36)

    # Galvanised plate, clipped corners, four masonry anchors. The wall is
    # at Z=0, both saddles end at the same offset despite the different bores.
    outline = [(-.041,-.168), (.041,-.168), (.052,-.157), (.052,.175),
               (.041,.186), (-.041,.186), (-.052,.175), (-.052,-.157)]
    api.part('Wandplatte', band,
             [(x,y,z) for z in (0,.011) for x,y in outline],
             api.bridge(8,2) + [tuple(range(8)),tuple(range(8,16))])
    for y in (-.144,.162):
        for x in (-.034,.034):
            screw = api.rod('Ankerschraube', zinc, (x,y,.011), (x,y,.020), .010, 6)
            screw.data.set_sharp_from_angle(angle=.7)

    def saddle(y, bore, sides, low, high, bolts):
        radius, outer = bore+.006, bore+.013
        # The rubber bore follows the exact cylinder facets, including their
        # phase. Leave a small rubber lip beyond both edges of the strap.
        rings = [(-.035,bore), (-.035,radius), (.035,radius), (.035,bore)]
        points = [(x,y+r*sin(tau*i/sides),DEPTH+r*cos(tau*i/sides))
                  for x,r in rings for i in range(sides)]
        liner = api.part('EPDM-Auflage', grip, points, api.bridge(sides,4,True), smooth=True)
        liner.data.set_sharp_from_angle(angle=.9)

        # Each half is a folded strip, including its ears. The fastening
        # lugs on the inside of the pair are shorter to preserve a 4 mm gap.
        def curve(r):
            n = sides//4
            return [(r*sin(tau*i/sides), r*cos(tau*i/sides)) for i in range(1-n,n)]

        contour = [(-low,.011),(-outer,.011),*curve(outer),(outer,.011),(high,.011),
                   (high,.004),(radius-.0015,.004),*reversed(curve(radius-.0004)),
                   (-radius+.0015,.004),(-low,.004)]
        n = len(contour)
        for hand, label in ((-1,'Wandschelle'), (1,'Spannbügel')):
            points = [(x,y+h,DEPTH+hand*d) for x in (-.029,.029) for h,d in contour]
            faces = api.bridge(n,2) + [tuple(range(n)), tuple(range(n,2*n))]
            strap = api.part(label, band, points, faces, smooth=True)
            strap.data.set_sharp_from_angle(angle=.9)

        # Two profiled webs back each saddle, without crossing its bore.
        back = DEPTH - outer
        for x in (-.017,.017):
            api.shell('Steg', band, x, .011, [
                (y-.046,.011),(y-.022,back+.005),(y,back+.001),
                (y+.022,back+.005),(y+.046,.011)], 0)

        for h in bolts:
            # Compact M8 fasteners in the inter-pipe space.
            r = .006 if abs(h)<.04 else .010
            api.rod('Gewindebolzen', band, (0,h,.128), (0,h,.136), r*.54, 6)
            for name, profile in [
                ('Sechskantmutter', [(.111,r),(.121,r)]),
                ('Klemmschraube', [(.143,r),(.153,r),(.155,r*.8)]),
            ]:
                part = api.lathe(name, zinc, (0,h,0), api.Z, profile, 6)
                part.data.set_sharp_from_angle(angle=.7)

    saddle(ANCHORS['large'][1], .087, 12, .113, .126, [-.012,ANCHORS['top'][1]])
    saddle(ANCHORS['small'][1], .052, 8, .091, .073, [ANCHORS['bottom'][1],-.027])
