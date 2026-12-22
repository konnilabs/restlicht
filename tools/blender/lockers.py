"""Recessed baggage lockers. Wall centre at the origin, passenger side +Z."""

ANCHORS = {
    'wall': (0, 0, 0),
    'fascia': (0, .967, .085),
    'display': (0, .286, .068),
    'keypad': (0, -.018, .078),
}
COLLISION = []  # The entire frontage stays inside the wall clearance.


def lockers(api):
    box, rod, part = api.box, api.rod, api.part
    frame = api.paint('LockerFrame', '1d2c3b', .27, .42)
    alloy = api.paint('LockerAlloy', '8fa6b6', .32, .40)
    ink = api.paint('LockerPrint', 'ffffff', 0, .58)
    for mat in (frame, alloy, ink):
        mat.use_backface_culling = True

    def rect(x, y, z, w, h):
        return [(x+sx*w/2, y+sy*h/2, z) for sx,sy in ((-1,-1), (1,-1), (1,1), (-1,1))]

    def print_face(name, center, w, h, area):
        # Pixel crops match the single, non-tiled atlas in src/lockers.ts.
        l, t, r, b = area
        uv = [(u/2048, 1-v/768) for u,v in ((l,b), (r,b), (r,t), (l,t))]
        part(name, ink, rect(*center, w, h), [(0,1,2,3)], uv=uv)

    # Recessed pan with a rolled metal surround. No door projects past the trim.
    box('Rückwand', frame, (0,0,.009), (3.78,2.17,.018))
    box('Kopfblende', frame, (0,.967,.041), (3.8,.256,.082), .008)
    print_face('Leitschild', ANCHORS['fascia'], 3.684,.183, (16,8,2032,108))
    box('Trittschutz', frame, (0,-1.035,.041), (3.8,.12,.082), .006)
    print_face('Scheuerblech', (0,-1.035,.085), 3.682,.084, (16,126,2032,172))
    for side in (-1, 1):
        box('Einfassung', frame, (side*1.873,-.068,.043), (.054,1.832,.086), .005)
        box('Zierleiste', alloy, (side*1.873,-.068,.087), (.027,1.826,.006))
    for y in (.844,-.98):
        box('Anschlag', alloy, (0,y,.077), (3.699,.016,.018))

    def louvre(x, y):
        # The lower return and the two ends of the pressed slot are in shadow.
        points = [(x+dx,y+dy,z) for dx,dy,z in
                  ((-.080,0,.076),(.080,0,.076),(.080,-.004,.067),(-.080,-.004,.067),
                   (.080,.009,.067),(-.080,.009,.067))]
        for slot in (part('Lamelle', alloy, [points[i] for i in (0,1,4,5)], [(0,1,2,3)]),
                     part('Lüftungsschlitz', frame, points, [(3,2,1,0),(0,5,3),(1,2,4)])):
            if slot.data.polygons[0].normal.y > 0:  # Both open surfaces point to game +Z.
                slot.data.flip_normals()

    def leaf(x, y, h, number):
        # The aperture is cut into the folded face. Its rolled lip, well and
        # backing sit at different depths so they remain legible at grazing angles.
        direction = 1 if x < 0 else -1
        latch = x + direction*.162
        outline = [*rect(x,y,.017,.532,h),
                   *rect(x,y,.058,.532,h),
                   *rect(x,y,.067,.516,h-.016),
                   *rect(latch,y,.067,.130,.092),
                   *rect(latch,y,.060,.116,.078),
                   *rect(latch,y,.031,.116,.078)]
        part('Falttür %02d' % (number+1), alloy, outline, api.bridge(4,6) +
             [(3,2,1,0), (20,21,22,23)])
        box('Griffmulde', frame, (latch,y,.035), (.116,.078,.01))
        box('Griffkante', frame, (latch,y+.022,.053), (.116,.026,.030))
        for s in (-1,1):
            box('Bandrolle', frame, (x-direction*.264,y+s*(h/2-.080),.052), (.017,.071,.024))
        for offset in (.070,.090):
            louvre(x - direction*.112, y + h/2 - offset)
        box('Schildträger', frame, (latch,y+h/2-.082,.067), (.128,.070,.004))
        top = 208 + 136*(number//5)
        left = 240*(number%5) + 10
        print_face('Fachnummer %02d' % (number+1), (latch,y+h/2-.082,.071), .122,.064,
                   (left,top,left+220,top+116))

    # Alternating luggage sizes, numbered top to bottom and then left to right.
    number = 0
    for i, x in enumerate((-1.57,-1.026,-.482,.482,1.026,1.57)):
        y = .836
        for pitch in ((.382,.382,.430,.614) if i in (1,4) else (.475,.542,.791)):
            leaf(x, y-pitch/2, pitch-.012, number)
            number += 1
            y -= pitch

    # Inactive central pay station, with a separate dark glass insert.
    box('Kassenmodul', frame, (0,-.068,.032), (.406,1.81,.064), .007)
    for x in (-.194,.194):
        box('Edelstahlkante', alloy, (x,-.068,.067), (.009,1.78,.008))
    box('Hinweishalter', alloy, (0,.589,.069), (.315,.126,.012), .004)
    print_face('Betriebshinweis', (0,.589,.078), .302,.114, (1600,490,2016,646))
    for direction in (-1, 1):
        box('Displaykante', alloy, (direction*.156,.286,.069), (.013,.210,.016))
        box('Displaykante', alloy, (0,.286+direction*.098,.069), (.299,.013,.016))
    print_face('Ruheanzeige', ANCHORS['display'], .290,.180, (1600,208,2016,466))

    box('Tastaturblech', alloy, (0,-.018,.070), (.251,.251,.016), .004)
    for i in range(12):
        row, col = divmod(i, 3)
        x, y = (col-1)*.067, -.018+(1.5-row)*.055
        box('Taste', frame, (x,y,.080), (.057,.044,.010))
        l, t = 1220+120*col, 224+90*row
        print_face('Tastenaufdruck', (x,y,.087), .053,.040, (l,t,l+106,t+80))
    box('Ausgabe', alloy, (0,-.262,.070), (.305,.082,.014), .004)
    box('Belegschlitz', frame, (0,-.268,.079), (.205,.021,.01))
    box('Einzugslippe', frame, (0,-.248,.081), (.222,.013,.018))
    box('Wartungstür', alloy, (0,-.658,.067), (.324,.485,.012), .004)
    box('Abdeckung', frame, (0,-.658,.074), (.311,.472,.009))
    rod('Schließzylinder', alloy, (0,-.49,.078), (0,-.49,.088), .022, 12)
    box('Schlüsselschlitz', frame, (0,-.49,.089), (.005,.027,.002))
