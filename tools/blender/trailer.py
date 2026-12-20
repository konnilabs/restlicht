"""Empty B-gate baggage trailer. Local +Z points towards the tractor."""

from math import cos, sin, tau

from mathutils import Vector

ANCHORS = {
    'floor': (0, 0, 0),
    'frontL': (-.555, 0, .82),
    'frontR': (.555, 0, .82),
    'rearL': (-.555, 0, -.82),
    'rearR': (.555, 0, -.82),
    'hitch': (0, .315, 2.4),
}
COLLISION = []  # Parked outside the curtain wall.


def trailer(api):
    box, rod, lathe = api.box, api.rod, api.lathe
    X, Y, Z = api.X, api.Y, api.Z
    coat = api.paint('TrailerPaint', 'efaa29', .13, .48)
    metal = api.paint('TrailerAlloy', 'a4b1b8', .57, .41)
    rubber = api.paint('TrailerRubber', '262f3a', .04, .75)
    for mat in (coat, metal, rubber):
        mat.use_backface_culling = True

    # Solid tyres, recessed steel rims and black grease caps. The front axle
    # swings on the turntable below the frame, the rear axle stays fixed.
    for key in ('frontL', 'frontR', 'rearL', 'rearR'):
        hub = Vector(ANCHORS[key]) + .22*Y
        axis = X if hub.x > 0 else -X
        lathe('Vollgummireifen', rubber, hub, axis, [
            (-.08,.12), (-.085,.195), (-.06,.22),
            (.06,.22), (.085,.199), (.09,.144), (.084,.12)], 16, True)
        lathe('Tiefbettfelge', metal, hub, axis, [
            (-.077,.122), (.091,.122), (.094,.111), (.06,.093), (.06,.042)], 12)
        rod('Fettkappe', rubber, hub+axis*.055, hub+axis*.098, .042, 8)
    for z in (-.82, .82):
        rod('Achse', rubber, (-.56,.22,z), (.56,.22,z), .066, 10)
        box('Querträger', metal, (0,.285,z), (.89,.11,.14), .008)
    for s in (-1, 1):
        box('Langträger', rubber, (s*.338,.443,0), (.086,.088,2.24))
        box('Federbock', metal, (s*.338,.368,-.82), (.074,.091,.282))
    rod('Drehkranz', rubber, (0,.337,.82), (0,.407,.82), .344, 16)

    # A-frame, pivot and forged draw eye. The 80 mm bore clears the 66 mm
    # hitch pin, and the 40 mm thick eye fits between the two clevis plates.
    for s in (-1, 1):
        x = s*.322
        rod('Gelenkbolzen', rubber, (x-.064,.29,.88), (x+.064,.29,.88), .048, 8)
        api.beam('Deichselholm', coat, (x,.29,.88), (s*.022,.315,2.23), .059,.074,.006)
    box('Versteifung', rubber, (0,.305,1.58), (.32,.046,.062))
    rod('Zugstange', metal, (0,.315,2.20), (0,.315,2.35), .034, 10)
    lathe('Zugöse', metal, ANCHORS['hitch'], Y, [
        (-.02,.04), (-.02,.055), (-.014,.06),
        (.014,.06), (.02,.055), (.02,.04)], 16, True)

    # Recessed bed of extruded aluminium planks with dark joints.
    box('Unterboden', rubber, (0,.504,0), (1.263,.043,2.224))
    for i in range(10):
        box('Bodenprofil', metal, (0,.54,(i-4.5)*.222), (1.263,.035,.216))
    for s in (-1, 1):
        x = s*.665
        box('Randprofil', coat, (x,.532,0), (.08,.126,2.21), .008)
        box('Scheuerleiste', rubber, (s*.71,.51,0), (.02,.027,2.194))
        for end in (-1, 1):
            box('Zurrtasche', rubber, (s*.71,.556,end*.61), (.019,.053,.137))
            box('Zurrbügel', metal, (s*.716,.561,end*.61), (.008,.013,.088))

    # Rounded end rails leave a clear sightline across the empty cart.
    for s in (-1, 1):
        z = s*1.126
        box('Stirnprofil', coat, (0,.507,z), (1.412,.18,.062), .008)
        for side in (-1, 1):
            x = side*.64
            box('Gummipuffer', rubber, (x,.503,s*1.173), (.124,.148,.054), .009)
            box('Stecktasche', metal, (x,.599,z), (.068,.162,.065))
        path = [(-.64,.555), (-.64,1.089)]
        for side in (-1, 1):
            for i in range(4):
                angle = tau/12 * (i if side < 0 else 3-i)
                if side < 0 and not i:
                    continue
                path.append((side*(.55+.09*cos(angle)), 1.089+.09*sin(angle)))
        path.append((.64,.555))
        points = []
        for i, (x,y) in enumerate(path):
            a, b = path[max(0,i-1)], path[min(len(path)-1,i+1)]
            n = Vector((a[1]-b[1], b[0]-a[0], 0)).normalized()
            for j in range(8):
                angle = tau*j/8
                points.append(Vector((x,y,z)) + .021*(n*cos(angle) + Z*sin(angle)))
        api.part('Rohrbügel', coat, points, api.bridge(8,len(path)), smooth=True)
        for h in (.777,.976):
            box('Alustrebe', metal, (0,h,z), (1.27,.063,.029), .005)

    # Two rear reflectors with a protective rubber lip and chipped edges.
    for s in (-1, 1):
        x = s*.412
        box('Dichtung', rubber, (x,.514,-1.16), (.214,.104,.018), .006)
        box('Rückstrahler', coat, (x,.514,-1.171), (.188,.074,.012), .005)
        api.beam('Schramme', metal, (x+.065*s,.478,-1.177), (x+.093*s,.498,-1.177), .003,.006)
