"""Two lidded archive boxes, in cabinet-local coordinates with the labels facing +Z."""

from math import cos, sin, pi

# Centre X/Z, lid width/height/depth and label centre height. Both sit on Y = 0.
CARTONS = ((-.24, 0, .44, .325, .44, .094), (.24, -.025, .42, .27, .38, .077))
ANCHORS = {'base': (0, 0, 0)}
for side, (x, z, w, h, d, y) in zip(('left', 'right'), CARTONS):
    ANCHORS[side + 'Grip'] = (x, round(h-.108, 5), round(z+d/2-.006, 5))
    ANCHORS[side + 'Label'] = (x, y, round(z+d/2-.004, 5))
COLLISION = []  # Supported by the full-height cabinet collider.


def archivebox(api):
    kraft = api.paint('ArchiveKraft', 'be935f', 0, .94)
    blue = api.paint('ArchiveBlue', '8399a2', 0, .91)
    paper = api.paint('ArchivePrint', 'fff9ed', 0, .82)
    for mat in (kraft, blue, paper):
        mat.use_backface_culling = True

    for i, (cx, cz, width, h, depth, label_y) in enumerate(CARTONS):
        board = (kraft, blue)[i]
        a, b = width/2-.006, depth/2-.006
        grip, shoulder = h-.108, h-.048

        def unwrap(obj, lid=False, inside=False):
            # One grain map per stock. The score lines and lid shadow in
            # src/archivebox.ts follow the outer faces, not a world axis.
            mesh = obj.data
            layer = mesh.uv_layers.new(name='Screen')
            for face in mesh.polygons:
                nx, ny, nz = map(abs, face.normal)
                # No light enters a shut lid. The dark swatch on the
                # left of the sheet only covers inward-facing surfaces.
                inward = (inside or (lid and face.normal.z < -.9) or
                          (nx > .9 and (face.center.x-cx)*face.normal.x < 0 and not lid) or
                          (ny > .9 and (face.center.y+cz)*face.normal.y < 0 and not lid))
                for j in face.loop_indices:
                    x, neg_z, y = mesh.vertices[mesh.loops[j].vertex_index].co
                    if inward:
                        layer.data[j].uv = (.012,.5)
                        continue
                    u = (x-cx)/a if nx <= ny or nz > nx else (-neg_z-cz)/b
                    if nz > max(nx, ny):
                        v = .48 + .28*(-neg_z-cz)/b
                    elif lid:
                        v = .04 + .09*(h-y)/.048
                    else:
                        v = .18 + .79*(1-y/shoulder)
                    layer.data[j].uv = (.5+.465*u, 1-v)

        # The lid wraps around the top of the case. Its eight-sided plan
        # and two rolled edges keep the highlights narrow at grazing angles.
        points = []
        for y, inset in ((shoulder, .0018), (shoulder+.002, 0), (h-.0035, 0), (h, .0035)):
            u, v = width/2-inset, depth/2-.002-inset
            r = .006 - inset/2
            outline = [(-u+r,-v), (u-r,-v), (u,-v+r), (u,v-r),
                       (u-r,v), (-u+r,v), (-u,v-r), (-u,-v+r)]
            points.extend((cx+x, y, cz+z) for x,z in outline)
        faces = api.bridge(8, 4) + [tuple(range(8)), tuple(reversed(range(24,32)))]
        unwrap(api.part('Stülpdeckel', board, points, faces), True)

        unwrap(api.box('Faltboden', board, (cx,.003,cz), (2*a-.012,.006,2*b-.012)), inside=True)
        for sign in (-1, 1):
            unwrap(api.box('Seitenwand', board, (cx+sign*(a-.003),shoulder/2,cz),
                           (.006,shoulder,2*b-.012), .0015))

            # A closed, 6 mm thick end wall with a through-cut capsule.
            # The rounded cut edge rolls inward over the first 1.5 mm.
            def face(x, y, offset=0):
                return cx+sign*x, y, cz+sign*(b+offset)

            rim = [(s*a, shoulder*(step if s == 1 else 6-step)/6)
                   for s in (1, -1) for step in range(7)]
            points = [face(x,y) for x,y in rim]
            for r, offset in ((.0195,0), (.018,-.0015), (.018,-.006)):
                for s in (1,-1):
                    for step in range(7):
                        theta = pi * (step/6-.5)
                        points.append(face(s*(.055+r*cos(theta)), grip+s*r*sin(theta), offset))
            points.extend(face(x,y,-.006) for x,y in rim)
            unwrap(api.part('Griffstanzung', board, points, api.bridge(len(rim),5,True)))

            # The tongue is pushed in under the lid. A recessed folder
            # divider interrupts the line of sight between the two openings.
            unwrap(api.box('Grifflasche', board, face(0,grip+.023,-.019),
                           (.108,.003,.031), .32*sign), inside=True)
            for s in (-1,1):
                # Folded corner tabs with a diagonal cut on the lid skirt.
                outline = [(0,.001), (.025,.001), (.041,.044), (0,.044)]
                tab = [face(s*(a+.0005-u), shoulder+v, offset)
                       for offset in (.003,.006) for u,v in outline]
                sides = api.bridge(4,2) + [(3,2,1,0),(4,5,6,7)]
                unwrap(api.part('Deckellasche', board, tab, sides), True)

        divider = api.box('Trennmappe', paper, (cx,shoulder/2,cz), (2*a-.018,shoulder-.014,.006))
        layer = divider.data.uv_layers.new(name='Screen')
        for loop in layer.data:
            loop.uv = (.5,.0625)

        # Printed labels stand 2 mm proud. One lower corner curls away
        # from the cardboard and has an unprinted, ivory reverse.
        cols, rows = (0, .5, .82, .94, 1), (0, .5, .78, 1)
        n = len(cols)*len(rows)
        points, pages, faces = [], [], []
        for back in (False,True):
            for v in rows:
                for u in cols:
                    curl = (u*v)**6 if not i else 0
                    points.append((cx+(u-.5)*.255-.001*curl, label_y+(.5-v)*.082+.0015*curl,
                                   cz+b+.002+.003*curl-.0004*back))
                    pages.append((.5,.15) if back else ((32+704*u)/768, 1-(10+228*i+210*v)/512))
        m = len(cols)
        for j in range(len(rows)-1):
            for k in range(m-1):
                a0 = j*m+k
                quad = (a0,a0+m,a0+m+1,a0+1)
                faces.extend((quad, tuple(p+n for p in reversed(quad))))
        edge = [*range(0,n,m), *range(n-m+1,n), *range(n-m-1,0,-m), *range(m-2,0,-1)]
        sides = len(faces)
        faces.extend((b0,a0,a0+n,b0+n) for a0,b0 in zip(edge, edge[1:]+edge[:1]))
        obj = api.part('Registeretikett', paper, points, faces, uv=pages)
        layer = obj.data.uv_layers.active
        for f in obj.data.polygons:
            if f.index >= sides:
                for j in f.loop_indices:
                    layer.data[j].uv = (.5,.15)
