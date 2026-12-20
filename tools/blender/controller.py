"""Wall mounted pump controller. Front +Z, back of mounting feet at Z=0."""

from math import cos, sin, tau

from mathutils import Vector


ANCHORS = {
    'wall': (0, 0, 0),
    'left': (-.217, -.035, .155),
    'right': (.217, -.035, .155),
    'nameplate': (0, .287, .141),
}
COLLISION = []  # Entire assembly sits inside the 30 cm wall margin.


def controller(api):
    box, rod, lathe = api.box, api.rod, api.lathe
    X, Y, Z = api.X, api.Y, api.Z
    case = api.paint('ControllerCase', 'a4bec4', .12, .55)
    trim = api.paint('ControllerTrim', '313b41', .07, .59)
    steel = api.paint('ControllerSteel', 'e4e9e9', .34, .37)
    red = api.paint('ControllerRed', 'df4829', .12, .43)
    ink = api.paint('ControllerPrint', 'ffffff', 0, .78)

    # Folded cover, overlapping drip edge, door seal and four wall feet.
    box('Blechwanne', case, (0, .086, .066), (.886, .638, .094), .011)
    box('Tropfkante', case, (0, .403, .076), (.912, .014, .124), .002)
    box('Türdichtung', trim, (0, .081, .115), (.871, .619, .010), .004)
    box('Abdeckung', case, (0, .081, .126), (.879, .623, .014), .005)
    for s in (-1, 1):
        x = s * .472
        for y in (-.146, .318):
            box('Wandlasche', steel, (s*.45, y, .012), (.1, .083, .024), .005)
            rod('Scheibe', trim, (x, y, .023), (x, y, .028), .021, 12)
            rod('Wandanker', steel, (x, y, .027), (x, y, .043), .015, 6, .002)
    for y in (-.109, .236):
        box('Scharnierblatt', steel, (-.426, y, .129), (.05, .086, .013), .003)
        rod('Scharnierstift', trim, (-.443, y-.05, .123), (-.443, y+.05, .123), .009, 10)
        for i in (-1, 0, 1):
            p = Vector((-.443, y+i*.033, .123))
            rod('Rolle', steel, p-Y*.015, p+Y*.015, .014, 10, .002)
    rod('Schließzylinder', trim, (.397, .069, .132), (.397, .069, .14), .024)
    rod('Drehverschluss', steel, (.397, .069, .139), (.397, .069, .149), .021, 16, .002)
    box('Schlitz', trim, (.397, .069, .149), (.005, .026, .002))

    # Cable glands and short, continuous 90° runs back into the concrete.
    for x in (-.315, -.217, .217, .315):
        p = Vector((x, -.231, .075))
        rod('Gegenmutter', steel, p, p-Y*.018, .031, 6, .002)
        rod('Dichtung', trim, p-Y*.017, p-Y*.027, .023, 12)
        rod('Überwurfmutter', steel, p-Y*.026, p-Y*.052, .028, 6, .003)
        lathe('Knickschutz', trim, p, -Y, [(.051,.021), (.064,.021), (.077,.015)], 12)
        rod('Kabelmarkierung', red if x < 0 else case, p-Y*.079, p-Y*.089, .013, 8)
        rod('Wanddurchführung', trim, (x, -.38, 0), (x, -.38, .015), .030, 16, .003)
        rod('Tülle', steel, (x, -.38, .014), (x, -.38, .023), .019, 12, .002)
        rings = [(p-Y*.076, Z)]
        for i in range(6):
            a = tau*i/20
            radial = Z*cos(a) - Y*sin(a)
            rings.append((Vector((x, -.34, .035)) + radial*.04, radial))
        rings.append((Vector((x, -.38, .018)), -Y))
        points = [center + .012*(axis*cos(tau*j/8) + X*sin(tau*j/8))
                  for center, axis in rings for j in range(8)]
        faces = api.bridge(8, len(rings)) + [tuple(range(8)), tuple(range(len(points)-8, len(points)))]
        api.part('Mantelleitung', trim, points, faces, smooth=True)

    # Single print material. Atlas in src/controllerPrint.ts uses a top-left origin.
    def uv(x, y):
        return (x/1024, 1-y/768)

    def plate(p, w, h, rect):
        x, y, z = p
        box('Schildträger', steel, (x, y, z-.005), (w+.013, h+.013, .009), .003)
        points = [(x+dx*w/2, y+dy*h/2, z) for dx, dy in ((-1,-1), (1,-1), (1,1), (-1,1))]
        l, t, r, b = rect
        api.part('Emailleschild', ink, points, [(0, 1, 2, 3)], uv=[uv(l,b), uv(r,b), uv(r,t), uv(l,t)])

    plate(ANCHORS['nameplate'], .72, .088, (12, 530, 1012, 650))
    for s in (-1, 1):
        x = s*.337
        rod('Schildschraube', steel, (x, .287, .139), (x, .287, .146), .008, 10, .002)
        box('Schlitz', trim, (x, .287, .146), (.009, .002, .001))

    # The hands stand clear of the dials. Rolled rims hide the atlas edges.
    for i, key in enumerate(('left', 'right')):
        x, y, z = ANCHORS[key]
        center = Vector((x, y, z))
        plate((x, .163, .141), .205, .046, (40+i*512, 660, 472+i*512, 758))
        rod('Manometergehäuse', trim, (x, y, .132), (x, y, .153), .153, 48, .003)
        lathe('Bördelring', steel, center, Z, [(-.011,.145), (-.006,.148), (.012,.148),
              (.018,.143), (.018,.134), (.012,.13), (-.011,.13)], 48, True)
        lathe('Innenring', trim, center, Z, [(-.004,.132), (.012,.132), (.012,.126),
              (.007,.123), (-.004,.123)], 48, True)
        angles = [tau*j/48 for j in range(48)]
        points = [center] + [center + .127*(X*cos(a)+Y*sin(a)) for a in angles]
        u = 256+i*512
        coords = [uv(u, 256)] + [uv(u+240*cos(a), 256-240*sin(a)) for a in angles]
        api.part('Zifferblatt', ink, points, [(0, j+1, (j+1)%48+1) for j in range(48)], uv=coords)
        a = ((3.46 if i else 6.44)-5)*tau*.075
        along, side = Y*cos(a)+X*sin(a), X*cos(a)-Y*sin(a)
        outline = [(-.033,.006), (.018,.004), (.111,.001), (.111,-.001), (.018,-.004), (-.033,-.006)]
        vertices = [center+along*d+side*w+Z*h for h in (.006,.010) for d,w in outline]
        api.part('Zeiger', trim, vertices, api.bridge(6, 2) + [tuple(range(6)), tuple(range(6,12))])
        rod('Achse', trim, center, center+Z*.014, .013)
        rod('Achskappe', steel, center+Z*.013, center+Z*.018, .008, 12, .001)

    # Recessed red pushbutton and rotary selector in the central service strip.
    for y in (.05, -.087):
        rod('Isolierring', trim, (0, y, .132), (0, y, .143), .045, 24, .002)
        rod('Fassung', steel, (0, y, .142), (0, y, .154), .04, 24, .003)
    rod('Drucktaster', red, (0, .05, .153), (0, .05, .176), .033, 24, .004)
    rod('Drehschalter', trim, (0, -.087, .153), (0, -.087, .164), .034, 24, .002)
    box('Knebel', trim, (0, -.087, .170), (.024, .061, .016), .004)
    box('Index', steel, (0, -.072, .179), (.006, .018, .002))
