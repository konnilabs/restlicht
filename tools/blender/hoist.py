"""Parked chain hoist. +Z faces the service aisle, -X the pump motor."""

from math import cos, sin, tau

from mathutils import Vector


MOTOR_X = -.44
ANCHORS = {
    'ceiling': (0, 0, 0),
    'mountL': (-.78, 0, 0),
    'mountR': (.78, 0, 0),
    'trolley': (MOTOR_X, -.16, 0),
    'badge': (MOTOR_X, -.426, .186),
    'chain': (MOTOR_X, -.598, 0),
    'hook': (MOTOR_X-.018, -1.17, 0),
}
COLLISION = []  # Parked above the existing pump, clear of the service aisle.


def hoist(api):
    X, Y, Z = api.X, api.Y, api.Z
    box, rod, lathe = api.box, api.rod, api.lathe
    iron = api.paint('HoistIron', '49545a', .25, .6)
    steel = api.paint('HoistSteel', 'd4d5ca', .34, .36)
    coat = api.paint('HoistCoat', 'f7b833', .11, .46)
    for mat in (iron, steel, coat):
        mat.use_backface_culling = True

    def bolt(p, axis, radius, length):
        head = rod('Sechskant', steel, p-axis*.002, p+axis*length, radius, 6)
        head.data.set_sharp_from_angle(angle=.75)

    # The upper flange bears on the two ceiling shoes. The four wheels
    # run on the inside faces of the lower flange, on either side of the web.
    for sign in (-1, 1):
        cx = .78*sign
        box('Ankerplatte', iron, (cx,-.012,0), (.246,.024,.372), .004)
        box('Trägerschuh', steel, (cx,-.037,0), (.144,.026,.148))
        for dx in (-.086, .086):
            for dz in (-.135, .135):
                bolt(Vector((cx+dx,-.024,dz)), -Y, .018, .016)
        box('Anschlag', coat, (sign*.989,-.143,0), (.022,.214,.18), .003)
        for z in (-.046, .046):
            rod('Puffer', iron, (sign*.978,-.16,z), (sign*.946,-.16,z), .031, 10)
    for y in (-.061, -.219):
        box('Flansch', iron, (0,y,0), (1.956,.022,.15), .002)
    box('Steg', iron, (0,-.14,0), (1.956,.138,.016))

    def cheek(name, mat, z, width, contour, bevel=0):
        n = len(contour)
        points = [(MOTOR_X+x,y,d) for d in (z-width/2,z+width/2) for x,y in contour]
        faces = api.bridge(n,2) + [tuple(range(n)), tuple(range(n,2*n))]
        api.part(name, mat, points, faces, bevel)

    for sign in (-1, 1):
        axis = Z*sign
        cheek('Seitenwange', iron, sign*.093, .022, [
            (-.13,-.131),(-.11,-.106),(.11,-.106),(.13,-.131),(.13,-.19),
            (.076,-.294),(-.076,-.294),(-.13,-.19)], .004)
        for dx in (-.084, .084):
            p = Vector(ANCHORS['trolley']) + X*dx
            lathe('Laufrad', steel, p, axis, [(.018,.04),(.022,.048),(.064,.048),
                  (.07,.044),(.07,.018),(.09,.018)], 12)
            rod('Lagerscheibe', coat, p+axis*.103, p+axis*.114, .032, 12)
            bolt(p+axis*.114, axis, .017, .014)
    rod('Tragbolzen', steel, (MOTOR_X,-.26,-.12), (MOTOR_X,-.26,.12), .024, 10)
    box('Lastbrücke', iron, (MOTOR_X,-.274,0), (.138,.074,.164), .007)

    # Split casing with a ribbed motor end and a recessed, bolted inspection
    # cover. The front cap is the load plate itself, with no floating decal.
    p = Vector((MOTOR_X,-.426,0))
    def drum(name, mat, profile, segments=20):
        obj = lathe(name, mat, p, Z, profile, segments)
        obj.data.set_sharp_from_angle(angle=.67)
    drum('Kettengehäuse', coat, [(-.123,.125),(-.105,.151),(-.088,.155),
         (.08,.155),(.102,.147)])
    drum('Deckelfuge', iron, [(.101,.151),(.114,.151)])
    drum('Getriebedeckel', coat, [(.113,.15),(.137,.15),(.145,.141),
         (.145,.108),(.174,.101),(.18,.092)])
    drum('Schildfassung', iron, [(.179,.093),(.184,.091),(.186,.089),(.183,.082)], 24)
    for i in range(8):
        a = (i+.5)*tau/8
        bolt(p+(X*cos(a)+Y*sin(a))*.126+Z*.145, Z, .009, .008)
    circle = [(cos(tau*i/24), sin(tau*i/24)) for i in range(24)]
    api.part('Traglast', steel, [Vector(ANCHORS['badge'])+.089*(X*u+Y*v) for u,v in circle],
             [tuple(range(24))], uv=[(.5+.5*u,.5+.5*v) for u,v in circle])
    drum('Motorkappe', iron, [(-.121,.122),(-.153,.122),(-.174,.107)], 16)
    for i in range(-3,4):
        box('Kühlrippe', steel, (MOTOR_X,-.426+i*.025,-.18), (.187-i*i*.006,.008,.012))
    box('Kettenführung', iron, (MOTOR_X,-.572,0), (.11,.052,.09), .007)

    # A short service loop connects the motor gland to the cable stop on
    # the rail. The same variable-section sweep forms the forged hook.
    def sweep(name, mat, z, path, sides):
        points = []
        for i, (x,y,r) in enumerate(path):
            x0,y0,_ = path[max(i-1,0)]
            x1,y1,_ = path[min(i+1,len(path)-1)]
            normal = Vector((y0-y1,x1-x0,0)).normalized()
            centre = Vector((MOTOR_X+x,y,z))
            points.extend(centre + r*(normal*cos(tau*j/sides) + Z*sin(tau*j/sides))
                          for j in range(sides))
        faces = api.bridge(sides,len(path))
        faces.extend([tuple(range(sides)), tuple(range(len(points)-sides,len(points)))])
        api.part(name, mat, points, faces, smooth=True)

    box('Kabelanschluss', iron, (MOTOR_X+.314,-.254,-.074), (.093,.048,.095), .004)
    rod('Kabeltülle', steel, (MOTOR_X+.096,-.509,-.074),
        (MOTOR_X+.14,-.553,-.074), .021, 8)
    sweep('Kabelschlaufe', iron, -.074, [(x,y,.011) for x,y in [
        (.13,-.543),(.155,-.566),(.164,-.579),(.175,-.641),(.19,-.7),
        (.202,-.719),(.217,-.73),(.233,-.735),(.249,-.736),(.265,-.731),
        (.28,-.721),(.295,-.701),(.305,-.676),(.314,-.574),(.314,-.271)]], 7)

    # Each link has two semicircular ends and two straight sides. Rotate
    # alternate links 90 degrees. Their clear inside length sets the pitch.
    turn = tau/16
    for i in range(9):
        a = turn + (i % 2)*tau/4
        across, axis = X*cos(a)-Z*sin(a), Z*cos(a)+X*sin(a)
        centre = Vector((MOTOR_X,-.578-i*.048,0))
        points = []
        for end in (-1,1):
            for j in range(6):
                b = tau*j/10
                radial = end*(across*cos(b)+Y*sin(b))
                bend = centre + Y*(end*.011) + radial*.022
                points.extend(bend + .009*(radial*cos(tau*k/6)+axis*sin(tau*k/6))
                              for k in range(6))
        api.part('Kettenglied', steel, points, api.bridge(6,12,True), smooth=True)

    # The swivel pin passes through the last link. A spring latch bridges
    # the throat, with a pivot on the shank and a seat at the tapered point.
    pin = Vector((MOTOR_X,-.976,0))
    # The odd link count leaves the pin on the first link's axis.
    axis = Z*cos(turn) + X*sin(turn)
    rod('Gabelstift', steel, pin-axis*.04, pin+axis*.04, .01, 8)
    for sign in (-1,1):
        ear = pin + axis*(sign*.026)
        rod('Gabel', iron, ear+Y*.013, ear-Y*.035, .014, 8)
    lathe('Wirbel', coat, (MOTOR_X,0,0), Y, [
        (-1.005,.041),(-1.018,.041),(-1.036,.025)], 12)
    sweep('Lasthaken', steel, 0, [
        (0,-1.025,.018),(.005,-1.049,.019),(.02,-1.069,.021),
        (.034,-1.09,.022),(.036,-1.099,.022),(.036,-1.109,.022),
        (.034,-1.118,.023),(.03,-1.126,.023),(.0245,-1.133,.023),
        (.018,-1.139,.023),(0,-1.146,.023),(-.018,-1.148,.022),
        (-.036,-1.146,.02),(-.046,-1.1425,.019),(-.055,-1.137,.018),
        (-.0625,-1.1305,.017),(-.068,-1.122,.016),(-.072,-1.113,.014),
        (-.073,-1.103,.013),(-.072,-1.093,.011),(-.069,-1.084,.01),
        (-.057,-1.07,.006)], 10)
    pivot = Vector((MOTOR_X+.012,-1.061,0))
    rod('Sicherungsachse', iron, pivot-Z*.026, pivot+Z*.026, .009, 8)
    api.beam('Sicherungsklappe', coat, pivot, (MOTOR_X-.061,-1.074,0), .024,.009)
