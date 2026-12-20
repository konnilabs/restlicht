"""Empty, three-wheel baggage trolley. The narrow end travels towards +Z."""

from math import cos, sin, tan, tau

from mathutils import Quaternion, Vector


ANCHORS = {
    'floor': (0, 0, 0),
    'rearL': (-.28, 0, -.272),
    'rearR': (.28, 0, -.272),
    'front': (0, 0, .343),
    'handle': (0, 1.042, -.482),
    'nose': (0, .202, .51),
}
# The level combines the three overlapping envelopes into one map obstacle.
COLLISION = [{'type': 'box', 'center': (0, .535, 0), 'size': (.64, 1.07, 1.02)}]


def cart(api):
    part, rod, box, lathe = api.part, api.rod, api.box, api.lathe
    X, Y, Z = api.X, api.Y, api.Z
    alloy = api.paint('CartAlloy', 'e4edf2', .27, .33)
    rubber = api.paint('CartRubber', '19222d', .03, .76)
    grip = api.paint('CartGrip', 'ffb538', .06, .44)
    trim = api.paint('CartTrim', '346f93', .14, .44)
    for mat in (alloy, rubber, grip, trim):
        mat.use_backface_culling = True

    def tube(name, mat, path, radius, bend, sides=8):
        # Tangent circular bends. Transport the section along the centreline
        # so the tube has no pinches or seams where it leaves the bend.
        path = [Vector(p) for p in path]
        sections = [(path[0], (path[1]-path[0]).normalized())]
        for a, corner, b in zip(path, path[1:], path[2:]):
            incoming, outgoing = corner-a, b-corner
            angle = incoming.angle(outgoing)
            axis = incoming.cross(outgoing).normalized()
            reach = min(bend*tan(angle/2), incoming.length*.48, outgoing.length*.48)
            tangent = incoming.normalized()
            start = corner - tangent*reach
            center = start + axis.cross(tangent)*(reach/tan(angle/2))
            for i in range(5):
                turn = Quaternion(axis, angle*i/4)
                sections.append((center + turn @ (start-center), turn @ tangent))
        sections.append((path[-1], (path[-1]-path[-2]).normalized()))
        points = []
        prev = sections[0][1]
        u = prev.orthogonal().normalized()*radius
        for center, tangent in sections:
            u = prev.rotation_difference(tangent) @ u
            v = tangent.cross(u)
            points.extend(center + u*cos(tau*j/sides) + v*sin(tau*j/sides) for j in range(sides))
            prev = tangent
        faces = api.bridge(sides, len(sections))
        faces.extend([tuple(range(sides)), tuple(range(len(points)-sides, len(points)))])
        part(name, mat, points, faces, smooth=True)

    def wheel(key, radius):
        hub = Vector(ANCHORS[key]) + Y*radius
        lathe('Vollgummireifen', rubber, hub, X, [
            (-.02,radius-.028), (-.02,radius-.006), (-.014,radius),
            (.014,radius), (.02,radius-.006), (.02,radius-.028)], 24, True)
        lathe('Felge', alloy, hub, X, [
            (-.024,.026), (-.012,radius-.035), (-.017,radius-.026),
            (.017,radius-.026), (.012,radius-.035), (.024,.026)], 16)
        rod('Radachse', trim, hub-X*.035, hub+X*.035, .023, 12, .002)
        for s in (-1, 1):
            rod('Achsmutter', alloy, hub+X*(s*.034), hub+X*(s*.04), .012, 6)

    # Outboard fixed wheels. The gap between the forks accepts the lower,
    # narrower nose of the following trolley without a moving platform.
    for s, key in ((-1,'rearL'), (1,'rearR')):
        wheel(key, .093)
        for side in (-1, 1):
            api.shell('Radgabel', alloy, s*.28+side*.029, .008, [
                (.074,-.295), (.074,-.249), (.234,-.198),
                (.241,-.321), (.153,-.317)], .003)
        box('Bremsträger', trim, (s*.28,.241,-.263), (.074,.047,.149), .008)
        box('Bremsbelag', rubber, (s*.28,.209,-.274), (.053,.026,.097), .005)
        box('Druckstück', grip, (s*.28,.216,-.331), (.053,.04,.027), .005)
        rod('Bremswelle', alloy, (s*.315,.241,-.29), (s*.32,.241,-.29), .012, 10)
        rod('Gabelfuß', alloy, (s*.28,.254,-.271), (s*.26,.33,-.267), .028, 10)

    # One trailing caster on a swivel plate beneath the toe of the rack.
    wheel('front', .068)
    for s in (-1, 1):
        api.shell('Lenkgabel', alloy, s*.029, .008, [
            (.051,.325), (.051,.36), (.161,.427), (.161,.354)], .003)
    rod('Drehkranz', trim, (0,.153,.391), (0,.184,.391), .049, 16, .004)
    rod('Lenklager', alloy, (0,.182,.391), (0,.205,.391), .039, 16)
    box('Lagerplatte', alloy, (0,.20,.392), (.167,.012,.104), .003)

    # Both the width and the height fall along the rails. At a 470 mm pitch
    # the next rack runs 68 mm below this one, between the two rear forks.
    def rail(side, z):
        return (side*(.222-.146*z), .273-.145*z, z)

    tube('Gepäckrahmen', alloy, [rail(-1,-.289), rail(-1,.49),
         rail(1,.49), rail(1,-.289)], .017, .055, 10)
    rod('Stoßfänger', trim, (-.109,.202,.49), (.109,.202,.49), .02, 16)
    for j in range(10):
        z = -.258+j*.074
        rod('Bodenrost', alloy, rail(-1,z), rail(1,z), .011, 8)
    for s in (-1, 1):
        rod('Rutschprofil', rubber, rail(s,-.175), rail(s,.28), .019, 12)
        tube('Stützbügel', alloy, [rail(s,.065), (s*.239,.378,-.059),
             (s*.254,.578,-.298)], .012, .048)
        # A low stop leaves the rear open below the deck, even when parked.
        tube('Kofferanschlag', alloy, [rail(s,-.237), (s*.245,.43,-.258),
             (s*.247,.598,-.308)], .014, .04)

    # Continuous bent handle with a suspended brake release and end caps.
    def upright(s):
        return [(s*.263,.298,-.272), (s*.249,.89,-.332), (s*.249,1.042,-.482)]

    tube('Schiebebügel', alloy, upright(-1) + upright(1)[::-1], .019, .064, 12)
    rod('Griffhülse', grip, (-.203,1.042,-.482), (.203,1.042,-.482), .026, 16, .003)
    for s in (-1, 1):
        rod('Griffring', trim, (s*.18,1.042,-.482), (s*.2,1.042,-.482), .028, 16)
        box('Bremshebelgelenk', trim, (s*.192,1.011,-.475), (.028,.071,.044), .008)
        rod('Gelenkniet', alloy, (s*.191,1.004,-.496), (s*.191,1.004,-.502), .007, 10)
        box('Bremszug', trim, (s*.274,.342,-.284), (.04,.088,.052), .009)
    box('Bremshebel', rubber, (0,.974,-.475), (.391,.023,.029), .008)
    for y, z in ((.425,-.286),(.633,-.306)):
        rod('Rückenholm', alloy, (-.26,y,z), (.26,y,z), .014, 10)
    for i in range(-2,3):
        rod('Gepäckstütze', alloy, (i*.077,.425,-.286), (i*.077,.633,-.306), .007, 8)

    # Open wire basket with a rolled upper rail, a sloping front and a
    # dark luggage guard. A small wing motif echoes the Terminal B graphic.
    for y, w, front in ((.697,.207,-.071),(.879,.233,-.03)):
        tube('Korbrand', alloy, [(-w,y,-.319), (-w,y,front), (w,y,front), (w,y,-.319)], .008, .035)
        rod('Korbrücken', alloy, (-.252,y,-.319), (.252,y,-.319), .011, 8)
    for i in range(-4, 5):
        x = i*.043
        tube('Korbstab', alloy, [(x,.697,-.319), (x,.697,-.071), (x,.879,-.03)], .0045, .012, 6)
    for s in (-1,1):
        for z in (-.287,-.216,-.146,-.094):
            rod('Seitenstab', alloy, (s*.207,.697,z), (s*.233,.879,z), .0045, 6)
    box('Schutzschild', trim, (0,.788,-.316), (.46,.183,.017), .008)
    for s in (-1,1):
        for i in range(3):
            y = .747+i*.033
            z = -.316 + s*.009
            api.beam('Flügelsignet', grip, (-.112+i*.012,y,z),
                     (-.059+i*.012,y+.017,z), .004,.017)
            api.beam('Flügelsignet', alloy, (-.059+i*.012,y+.017,z),
                     (.107-i*.008,y+.017,z), .004,.017)
