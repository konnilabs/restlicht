"""Wall-mounted notice board. Local +Z faces the room, +Y points up."""

from math import cos, sin, tau

# Atlas and shadows in src/pinboard.ts use the same local centres and angles.
NOTICES = ((-.49, .185, -.045), (.21, .10, .106))
FELT = .036
ANCHORS = {
    'wall': (0, 0, 0),
    'felt': (0, 0, FELT),
    'left': (NOTICES[0][0], NOTICES[0][1], .038125),
    'right': (NOTICES[1][0], NOTICES[1][1], .038125),
}
COLLISION = []  # Shallow wall detail, well inside the player's radius.


def pinboard(api):
    metal = api.paint('PinboardMetal', 'c7d1d6', .32, .39)
    felt = api.paint('PinboardFelt', '647978', .01, .96)
    paper = api.paint('PinboardPaper', 'fff9eb', .01, .76)
    for mat in (metal, felt, paper):
        mat.use_backface_culling = True

    # Mitred aluminium around a recessed board. Two chamfers catch ceiling
    # reflections and a continuous narrow groove runs around the outer lip.
    section = [
        (.006, .002), (.002, .004), (.002, .039), (.004, .043), (.007, .045),
        (.010, .045), (.011, .043), (.013, .043), (.014, .045), (.025, .045),
        (.028, .042), (.028, .035), (.024, .031), (.024, .002),
    ]
    frame = [(sx*(.86-d), sy*(.46-d), z) for d,z in section
             for sx,sy in [(-1,-1), (1,-1), (1,1), (-1,1)]]
    api.part('Eloxiertes Hohlprofil', metal, frame, api.bridge(4, len(section), True))
    api.box('Trägerplatte', felt, (0,0,.017), (1.677,.877,.034), .001)
    api.part('Nadelfilz', felt, [
        (-.833,-.433,FELT), (.833,-.433,FELT), (.833,.433,FELT), (-.833,.433,FELT)
    ], [(0,1,2,3)], uv=[(0,0),(1,0),(1,1),(0,1)])

    for sx in (-1,1):
        for sy in (-1,1):
            x,y = .844*sx, .444*sy
            # The corner caps share the shaded selvage of the felt atlas.
            api.box('Eckschoner', felt, (x,y,.0255), (.032,.032,.047), .003)
            api.rod('Senkschraube', metal, (x,y,.0487), (x,y,.0505), .005, 10, .0006)
            api.box('Schraubenschlitz', felt, (x,y,.0506), (.006,.0014,.0005))

    # Two double-skinned A4 sheets curl away from the felt. A fine grid
    # towards the bottom preserves the silhouette of the lifting corners.
    for i, (x,y,angle) in enumerate(NOTICES):
        def place(u, v, depth):
            return (x+u*cos(angle)-v*sin(angle), y+u*sin(angle)+v*cos(angle), depth)

        cols = (0, .12, .5, .88, 1)
        rows = (0, .08, .3, .5, .7, .85, .95, 1)
        w,h = len(cols),len(rows)
        n = w*h
        points, pages, faces = [], [], []
        for back in (False,True):
            for v in rows:
                for u in cols:
                    curl = (u if i == 0 else 1-u)**3 * v**5
                    lift = .016*curl + .009*v**3 + .002*abs(u-.5)*sin(v*9)**2
                    points.append(place(.210*(u-.5), .297*(.5-v)+.002*curl,
                                        .037 + lift - back*.00045))
                    pages.append((.5,.5) if back else ((10+230*i+u*210)/460, 1-(8+v*297)/328))
        for j in range(h-1):
            for k in range(w-1):
                a = w*j+k
                face = (a, a+w, a+w+1, a+1)
                faces.extend((face,tuple(b+n for b in reversed(face))))
        edge = [*range(0,n,w), *range(n-w+1,n), *range(n-w-1,0,-w), *range(w-2,0,-1)]
        sides = len(faces)
        faces.extend((b,a,a+n,b+n) for a,b in zip(edge,edge[1:]+edge[:1]))
        obj = api.part('Hausmitteilung' if i == 0 else 'Raumbelegung', paper, points, faces, uv=pages)
        layer = obj.data.uv_layers.active
        for f in obj.data.polygons:
            if f.index < sides:
                f.use_smooth = True
            else:
                for j in f.loop_indices:
                    layer.data[j].uv = (.5,.5)

        # The lower flange pins through the sheet. Reserve a red swatch in
        # the margin of the paper atlas so both pins share the print draw.
        px,py,_ = place(0, .125, 0)
        api.rod('Stahlstift', metal, (px,py,.032), (px,py,.04), .001, 6)
        profile = [
            (.0369,.009),(.038,.0105),(.04,.0105),(.041,.009),(.042,.005),
            (.056,.004),(.058,.0075),(.060,.008),(.063,.007),(.065,.004)
        ]
        points = [(px+r*cos(tau*j/12), py+r*sin(tau*j/12), z)
                  for z,r in profile for j in range(12)]
        faces = api.bridge(12,len(profile))
        faces.extend((tuple(reversed(range(12))),tuple(range(len(points)-12,len(points)))))
        pin = api.part('Stecknadel', paper, points, faces, uv=[(.5,1-320/328)]*len(points))
        for f in pin.data.polygons:
            f.use_smooth = len(f.vertices) == 4
