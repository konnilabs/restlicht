"""Bound A4 notepad and retractable ballpoint. The seated reader is at +Z."""

from math import cos, sin, sqrt, tau

W, D, PAGE = .105, .1485, .013
ANGLE = -.34
RADIUS = .0055


def pen(u, h=0, v=0):
    """Pen axis, elevation and transverse offset. The barrel rests on the page."""
    return (-.004 + u*cos(ANGLE) - v*sin(ANGLE), PAGE + RADIUS + h,
            .029 + u*sin(ANGLE) + v*cos(ANGLE))


ANCHORS = {
    'tabletop': (0,0,0),
    'paper': (0,PAGE,0),
    'tip': pen(-.072),
    'button': pen(.072),
}
COLLISION = []  # Mounted on the existing desk.


def sheets(api, mat):
    def layer(name, points, faces, coords, folded=False):
        # The top 891 pixels of the print are the sheet. Reserve the strip
        # below for the fine layered texture of the cut edges.
        mesh = api.part(name, mat, points, faces).data
        texture = mesh.uv_layers.new(name='Papier')
        for face in mesh.polygons:
            # Only the two skins of the bend share normals. The thin edge
            # stays sharp. The sheet exposed underneath carries the same ruling.
            if folded:
                face.use_smooth = face.index < 20
            for index in face.loop_indices:
                p = mesh.loops[index].vertex_index
                u,v = coords[p]
                if not folded and face.normal.z > .99:
                    x,_,z = points[p]
                    u,v = .5+x/.21,445.5+z*3000
                texture.data[index].uv = (u,1-v/930)

    # Packets of sheets fan slightly towards the reader. Tiny changes of
    # setback between them break the silhouette of the three trimmed edges.
    points, uv = [], []
    rings = [(.0014,0,0),(.0042,0,0),(.0044,.0008,-.00015),
             (.006,.0006,.0001),(.0062,.0016,.0003),
             (.0094,.0014,.0001),(.00955,.0001,0),
             (.0103,.0001,.0002),(.01045,.001,.00055),
             (.01185,.0009,.00025),(.012,.00015,0),(.0128,.00015,0)]
    for y,offset,drift in rings:
        for x,z in [(-W,-D),(W,-D),(W,D),(-W,D)]:
            if z > 0:
                x = x*.994+drift
                z -= offset
            points.append((x,y,z))
            uv.append((.5+x/.21,895+min(1,(y-.0014)/.0114)*30))
    n = len(points)
    layer('Blattschnitt',points,[(0,1,2,3),tuple(range(n-4,n))]+api.bridge(4,len(rings)),uv)

    # Curl the right-hand corner along a diagonal cylindrical bend. Both
    # sides and the narrow edge are connected, including the pointed tip.
    fold, radius, turn = .041, .0035, 3.36
    points, uv, faces = [], [], []
    for side in range(2):
        t = side*.00036
        base = len(points)
        def point(x,y,z,a,b):
            points.append((x,y,z))
            uv.append((.5+a/.21,445.5+b*3000) if not side else (.5,928))
        point(-W,PAGE-t,-D,-W,-D)
        point(W,PAGE-t,-D,W,-D)
        point(-W,PAGE-t,D,-W,D)
        faces.append((base,base+1,base+3,base+4,base+2))
        for i in range(9):
            a = turn*i/8
            advance = radius*a/sqrt(2)
            move = (radius+t)*sin(a)/sqrt(2)
            y = PAGE+radius-(radius+t)*cos(a)
            if i:
                j = len(points)
                faces.append((j-2,j-1,j+1,j))
            point(W+move-advance,y,D-fold+move+advance,W,D-fold+2*advance)
            point(W-fold+move+advance,y,D+move-advance,W-fold+2*advance,D)
        rest = fold/sqrt(2)-radius*turn
        delta = (move + rest*cos(turn)/sqrt(2)) - fold/2
        j = len(points)
        point(W+delta,y+rest*sin(turn),D+delta,W,D)
        faces.append((j-2,j-1,j))
    edge = [0,1,*range(3,21,2),21,*range(20,3,-2),2]
    faces.extend((a,b,b+22,a+22) for a,b in zip(edge,edge[1:]+edge[:1]))
    layer('Deckblatt mit Eselsohr', points, faces, uv, folded=True)


def ballpoint(api, blue, metal):
    def barrel(name, mat, bands, n=12):
        points = [pen(u,r*cos(i*tau/n),r*sin(i*tau/n)) for u,r in bands for i in range(n)]
        caps = [tuple(range(n)),tuple(range(len(points)-n,len(points)))]
        api.part(name,mat,points,caps+api.bridge(n,len(bands)),smooth=True)

    # The grip ribs and the straight barrel have the same maximum radius.
    # Their lowest generatrices both meet the paper at 13 mm.
    barrel('Kugelschreibermine',metal,[(-.072,.00042),(-.071,.0009),(-.067,.0009)],8)
    barrel('Metallkonus',metal,[(-.068,.0014),(-.057,.0047),(-.0545,.0052)],12)
    grip = [(-.055,.0049),(-.053,.0055)]
    for i in range(5):
        x = -.051+.004*i
        grip.extend([(x,.0055),(x+.0007,.005),(x+.0015,.0055)])
    barrel('Geriffelte Griffzone',blue,grip+[(-.022,.0055),(-.021,.005)],10)
    barrel('Zierring',metal,[(-.0215,.0054),(-.0185,.0054)])
    barrel('Lackschaft',blue,[(-.019,.0053),(-.017,.0055),(.041,.0055),(.059,.0047)])
    barrel('Clipfassung',metal,[(.057,.005),(.061,.005),(.063,.0041)])
    barrel('Druckknopf',blue,[(.062,.0036),(.071,.0036),(.072,.0027)])

    # A bent spring clip with a rounded heel bearing against the lacquer.
    section = [(.06,.0038),(.061,.0074),(.058,.0082),(.022,.0077),
               (.019,.0066),(.02,.00535),(.023,.00535),(.025,.0066),
               (.0574,.007),(.0574,.0038)]
    n = len(section)
    points = [pen(u,h,s*(.0011+.021*u)) for s in (-1,1) for u,h in section]
    api.part('Federclip',metal,points,[tuple(range(n)),tuple(range(n,2*n))]+api.bridge(n,2))


def notepad(api):
    paper = api.paint('PadPage','fffcf4',.01,.84)
    board = api.paint('PadBoard','ab8253',.01,.82)
    blue = api.paint('PadPen','204f76',.09,.32)
    steel = api.paint('PadSteel','d5d9de',.52,.25)
    for mat in (paper,board,blue,steel):
        mat.use_backface_culling = True
    api.box('Graukarton',board,(0,.0008,0),(2*W,.0016,2*D),.0004)
    sheets(api,paper)
    api.shell('Leimrücken',blue,0,.2097,[
        (.0003,-.1489),(.013,-.1489),(.0138,-.1481),(.0138,-.137),
        (.0127,-.137),(.0127,-.147),(.0003,-.147)],0)
    ballpoint(api,blue,steel)
