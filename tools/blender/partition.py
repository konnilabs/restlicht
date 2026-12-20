"""Frame for a pair of fabric desk screens. The aisle is on local +Z."""

from math import cos, sin, tau

from mathutils import Vector


ANCHORS = {
    'floor': (0, 0, 0),
    'top': (0, 1.4, 0),
    'left': (-1.708, .79, -.099),
    'center': (0, .79, -.099),
    'right': (1.708, .79, -.099),
}
COLLISION = []  # Mounted on the existing double desk.


def partition(api):
    paint, box, rod = api.paint, api.box, api.rod
    aluminium = paint('PartitionFrame', 'c5d3dc', .28, .38)
    alloy = paint('PartitionFit', '8299a9', .24, .45)
    rubber = paint('PartitionGrip', '303e49', .02, .72)
    for mat in (aluminium, alloy, rubber):
        mat.use_backface_culling = True

    def profile(name, mat, sections, contour, vertical=False):
        # Intermediate rings near the joints keep the contact bake from
        # interpolating a dark fastening across an entire length of extrusion.
        points = [(a,d,b) if vertical else (d,a,b) for d in sections for a,b in contour]
        n = len(contour)
        faces = [tuple(range(n)), tuple(range(len(points)-n, len(points)))]
        api.part(name, mat, points, faces + api.bridge(n,len(sections)))

    def socket(p, axis):
        # A chamfered head returns through a six-sided socket to a dark seat.
        p = Vector(p)
        u = axis.orthogonal().normalized()
        v = axis.cross(u)
        points = [p + axis*h + (u*cos(tau*i/n) + v*sin(tau*i/n))*r
                  for n,h,r in [(12,-.001,.0075),(12,.0015,.0063),
                                (6,.0015,.0031),(6,-.001,.0031)] for i in range(n)]
        faces = api.bridge(12,2) + [tuple(24+j for j in face) for face in api.bridge(6,2)]
        for outside, inside in [(0,30),(12,24)]:
            for i in range(6):
                a,b,c = [outside+(2*i+j)%12 for j in range(3)]
                faces.append((a,b,c,inside+(i+1)%6,inside+i))
        api.part('Innensechskantschraube', aluminium, points, faces)
        rod('Schraubensitz', rubber, p-axis*.0024, p+axis*.0003, .004, 6)

    # A two-piece anodised top rail with a recessed accessory groove.
    for sign in (-1,1):
        run = [sign*x for x in (.012,.097,1.614,1.707)]
        profile('Abschlussprofil', aluminium, run, [
            (1.355,-.039),(1.359,-.045),(1.386,-.045),(1.392,-.043),
            (1.396,-.038),(1.397,-.032),(1.397,-.009),(1.395,-.007),
            (1.389,-.007),(1.389,.007),(1.395,.007),(1.397,.009),
            (1.397,.032),(1.396,.038),(1.392,.043),(1.386,.045),
            (1.359,.045),(1.355,.039)])
        box('Nutenband', rubber, (sign*.852,1.391,0), (1.69,.005,.012))
        # The lower channel frames the existing fabric on the aisle side.
        profile('Sockelschiene', alloy, run, [
            (.132,.03),(.132,.043),(.136,.047),(.149,.047),
            (.152,.044),(.156,.044),(.159,.047),(.199,.047),
            (.204,.042),(.204,.03)])
        box('Sockelkeder', rubber, (sign*.852,.154,.044), (1.689,.005,.002))
    box('Dichtlippe', rubber, (0,1.346,0), (3.41,.026,.085))

    def post(x, half):
        # Fluted rails on the outside edges, with a slimmer central mullion.
        cross = [(-half+.006,-.046),(half-.006,-.046),(half-.002,-.044),
                 (half,-.04),(half,.04),(half-.002,.044),(half-.006,.046),
                 (-half+.006,.046),(-half+.002,.044),(-half,.04),
                 (-half,-.04),(-half+.002,-.044)]
        profile('Stehprofil', aluminium, [.012,.213,.608,.676,.832,.918,1.366],
                [(x+u,z) for u,z in cross], True)
        box('Gleitfuß', rubber, (x,.011,0), (2*half+.004,.022,.096), .004)
        if x:
            side = 1 if x > 0 else -1
            box('Einfassung', rubber, (side*1.692,.762,.04), (.017,1.186,.004))
            box('Längsnut', rubber, (side*1.74,.684,.003), (.003,1.338,.014))
            box('Endkappe', alloy, (side*1.72,1.373,0), (.05,.054,.099), .012)
            box('Trennfuge', rubber, (side*1.695,1.376,0), (.008,.044,.094), .003)
        else:
            box('Verbindungsstück', alloy, (0,1.376,0), (.042,.048,.097), .006)
            box('Einfassung', rubber, (0,.762,.04), (.046,1.186,.004))
            box('Stoßdichtung', rubber, (0,.758,.046), (.006,1.213,.002))

    def clamp(x):
        # Rubber pads land on the 790 mm worktop and under the 696.5 mm
        # apron. The heel of the casting clears the monitor cable run.
        box('Klemmschelle', alloy, (x,.75,0), (.068,.158,.096), .005)
        api.shell('Klemmbacken', aluminium, x, .054, [
            (.667,-.043),(.667,-.122),(.671,-.129),(.682,-.129),
            (.685,-.123),(.685,-.057),(.695,-.044),(.782,-.044),
            (.795,-.057),(.795,-.137),(.799,-.1405),(.808,-.1405),
            (.813,-.135),(.813,-.076),(.825,-.055),(.825,-.039),
            (.675,-.039)], 0)
        box('Plattenschoner', rubber, (x,.793,-.099), (.05,.006,.071))
        rod('Druckschraube', alloy, (x,.66,-.099), (x,.695,-.099), .007, 6)
        rod('Druckteller', rubber, (x,.691,-.099), (x,.6965,-.099), .015, 8)
        rod('Sechskantmutter', alloy, (x,.658,-.099), (x,.669,-.099), .012, 6)
        for y in (.703,.797):
            socket((x,y,.048), api.Z)
        if x:
            side = 1 if x > 0 else -1
            socket((side*1.742,.757,.008), api.X*side)

    for side, name in [(-1,'left'),(0,'center'),(1,'right')]:
        post(side*1.715,.025 if side else .018)
        clamp(ANCHORS[name][0])
