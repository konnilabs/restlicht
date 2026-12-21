"""Portable cable drum. Four flat soles straddle the ribs of crate.glb."""

from math import cos, sin, tau

from mathutils import Vector

ANCHORS = {
    'base': (0, 0, 0),
    'footFL': (-.14, 0, .13),
    'footFR': (.14, 0, .13),
    'footRL': (-.14, 0, -.13),
    'footRR': (.14, 0, -.13),
    'handle': (0, .422, -.024),
    'front': (0, .219, .096),
    'plug': (.173, .285, .015),
}
COLLISION = []  # Entire footprint sits on the existing case.


def cablereel(api):
    frame = api.paint('CableReelFrame', '394349', .19, .54)
    lead = api.paint('CableReelLead', 'ff6e21', .02, .54)
    face = api.paint('CableReelFace', 'ffffff', .09, .47)
    for material in (frame, lead, face):
        material.use_backface_culling = True
    box, rod, lathe = api.box, api.rod, api.lathe
    X, Y, Z = api.X, api.Y, api.Z
    hub = Vector((0,.219,0))

    def tube(name, mat, path, axis, r, sides):
        points = []
        path = [Vector(p) for p in path]
        for i, p in enumerate(path):
            tangent = path[min(i+1,len(path)-1)] - path[max(i-1,0)]
            u = tangent.cross(axis).normalized()
            v = u.cross(tangent).normalized()
            points.extend(p+r*(u*cos(tau*j/sides)+v*sin(tau*j/sides)) for j in range(sides))
        faces = api.bridge(sides,len(path))
        faces += [tuple(range(sides)),tuple(range(len(points)-sides,len(points)))]
        api.part(name, mat, points, faces, smooth=True)

    # The shoulders overhang the 30 mm flats on the case ribs. Each rubber
    # sole is only 24 mm deep, so all four corners bear on the same flat.
    for anchor in ('footFL','footFR','footRL','footRR'):
        x, _, z = ANCHORS[anchor]
        points = [(x+sx*w,y,z+sz*d) for w,y,d in ((.019,0,.012),(.024,.009,.02),(.024,.024,.02))
                  for sx,sz in ((-1,-1),(1,-1),(1,1),(-1,1))]
        api.part('Gummifuß', frame, points, api.bridge(4,3)+[(0,1,2,3),(8,9,10,11)])

    # A bent tubular stand carries the spindle behind the drum. The top
    # section comes forward to put the handle over the centre of mass.
    for s in (-1,1):
        rod('Kufe', frame, (s*.14,.024,-.133), (s*.14,.024,.133), .01, 8)
        rod('Querholm', frame, (-.14,.024,s*.13), (.14,.024,s*.13), .01, 8)
        tube('Tragbügel', frame, [(s*x,y,z) for x,y,z in [
            (.14,.024,-.113),(.176,.052,-.113),(.19,.084,-.113),
            (.19,.219,-.113),(.19,.294,-.113),(.176,.338,-.10),(.132,.398,-.052),
            (.11,.416,-.03),(.084,.422,-.024)]], Z, .01, 6)
    lathe('Tragegriff', frame, ANCHORS['handle'], X,
          [(-.096,.015),(-.088,.018),(.088,.018),(.096,.015)], 8)
    for s in (-1,1):
        rod('Griffring', lead, (s*.09,.422,-.024), (s*.099,.422,-.024), .018, 8)
    rod('Achsbrücke', frame, (-.19,.219,-.113), (.19,.219,-.113), .011, 8)
    rod('Radlager', frame, (0,.219,-.13), (0,.219,-.085), .041, 10)

    lathe('Hintere Wange', frame, hub, Z, [(-.095,.156),(-.089,.166),(-.079,.166)], 24)

    # One corrugated outer skin. Advancing the phase by one pitch around
    # the spindle creates a continuous helix between the two solid flanges.
    points = []
    sides, rows = 16, 22
    for j in range(rows):
        z = -.081 + j*.162/(rows-1)
        for i in range(sides):
            a = tau*i/sides
            r = .141+.004*cos(tau*j/3-a)
            points.append(hub+(X*cos(a)+Y*sin(a))*r+Z*z)
    caps = [tuple(range(sides)),tuple(range(len(points)-sides,len(points)))]
    reel = api.part('Kabelwicklung', lead, points, api.bridge(sides,rows)+caps, smooth=True)
    # Unwrap the jacket by helical phase. Split only the UVs at the seam.
    # The eight periods in cablereel.ts cover seven turns plus one pitch.
    uv = reel.data.uv_layers.new(name='Winding')
    for poly in reel.data.polygons:
        if len(poly.vertices) != 4:
            continue
        last = any(index % sides == sides-1 for index in poly.vertices)
        for loop in poly.loop_indices:
            row, column = divmod(reel.data.loops[loop].vertex_index, sides)
            u = 1 if last and column == 0 else column/sides
            uv.data[loop].uv = (u,(1+row/3-u)/8)

    # The free lead leaves tangentially and ends in a plugged-in cable clip.
    tube('Kabelende', lead, [(.026,.079,.011),(.08,.084,.013),(.126,.101,.015),
         (.155,.13,.015),(.17,.17,.015),(.173,.21,.015),(.173,.246,.015)], Z, .009, 7)
    plug = Vector(ANCHORS['plug'])
    lathe('Schutzkontaktstecker', frame, plug, Y,
          [(-.046,.011),(-.024,.013),(-.017,.021),(.018,.021),(.024,.018)], 10)
    for s in (-1,1):
        rod('Kontaktstift', face, plug+X*(s*.0095)+Y*.023, plug+X*(s*.0095)+Y*.042, .003, 6)
    box('Steckerhalter', frame, (.19,.285,-.051), (.016,.021,.127))
    box('Halteklammer', lead, (.193,.285,.015), (.014,.019,.042))

    # Project the print directly onto the front flange. The centre of its
    # reverse side is concealed by the winding. Only the outer rim shows.
    flange = [(r*cos(tau*i/24),r*sin(tau*i/24),z)
              for z,r in ((.079,.166),(.09,.166),(.096,.159)) for i in range(24)]
    caps = [tuple(reversed(range(24))),tuple(range(48,72))]
    api.part('Steckdosenfeld', face, [(x,hub.y+y,z) for x,y,z in flange],
             api.bridge(24,3)+caps, uv=[(.5+x/.332,.5+y/.332) for x,y,z in flange])
    for sx in (-1,1):
        for sy in (-1,1):
            p = hub+X*(sx*.044)+Y*(sy*.044)
            rod('Klappdeckel', frame, p+Z*.095, p+Z*.113, .034, 12)
            box('Deckelgelenk', frame, p+Y*.031+Z*.105, (.044,.012,.017))
            box('Grifflasche', frame, p-Y*.032+Z*.11, (.023,.013,.008))
    rod('Rückstellknopf', lead, hub+Z*.095, hub+Z*.105, .011, 10)
    crank = hub-X*.122
    rod('Kurbelansatz', lead, crank+Z*.095, crank+Z*.108, .018, 10)
    rod('Drehknauf', frame, crank+Z*.107, crank+Z*.147, .013, 10)
