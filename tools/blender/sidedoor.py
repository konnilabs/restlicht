"""Rebated service door. Origin at the base of the plaster face, corridor on +Z."""

from math import cos, sin, tau

ANCHORS = {
    'wall': (0, 0, 0),
    'top': (0, 2.27, 0),
    'handle': (-.47, 1.04, .038),
    'grille': (0, 1.74, .038),
}
COLLISION = []  # Four fixed doors on the same uninterrupted corridor wall.


def sidedoor(api):
    paint, box, rod, lathe = api.paint, api.box, api.rod, api.lathe
    panel = paint('SideDoorPanel', '929ba2', .03, .57)
    frame = paint('SideDoorFrame', '596979', .14, .38)
    steel = paint('SideDoorSteel', 'c5cace', .43, .32)
    seal = paint('SideDoorSeal', '1d2831', .02, .83)
    for mat in (panel, frame, steel, seal):
        mat.use_backface_culling = True

    def jamb(name, mat, profile):
        # Continuous mitred U. The top and both legs touch the wall, with a
        # 16 mm rebate around the existing 140 mm skirting at floor level.
        points = []
        for side in (-1, 1):
            levels = (0, .14, .141, 2.13, None) if mat == frame else (0, 2.13, None)
            for y in levels if side < 0 else reversed(levels):
                for x,z in profile:
                    depth = max(.016 + z*.16, z) if y is not None and y <= .14 else z
                    points.append((side*x, 1.665+x if y is None else y, depth))
        n = len(profile)
        caps = [tuple(range(n)), tuple(range(len(points)-n,len(points)))]
        api.part(name, mat, points, caps + api.bridge(n,len(points)//n))

    jamb('Stahlzarge', frame, [
        (.553,.027),(.557,.027),(.557,.003),(.597,.003),
        (.601,0),(.605,.004),(.605,.048),(.603,.052),
        (.6,.054),(.564,.054),(.561,.051),(.561,.048),
        (.556,.048),(.553,.045)])
    jamb('Anschlagdichtung', seal, [
        (.541,.021),(.558,.021),(.558,.031),(.552,.035),(.545,.035),(.541,.032)])
    box('Bodendichtung', seal, (0,.009,.025), (1.102,.017,.013))

    def surround(name, mat, sections):
        # Closed rectangular rings. The central opening goes all the way
        # through the door skin and receives the return of the vent frame.
        points = [(x,y,z) for half,lo,hi,z in sections
                  for x,y in [(-half,lo),(half,lo),(half,hi),(-half,hi)]]
        api.part(name, mat, points, api.bridge(4,len(sections),True))

    surround('Türblatt mit Lüftungsausschnitt', panel, [
        (.545,.012,2.21,.018),(.545,.012,2.21,.035),(.542,.015,2.207,.038),
        (.516,.041,2.181,.038),(.481,.247,2.136,.038),(.286,1.56,1.92,.038),(.242,1.631,1.849,.038),
        (.216,1.657,1.823,.038),(.216,1.657,1.823,.018)])
    box('Luftkasten', seal, (0,1.74,.013), (.445,.178,.012))
    surround('Lüftungsrahmen', frame, [
        (.237,1.636,1.844,.036),(.237,1.636,1.844,.041),
        (.234,1.639,1.841,.044),(.212,1.661,1.819,.044),
        (.209,1.664,1.816,.041),(.209,1.664,1.816,.017),
        (.214,1.659,1.821,.017),(.214,1.659,1.821,.036)])
    for i in range(8):
        y = 1.6735 + i*.019
        # Oblique blades with turned-down leading edges and a small rear upstand.
        blade = [(y+.009,.021),(y+.009,.023),(y+.007,.023),
                 (y-.004,.042),(y-.009,.042),(y-.009,.0395),
                 (y-.006,.0395),(y+.005,.021)]
        n = len(blade)
        # Keep the contact shade at the ends, not across the whole blade.
        points = [(x,h,z) for x in (-.2115,-.172,.172,.2115) for h,z in blade]
        caps = [tuple(range(n)), tuple(range(3*n,4*n))]
        api.part('Lüftungslamelle', panel, points, caps + api.bridge(n,4))
    box('Lamellenhalter', frame, (0,1.74,.028), (.009,.155,.019))

    def stud(x, y, z, mat):
        # Mill the slot down to the darker frame backing.
        for side in (-1, 1):
            angle = side*tau/4 + x*19 - y*27
            arc = [angle + (i-3)*.463 for i in range(7)]
            points = [(x+.004*cos(a), y+.004*sin(a), d)
                      for d in (z-.001,z+.0009) for a in arc]
            api.part('Schlitzschraube', mat, points,
                     [tuple(range(7)), tuple(range(7,14))] + api.bridge(7,2))

    for x in (-.223,.223):
        for y in (1.65,1.83):
            stud(x,y,.044,steel)

    # A thin kick plate protects the enamel but leaves the floor gap open.
    box('Trittschutz', steel, (0,.118,.039), (1.068,.17,.004), .0015)
    for x in (-.517,.517):
        for y in (.05,.186):
            stud(x,y,.041,frame)

    # Three-part barrel hinges with separate leaves, pin and bearing washers.
    for y in (.248,1.57,1.977):
        rod('Bandstift', seal, (.55,y-.061,.059), (.55,y+.061,.059), .0095, 8)
        for side in (-1,1):
            a = y+side*.042
            box('Bandlappen Zarge', steel, (.56,a,.0545), (.025,.036,.007))
            lathe('Bandrolle', steel, (.55,a,.059), api.Y*side,
                  [(-.019,.011),(.02,.011),(.022,.008)], 10)
        box('Bandlappen Blatt', steel, (.541,y,.041), (.015,.038,.009))
        rod('Bandsteg', steel, (.541,y,.043), (.549,y,.058), .0075, 8)
        rod('Mittelrolle', steel, (.55,y-.02,.059), (.55,y+.02,.059), .011, 10)

    x,y,z = ANCHORS['handle']
    for h in (y,y-.072):
        rod('Rosettendichtung', seal, (x,h,z-.001), (x,h,.041), .03, 20)
        lathe('Edelstahlrosette', steel, (x,h,.04), api.Z,
              [(0,.0285),(.004,.0285),(.006,.0275),(.007,.025),(.007,.021)], 28)
    rod('Gleitlager', seal, (x,y,.046), (x,y,.05), .017, 16)
    rod('Ansatzring', steel, (x,y,.049), (x,y,.057), .015, 16, .001)

    # Euro-profile cylinder and its dark escutcheon.
    for mat,base,r in [(seal,.046,.0105),(steel,.048,.009)]:
        rod('Profilzylinder', mat, (x,y-.068,base), (x,y-.068,base+.003), r, 16)
        box('Schließnase', mat, (x,y-.08,base+.001), (r*1.14,.017,.003), .001)
    rod('Kernfuge', seal, (x,y-.068,.05), (x,y-.068,.052), .0077, 16)
    rod('Schließkern', steel, (x,y-.068,.0515), (x,y-.068,.0528), .0067, 16)
    keyway = [(-.0014,.005),(.0013,.005),(.0013,.002),(.0004,.001),
              (.0013,0),(.0013,-.005),(-.0014,-.005),(-.0014,-.002),
              (-.0005,-.001),(-.0014,0)]
    points = [(x+u,y-.068+v,d) for d in (.052,.0533) for u,v in keyway]
    api.part('Schlüsselkanal', seal, points, [tuple(range(10)),tuple(range(10,20))] + api.bridge(10,2))

    # One swept stainless return lever. The shank gradually flattens into a
    # broader oval hand grip and turns back towards the door at the free end.
    rings = [(0,.056,0,.011,.011)]
    for i in range(6):
        a = i*tau/20
        rings.append((.023*(1-cos(a)),.081+.023*sin(a),a,.011,.011))
    rings.extend([(.047,.104,tau/4,.0115,.012),(.073,.104,tau/4,.012,.0135),
                  (.118,.104,tau/4,.012,.014)])
    for i in range(1,6):
        a = i*tau/20
        rings.append((.118+.02*sin(a),.084+.02*cos(a),tau/4+a,.012,.014))
    rings.extend([(.138,.076,tau/2,.012,.014),(.138,.073,tau/2,.01,.012)])
    n = 12
    points = []
    for dx,d,a,r,h in rings:
        for i in range(n):
            angle = i*tau/n
            points.append((x+dx+r*cos(a)*cos(angle), y+h*sin(angle), d-r*sin(a)*cos(angle)))
    caps = [tuple(range(n)), tuple(range(len(points)-n,len(points)))]
    api.part('U-Drücker', steel, points, caps + api.bridge(n,len(rings)), smooth=True)
