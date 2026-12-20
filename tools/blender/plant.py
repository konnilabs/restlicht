"""Two upright office plants. All geometry, including the leaves, is opaque and closed."""

from math import atan2, cos, pi, sin, tau
from random import Random

from mathutils import Vector


ANCHORS = {'floor': (0, 0, 0), 'soil': (0, .487, 0)}
Y = Vector((0, 1, 0))


def collision(api):
    return [api.box_collider((0, .26, 0), (.65, .52, .65))]


def radial(angle):
    return Vector((cos(angle), 0, sin(angle)))


def crease(mesh, sides, sharp):
    for edge in mesh.edges:
        a, b = edge.vertices
        if abs(a - b) == sides and a % sides in sharp:
            edge.use_edge_sharp = True


def sweep(api, name, mat, points, sides, sharp=()):
    """Close the ends of a varying profile, retaining creases along selected rails."""
    count = len(points)
    faces = api.bridge(sides, count // sides)
    faces.extend((tuple(range(sides)), tuple(range(count-sides, count))))
    mesh = api.part(name, mat, points, faces, smooth=True).data
    crease(mesh, sides, sharp)


def lamina(api, mat, points, n):
    # A thin twisted surface needs identical diagonals on its two sides.
    # Independent triangulation of the quads would let the underside break through.
    faces = []
    half = n//2
    for i in range(0, len(points)-n, n):
        for side in (-1, 1):
            for j in range(half):
                inner, outer = (j+1,j) if j < half//2 else (j,j+1)
                a, b = i + side*inner % n, i + side*outer % n
                faces.extend(((a,a+n,b+n), (a,b+n,b)))
    for i in (0, len(points)-n):
        faces.extend(((i,i+1,i+n-1), (i+half-1,i+half,i+half+1)))
        for j in range(1,half-1):
            a, b = i+j, i+n-j
            faces.extend(((a,a+1,b), (b,b-1,a+1)))
    mesh = api.part('Blattspreite', mat, points, faces).data
    for face in mesh.polygons:
        face.use_smooth = True
    crease(mesh, n, (0,half))


def planter(api, rng):
    clay = api.paint('PlantPot', 'c5c6bb', .05, .49)
    soil = api.paint('PlantSoil', '514336', 0, .97)
    origin = ANCHORS['floor']
    api.lathe('Untersetzer', clay, origin, Y, [
        (.000,.255),(.007,.274),(.043,.301),(.053,.302),
        (.057,.299),(.057,.289),(.021,.263)], 36)
    # The grooves fade towards the foot. A rolled lip caps their upper ends.
    points = []
    for h, r in [(.018,.218),(.036,.237),(.061,.24),(.078,.246),(.456,.308),(.47,.308)]:
        for i in range(72):
            radius = r - (.009 if i % 2 and .061 < h < .47 else 0)
            points.append(Y*h + radial(tau*i/72)*radius)
    sweep(api, 'Kannelierter Übertopf', clay, points, 72, range(1,72,2))
    api.lathe('Glasiertes Randprofil', clay, origin, Y, [
        (.453,.303),(.462,.316),(.471,.325),(.509,.325),(.52,.317),
        (.52,.298),(.51,.29),(.45,.288)], 40, True)
    api.lathe('Blumenerde', soil, origin, Y, [(.467,.294),(.481,.293),(.487,.132)], 32)
    for i in range(32):
        r = rng.uniform(.071,.274)
        p = radial(i*2.39996)*r + Y*(.488 - max(r-.132,0)*.038)
        u = radial(rng.uniform(0,tau))*rng.uniform(.008,.022)
        v = Y.cross(u)*rng.uniform(.52,1.05)
        h = Y*rng.uniform(.005,.011)
        api.part('Perlit' if i%7 == 0 else 'Erdkrume', clay if i%7 == 0 else soil,
                 [p+u,p+v,p-u,p-v,p+h,p-h*2],
                 [(j,(j+1)%4,k) for k in (4,5) for j in range(4)])


def blade(api, rng, mat, vein, base, angle, reach, rise, arch, width, broad):
    """Fold and roll each blade about a curved midrib, from petiole to tapered tip."""
    direction = radial(angle)
    across = Y.cross(direction)
    wave = rng.uniform(-.041,.041)
    roll = rng.uniform(-.7,.7)
    twist = rng.uniform(-.56,.56)
    count = 9 if broad else 8
    points, rib = [], []
    for i in range(count):
        t = i / (count-1)
        bend = 4*t*(1-t)
        center = base + direction*reach*(t + .07*bend) + across*(wave*bend) + Y*(rise*t + arch*bend)
        slope = 4 - 8*t
        tangent = (direction*reach*(1 + .07*slope) + across*(wave*slope) + Y*(rise + arch*slope)).normalized()
        normal = tangent.cross(across).normalized()
        bank = roll*t + twist*sin(pi*t)
        side = normal.cross(tangent)*cos(bank) + normal*sin(bank)
        up = tangent.cross(side)
        size = width * (.025 + .975*sin(pi*t)**.68 if broad else min(.21 + 4*t, 1 - .96*t**1.65))
        if i == 0:
            size = max(.005, size)
        thickness = .0011 + .0013*(1-t)
        fold = size*(.46 - .49*t + .08*sin(t*9 + angle))
        for sign in (-1,1):
            wing = side*(sign*size*(1 + .055*sin(t*11 + angle*sign)))
            edge = center + wing + up*(fold + sign*size*.07)
            if sign < 0:
                points.append(edge)
                if broad:
                    left = center + wing*.56 + up*(fold*.56 + size*.135)
                    points.append(left)
                points.append(center)
            else:
                if broad:
                    right = center + wing*.56 + up*(fold*.56 + size*.135)
                    points.append(right)
                points.append(edge)
        if broad:
            points.extend((right - up*thickness, center - up*thickness, left - up*thickness))
        else:
            points.append(center - up*thickness)
        # A triangular ridge emerges from the upper surface, tapering out near the tip.
        r = (.0026 if broad else .0035)*(1 - .94*t)
        center += tangent*(.003 if i == 0 else -.002 if i == count-1 else 0)
        rib.extend([center - side*r - up*.00045, center + up*r, center + side*r - up*.00045])
    n = 8 if broad else 4
    lamina(api, mat, points, n)
    sweep(api, 'Mittelrippe', vein, rib, 3)
    if broad:
        # Pairs of fine secondary veins fan out along the cambered shoulders.
        for i in range(2,6):
            p = points[8*i + 2]
            for sign in (-1,1):
                q = points[8*(i+1) + 2 + sign]
                v = (points[8*(i+1) + 2] - p).normalized()
                up = (q-p).cross(v).normalized()*(-sign)
                api.part('Seitenader', vein, [p-v*.0022-up*.00043, p+v*.0022-up*.00043, p+up*.002, q],
                         [(0,1,2),(0,1,3),(0,2,3),(1,2,3)])


def plant(api):
    """Short, spreading rosette for the wall below the copy-room number."""
    rng = Random(2117)
    planter(api, rng)
    leaf = api.paint('PlantLeaf', '387655', 0, .43)
    shoot = api.paint('PlantShoot', '61994e', 0, .48)
    vein = api.paint('PlantVein', '9db569', 0, .58)
    # The outer petioles bend away from the core. Fresh growth stays upright.
    for i in range(19):
        t = i/18
        angle = i*2.39996 + rng.uniform(-.16,.16)
        d = radial(angle)
        root = d*(.088 - .065*t) + Y*.472
        base = d*(.148 - .119*t) + Y*(.652 + .241*t + rng.uniform(-.039,.039))
        points = []
        for j in range(4):
            u = j/3
            p = root.lerp(base,u) - d*(.033*u*(1-u))
            points.extend(p + radial(tau*k/5)*(.009 - u*.0047) for k in range(5))
        sweep(api, 'Blattstiel', shoot, points, 5)
        reach = .294 - base.dot(d) + rng.uniform(-.027,.017) - .125*t**5
        blade(api, rng, shoot if i in (3,7,10,14,17,18) else leaf, vein, base - Y*.003, angle,
              reach, -.068 + .39*t + rng.uniform(-.023,.022), .13 - .088*t,
              rng.uniform(.056,.076)*(1 - .62*t**6), True)


def plant_b(api):
    """Three unequal ringed canes with crowns of recurved, strap-like leaves."""
    rng = Random(505)
    planter(api, rng)
    leaf = api.paint('PlantLeaf', '2f6d46', 0, .42)
    shoot = api.paint('PlantShoot', '73a64f', 0, .48)
    vein = api.paint('PlantVein', 'a4ac60', 0, .62)
    taller = []
    for x,z,h,r,count,angle in [(-.058,-.064,1.216,.032,18,2.4),(.095,-.014,.997,.025,15,.2),
                                 (-.041,.106,.784,.020,12,1.8)]:
        p = Vector((x,0,z))
        profile = [(.464,r*1.25),(.561,r*1.04)]
        y = .603
        while y < h-.05:
            profile.extend(((y-.006,r),(y,r*1.07),(y+.006,r*.95)))
            y += rng.uniform(.063,.107)
        profile.extend(((h-.019,r*.86),(h,r*.78)))
        api.lathe('Stamm mit Blattnarben', vein, p, Y, profile, 10)
        api.rod('Knospe', shoot, p+Y*(h-.038), p+Y*(h+.029), r*.71, 8)
        for i in range(count):
            t = i/(count-1)
            a = angle + i*2.39996 + rng.uniform(-.18,.18)
            for other in taller:
                # Direct the new shoots around the neighbouring canes.
                delta = (a - atan2(other.z-z,other.x-x) + pi) % tau - pi
                clearance = .76 if len(taller) == 1 else .58
                if abs(delta) < clearance:
                    a += (clearance if delta > 0 else -clearance) - delta
            scale = .8 + .2*(h-.784)/.432
            # Intersect the ray from each off-centre cane with the canopy radius.
            along = p.dot(radial(a))
            radius = rng.uniform(.298,.378)
            reach = ((radius**2 - p.length_squared + along**2)**.5 - along)*(1 - .84*t**2)
            blade(api, rng, shoot if i > count-4 or i == 4 else leaf, vein,
                  p + Y*(h-.035 + .055*t), a, reach, scale*(-.144 + .458*t),
                  scale*(.156 - .13*t), rng.uniform(.029,.039)*scale, False)
        taller.append(p)
