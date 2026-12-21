"""Gooseneck announcement microphone. Passenger side +Z, operator side -Z."""

from math import cos, pi, sin, tau

from mathutils import Vector

ANCHORS = {
    'base': (0, 0, 0),
    'capsule': (0, .3596, -.1082),
    'button': (0, .049, -.046),
    'neck': (0, .074, .05),
}
COLLISION = []  # Mounted within the gate counter's existing collision envelope.


def gatemic(api):
    body = api.paint('GateMicBody', '25303a', .16, .42)
    steel = api.paint('GateMicSteel', '9daeb8', .63, .34)
    grille = api.paint('GateMicGrille', '697b85', .45, .53)
    for mat in (body, steel, grille):
        mat.use_backface_culling = True

    def loft(name, mat, sections, smooth=False):
        n = len(sections[0])
        points = [p for ring in sections for p in ring]
        faces = api.bridge(n,len(sections)) + [tuple(range(n)), tuple(range(len(points)-n,len(points)))]
        api.part(name, mat, points, faces, smooth=smooth)

    def plinth(name, mat, z, profile):
        # Rounded sections. The control panel slopes down towards the operator.
        sections = []
        for y, w, d, r, slope in profile:
            ring = []
            for j, (sx,sz) in enumerate(((1,1), (-1,1), (-1,-1), (1,-1))):
                for i in range(3):
                    a = (j+i/2)*pi/2
                    pz = z + sz*(d-r) + r*sin(a)
                    ring.append((sx*(w-r)+r*cos(a), y+(pz+.046)*slope, pz))
            sections.append(ring)
        loft(name, mat, sections)

    # Narrow rubber foot rests flush on the worktop. The cable runs through
    # the counter underneath it, leaving the passenger face uninterrupted.
    plinth('Gummisohle', body, 0, [(0,.074,.098,.017,0), (.005,.074,.098,.017,0)])
    plinth('Gehäuse', body, 0, [
        (.004,.077,.101,.017,0), (.007,.080,.104,.020,0),
        (.029,.075,.098,.018,.1), (.036,.068,.091,.012,.1)])
    plinth('Trennfuge', steel, 0, [(.008,.080,.104,.020,0), (.010,.080,.104,.020,0)])
    plinth('Tastenrahmen', steel, -.046, [
        (.035,.048,.027,.009,.1), (.040,.048,.027,.009,.1), (.042,.046,.025,.007,.1)])
    plinth('Sprechtaste', body, -.046, [
        (.041,.043,.022,.006,.1), (.047,.043,.022,.006,.1), (.049,.041,.020,.004,.1)])
    for i in range(5):
        api.box('Lamellensignet', steel, ((i-2)*.005,.023,.102),
                (.0025,.013-.0017*i,.002))

    # Flanged metal socket, captive collar and ribbed flexible stem.
    api.lathe('Gewindebuchse', steel, (0,0,.05), api.Y, [
        (.042,.022), (.052,.022), (.055,.016), (.069,.013), (.072,.010)], 12)
    api.rod('Klemmring', body, (0,.061,.05), (0,.075,.05), .0136, 12)

    tip, axis = Vector(ANCHORS['capsule']), Vector((0,.6,-.8))
    p0, p1 = Vector(ANCHORS['neck']), Vector((0,.197,.05))
    p3 = tip-axis*.083
    p2 = p3-axis*.105

    def ring(p, tangent, r, n):
        normal = tangent.normalized().cross(api.X)
        return [p + r*(api.X*cos(tau*j/n) + normal*sin(tau*j/n)) for j in range(n)]

    sections = []
    for i in range(10):
        t = i/9
        u = 1-t
        p = u**3*p0 + 3*u*u*t*p1 + 3*u*t*t*p2 + t**3*p3
        tangent = u*u*(p1-p0) + 2*u*t*(p2-p1) + t*t*(p3-p2)
        sections.append(ring(p,tangent,.0065,8))
    loft('Schwanenhals', body, sections, True)

    def head(name, material, profile, segments=16):
        loft(name, material, [ring(tip+axis*d,axis,r,segments) for d,r in profile], True)

    head('Kapselhalter', body, [(-.084,.008), (-.078,.011), (-.060,.014), (-.055,.019), (-.044,.019)], 12)
    head('Kontrollring', body, [(-.055,.020), (-.048,.020)])
    head('Fassung', steel, [(-.048,.0205), (-.044,.0205)])
    head('Sprechkorb', grille, [(-.045,.0195), (-.041,.022), (-.017,.022),
                               (-.008,.018), (0,.013)])
