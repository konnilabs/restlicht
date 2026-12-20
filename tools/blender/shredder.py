"""Mobile office cross-cut shredder. All dimensions below in millimetres."""

from math import cos, sin, tau


def mm(x, y, z):
    return tuple(round(v / 1000, 8) for v in (x, y, z))


WHEELS = {'frontL': (-157, 134), 'frontR': (157, 134),
          'rearL': (-157, -134), 'rearR': (157, -134)}
ANCHORS = {
    'floor': (0, 0, 0),
    'window': mm(0, 270, 175),
    'feed': mm(0, 646, -27),
    'control': mm(0, 677, 118),
    **{key: mm(x, 0, z) for key, (x, z) in WHEELS.items()},
}


def collision(api):
    return [api.box_collider(mm(0, 340, 0), mm(430, 680, 390))]


def rounded(w, d, r, steps=3):
    for i, (sx, sz) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))):
        for j in range(steps+1):
            t = (i + j/steps)*tau/4
            yield sx*(w/2-r)+r*cos(t), sz*(d/2-r)+r*sin(t)


def shredder(api):
    case = api.paint('ShredderIvory', 'dbdcd8', .035, .46)
    carbon = api.paint('ShredderCarbon', '323d46', .11, .38)
    ink = api.paint('ShredderPrint', '506475', .095, .25)
    for mat in (case, carbon, ink):
        mat.use_backface_culling = True

    # Nested contours wrap around the openings and close behind the lip.
    def loft(name, mat, sections, front=False, hollow=False, steps=3):
        points = []
        for pos, center, width, length, radius in sections:
            for x, v in rounded(width, length, radius, steps):
                points.append(mm(x, center+v, pos) if front else mm(x, pos, center+v))
        n = len(points)//len(sections)
        faces = api.bridge(n, len(sections), hollow)
        if not hollow:
            faces += [tuple(range(n)), tuple(range(len(points)-n, len(points)))]
        api.part(name, mat, points, faces)

    # One atlas for the smoked window, top panel, index marks and rating badge.
    def print_face(name, center, w, h, radius, region, top=False):
        x, y, z = center
        u, v, sw, sh = region
        points, uv = [], []
        for a, b in rounded(w, h, radius):
            points.append(mm(x+a, y, z+b) if top else mm(x+a, y+b, z))
            uv.append(((u+sw*(a/w+.5))/1024, 1-(v+sh*((b if top else -b)/h+.5))/512))
        indices = tuple(range(len(points)))
        api.part(name, ink, points, [indices[::-1] if top else indices], uv=uv)

    # Swivel assemblies with tucked-in metal forks and separate axle caps.
    for x, z in WHEELS.values():
        api.rod('Laufrolle', carbon, mm(x-11, 23, z), mm(x+11, 23, z), .023, 16, .002)
        api.box('Rollenhalter', carbon, mm(x, 48, z-6), mm(16, 23, 16))
        for s in (-1, 1):
            api.box('Gabel', case, mm(x+13*s, 35, z-3), mm(3, 32, 13), angle=-.2)
            api.rod('Achslager', carbon, mm(x+10*s, 23, z), mm(x+16*s, 23, z), .0075, 8)
    loft('Sockel', carbon, [(49, 0, 378, 342, 25), (55, 0, 406, 372, 31),
                            (78, 0, 410, 376, 31), (82, 0, 404, 368, 29)])
    loft('Auffangwanne', carbon, [(81, -7, 404, 346, 26), (89, -7, 414, 350, 29),
                                  (489, -7, 418, 354, 28), (498, -7, 411, 350, 26)])
    # The window is sunk 14 mm below the removable bin front.
    loft('Ausziehfront', case, [(154, 285, 389, 402, 25), (180, 285, 395, 404, 25),
                                (189, 285, 381, 392, 23), (189, 270, 118, 262, 28),
                                (183, 270, 106, 250, 22), (154, 270, 106, 250, 22)],
         front=True, hollow=True)
    loft('Scheibendichtung', carbon, [(167, 270, 112, 256, 24), (183, 270, 105, 249, 21),
                                      (183, 270, 96, 240, 18), (175, 270, 92, 236, 16),
                                      (167, 270, 92, 236, 16)], front=True, hollow=True)
    print_face('Rauchglasscheibe', (0, 270, 175), 94, 238, 17, (8, 8, 196, 496), False)

    # Spaced return below the grip for pulling out the bin.
    loft('Zuggriff', carbon, [(186, 451, 232, 46, 16), (192, 451, 224, 40, 14)],
         front=True, steps=2)
    api.box('Griffkante', case, mm(0, 463, 191), mm(198, 10, 8), .003)
    loft('Motorgehäuse', case, [(498, 0, 411, 367, 24), (505, 0, 430, 390, 32),
                                (510, 0, 430, 390, 32), (516, -1, 426, 388, 30),
                                (623, -1, 426, 388, 30), (634, 0, 421, 382, 29)])
    for side in (-1, 1):
        for i in range(9):
            api.box('Lüftungsschlitz', carbon, mm(213*side, 559, i*13-125), mm(1.6, 50, 6))
    print_face('Typenschild', (-89, 569, 193.5), 145, 44, 5, (224, 218, 444, 134))

    # The broad rounded deck tapers down to the actual 238 mm feed channel.
    # A separate casing closes the bottom. The dark slit remains 34 mm deep.
    loft('Einzugsmulde', carbon, [(632, 0, 417, 376, 29), (657, 0, 417, 376, 29),
                                  (673, 0, 389, 348, 22), (673, -27, 312, 93, 21),
                                  (632, -27, 312, 93, 21)], hollow=True)
    loft('Papierführung', case, [(665, -27, 320, 104, 22), (675, -27, 318, 100, 21), (680, -27, 308, 87, 19),
                                 (680, -27, 287, 73, 15), (655, -27, 240, 20, 6),
                                 (646, -27, 238, 14, 5), (646, -27, 254, 31, 8)], hollow=True)
    api.box('Schneidwerk', carbon, mm(0, 639, -27), mm(246, 14, 29))
    for sign in (-1, 1):
        api.rod('Einzugswalze', carbon, mm(-114, 648, -27+sign*5),
                mm(114, 648, -27+sign*5), .0035, 8)
    # The centre of the printed console is free for checking placement.
    loft('Bedienfeld', carbon, [(671, 118, 337, 66, 15), (676.8, 118, 329, 58, 12)])
    print_face('Schalterbeschriftung', (0, 677, 118), 327, 56, 11, (224, 8, 784, 134), True)
    api.box('Schiebeschalter', case, mm(93, 678, 118), mm(25, 4, 17), .0015)
    for i in (-1, 0, 1):
        api.box('Griffrille', carbon, mm(93+i*4, 679.7, 118), mm(1, .6, 12))
    print_face('Einzugsmarkierung', (0, 673.3, 43), 241, 20, 4, (224, 155, 768, 50), True)
