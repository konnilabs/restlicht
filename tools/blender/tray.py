"""Twin wall-mounted landscape A4 pockets, viewed from local +Z."""

from math import cos, pi, sin


ANCHORS = {
    'wall': (0, 0, 0),
    'left': (-.178, -.101, .167),
    'right': (.178, -.101, .167),
}
COLLISION = []  # The entire rack sits within the clearance to the wall.


def tray(api):
    paint, box, rod, part, shell = api.paint, api.box, api.rod, api.part, api.shell
    body = paint('TrayBody', '778b98', .14, .51)
    steel = paint('TraySteel', 'ccdadf', .36, .34)
    paper = paint('TrayPaper', 'fff9e9', 0, .87)
    ink = paint('TrayInk', '253646', .02, .78)
    index = paint('TrayIndex', 'dda759', .02, .71)
    for mat in (body, steel, paper, ink, index):
        mat.use_backface_culling = True

    def plate(name, mat, outline, z, depth, bevel=0):
        points = [(x,y,d) for d in (z,z+depth) for x,y in outline]
        n = len(outline)
        part(name, mat, points, [tuple(range(n)), tuple(range(n,2*n))] + api.bridge(n,2), bevel)

    # Countersunk mounting screws and a folded return on the back of the rack.
    box('Wandblech', body, (0,0,.005), (.74,.30,.01), .004)
    box('Oberer Falz', steel, (0,.145,.011), (.727,.008,.01), .002)
    for x in (-.332,0,.332):
        rod('Unterlegscheibe', ink, (x,.123,.009), (x,.123,.012), .008, 12)
        rod('Senkbolzen', steel, (x,.123,.011), (x,.123,.015), .006, 12, .001)
        box('Schlitz', ink, (x,.123,.015), (.008,.0014,.0008))
    box('Bodenblech', body, (0,-.132,.083), (.716,.012,.157), .003)
    box('Unterer Falz', steel, (0,-.135,.153), (.712,.009,.017), .002)
    for x in (-.356,0,.356):
        shell('Trennsteg', body, x, .009, [
            (-.136,.008),(.111,.008),(.111,.028),(.104,.043),
            (.045,.116),(.032,.15),(.022,.16),(-.132,.16)], .002)

    def pocket(x):
        shell('Geneigte Rückenstütze', steel, x, .332, [
            (-.129,.102),(-.129,.111),(.078,.021),(.078,.009),
            (.068,.009),(.068,.016)], .002)
        # A broad round finger cut-out allows a thin stack to be lifted out.
        edge = [(-.175,.012),(-.169,.021),(-.105,.021),(-.092,.015)]
        edge += [(-.085*cos(i*pi/12),.01-.073*sin(i*pi/12)) for i in range(13)]
        edge += [(.092,.015),(.105,.021),(.169,.021),(.175,.012)]
        outline = [(x-.175,-.136)] + [(x+u,y) for u,y in edge] + [(x+.175,-.136)]
        plate('Fachblende', body, outline, .153, .007, .0017)
        for side in (-1,1):
            box('Kantenschutz', steel, (x+side*.137,.019,.157), (.065,.007,.01), .002)
            for y in (-.108,-.004):
                u = x + side*.158
                rod('Blindniet', steel, (u,y,.159), (u,y,.162), .004, 8)
        box('Beschriftungsrahmen', steel, (x,-.101,.161), (.176,.054,.008), .002)
        box('Einleger', ink, (x,-.101,.165), (.166,.045,.004), .001)
        for side in (-1,1):
            box('Einschubkante', steel, (x,-.101+side*.023,.166), (.171,.005,.008), .001)

    for x in (-.178,.178):
        pocket(x)

    def sheet(name, mat, x, width, height, start, depth, flex=0, skew=0, tab=False):
        # A crosswise sweep gives the exposed edges a gentle bow. The back
        # and front share their bends, including the upturned outer corner.
        points = []
        for i in range(13):
            u = 2*i/12 - 1
            rise = height + skew*u + (.018 if tab and 8 <= i <= 10 else 0)
            bow = flex*(.36*(1-u*u) + max(0,u)**5)
            for y,z in [(-.127,start),(-.127,start+depth),
                        (rise,start+depth+bow),(rise,start+bow)]:
                points.append((x+u*width/2,y,z-.435*(y+.127)))
        mesh = part(name, mat, points, [(0,1,2,3),(48,49,50,51)] + api.bridge(4,13), smooth=True).data
        for edge in mesh.edges:
            a,b = edge.vertices
            if abs(a-b) == 4:
                edge.use_edge_sharp = True
        return points

    # Slightly offset groups of sheets and the curled uppermost original.
    sheet('Vorlagenstapel', paper, -.179,.297,.067,.111,.008,.001)
    sheet('Zwischenblatt', index, -.176,.302,.070,.1185,.001,.001)
    sheet('Lose Vorlagen', paper, -.181,.297,.065,.1192,.003,.003,-.002)
    cover = sheet('Deckblatt', paper, -.178,.297,.068,.122,.0008,.016,.004)
    # The right-hand tray contains fewer copies in a tabbed buff sleeve.
    sheet('Umschlag', index, .178,.313,.076,.111,.0018)
    sheet('Kopien', paper, .175,.297,.066,.1125,.005,.002,.001)
    sheet('Lose Kopie', paper, .181,.297,.063,.1172,.0008,.008,-.002)
    sheet('Mappendeckel', index, .178,.313,.006,.1184,.0016,.009,tab=True)

    def mark(mat, x0, x1, center, width):
        # Follow the same cross-sections as the original, so the ruled lines
        # stay on the curved paper even when seen from a very shallow angle.
        points = []
        for i in [x0, *[j for j in range(13) if x0 < j < x1], x1]:
            j = int(i)
            a, b = [api.Vector(cover[k*4+1]).lerp(cover[k*4+2], .5+center/.195) for k in (j,j+1)]
            p = a.lerp(b, i-j)
            for h,z in [(-.5,-.0005),(-.5,.00045),(.5,.00045),(.5,-.0005)]:
                points.append((p.x,p.y+h*width,p.z+z-.415*h*width))
        n = len(points)
        part('Formulardruck', mat, points,
             [tuple(range(4)),tuple(range(n-4,n))] + api.bridge(4,n//4))

    mark(index, .85,1.35,.078,.013)
    mark(ink, 1.55,3.8,.078,.006)
    mark(ink, 8.6,10.5,.078,.003)
    mark(body, .85,10.5,.063,.0017)
    for row in range(3):
        y = .044 - .022*row
        mark(body, 3.2,3.54,y,.008)
        mark(ink, 3.82,5.06,y,.0028)
        mark(body, 5.32,8.48,y-.003,.0015)
