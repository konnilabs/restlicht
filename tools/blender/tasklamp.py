"""Balanced desk light. Table at Y=0, user at +Z, reflector aimed down and right."""

from math import cos, sin, tau
from mathutils import Vector

BASE = (0, .061, 0)
ELBOW = (-.116, .267, 0)
HEAD = (.111, .459, 0)
SOCKET = Vector((.136, .487, .012))
AXIS = Vector((.48, -.80, .36))


def center(d):
    return tuple(round(v, 5) for v in SOCKET + AXIS*d)


ANCHORS = {
    'tabletop': (0, 0, 0), 'base': BASE, 'elbow': ELBOW, 'head': HEAD,
    'shade': center(.15), 'bulb': center(.115),
}
COLLISION = []  # The desk blocks the entire footprint.


def tasklamp(api):
    enamel = api.paint('TasklampEnamel', '346761', .18, .24)
    steel = api.paint('TasklampSteel', 'b5bdbe', .68, .29)
    ivory = api.paint('TasklampIvory', 'f7edda', .02, .38)
    for mat in (enamel, steel, ivory):
        mat.use_backface_culling = True

    api.lathe('Gewichtsteller', enamel, (0,0,0), api.Y, [
        (0,.095), (.004,.102), (.013,.102), (.018,.098), (.025,.07), (.028,.027)
    ], 20)
    api.lathe('Schwenklager', steel, (0,0,0), api.Y, [
        (.027,.026), (.032,.026), (.035,.019), (.061,.016)
    ], 10)
    for p in (BASE,ELBOW,HEAD):
        x,y,_ = p
        r = .021 if p != HEAD else .019
        api.rod('Gelenkscheibe', enamel, (x,y,-.021), (x,y,.021), r, 12)
        api.rod('Gelenkbolzen', steel, (x,y,-.024), (x,y,.024), .012, 10)
        api.rod('Sechskant', enamel, (x,y,.023), (x,y,.027), .0075, 6)

    for i,(start,end) in enumerate(((BASE,ELBOW),(ELBOW,HEAD))):
        a,b = Vector(start),Vector(end)
        along = b-a
        across = Vector((along.y,-along.x,0)).normalized()
        # The parallel links leave a real gap for the articulated shadow.
        for side in (-1,1):
            for depth in (-1,1):
                offset = across*(side*.0115) + api.Z*(depth*.012)
                # An exposed row halfway along each rail prevents the
                # recessed joint contact from shading its entire length.
                points = [p+offset+across*u+api.Z*v
                          for p in (a+along.normalized()*.014, (a+b)/2, b-along.normalized()*.014)
                          for u,v in ((-.004,-.0035),(.004,-.0035),(.004,.0035),(-.004,.0035))]
                api.part('Parallellenker', enamel, points,
                         api.bridge(4,3)+[(0,1,2,3),(8,9,10,11)])
        pull = across*(.0115 if i else -.0115)
        first = a+along*.16-pull
        last = a+along*.60+pull
        for p in (first,last):
            api.rod('Federstift', steel, p-api.Z*.016, p+api.Z*.027, .004, 6)
        spring(api, steel, first+api.Z*.022, last+api.Z*.022)

    api.beam('Neigekopf', steel, HEAD, SOCKET+AXIS*.012, .023,.020)
    api.lathe('Druckschalter', steel, SOCKET, AXIS, [
        (-.03375,.010), (-.025,.010), (-.022,.017), (.003,.017)
    ], 10)
    reflector(api, enamel, ivory)
    api.rod('Fassung', steel, SOCKET+AXIS*.031, SOCKET+AXIS*.073, .021, 12)
    api.lathe('Mattglasbirne', ivory, SOCKET, AXIS, [
        (.070,.016), (.086,.017), (.102,.026), (.115,.028),
        (.128,.025), (.139,.015), (.143,.005)
    ], 12)


def spring(api, steel, start, end):
    # Seven turns of wire between the two retaining pins, open to the light.
    direction = (end-start).normalized()
    normal = direction.cross(api.Z)
    path = [start]
    for j in range(43):
        angle = j*tau/6
        path.append(start.lerp(end,.075+.85*j/42)
                    + (normal*cos(angle)+api.Z*sin(angle))*.0057)
    path.append(end)
    points = []
    for j,p in enumerate(path):
        axis = (path[min(len(path)-1,j+1)]-path[max(0,j-1)]).normalized()
        radial = normal*cos((j-1)*tau/6)+api.Z*sin((j-1)*tau/6)
        tangent = axis.cross(radial).normalized()
        radial = tangent.cross(axis)
        for t in (0,tau/3,2*tau/3):
            points.append(p+(radial*cos(t)+tangent*sin(t))*.0016)
    count = len(points)
    api.part('Zugfeder',steel,points,
             api.bridge(3,len(path))+[(0,1,2),(count-3,count-2,count-1)], smooth=True)


def reflector(api, enamel, ivory):
    # The outer bell rolls over into an ivory liner. Opposite winding on
    # the return path leaves a hollow mouth with the unlit bulb inside.
    u,v = Vector((.64,.6,.48)),Vector((-.6,0,.8))
    def skin(name, mat, profile, inside):
        n = 20
        points = [SOCKET+AXIS*d+(u*cos(k*tau/n)+v*sin(k*tau/n))*radius
                  for d,radius in profile for k in range(n)]
        cap = tuple(range(len(points)-n,len(points))) if inside else tuple(reversed(range(n)))
        obj = api.part(name,mat,points,api.bridge(n,len(profile))+[cap],uv=[(.5,.5)]*len(points))
        for face in obj.data.polygons:
            face.use_smooth = len(face.vertices) == 4

    lip = (.150,.0915)
    skin('Schirm mit Bördelrand', enamel, [
        (0,.028), (.008,.035), (.030,.038), (.051,.055), (.084,.079),
        (.120,.091), (.141,.094), (.144,.095), (.150,.094), lip
    ], False)
    skin('Innenreflektor', ivory, [
        lip, (.145,.090), (.122,.088), (.085,.075), (.052,.051), (.033,.035)
    ], True)
