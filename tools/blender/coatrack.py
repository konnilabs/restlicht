"""Four cast double hooks on ash. A wool scarf hangs over the third crook."""

from math import cos, sin, tau
from mathutils import Vector

HOOKS = (-.36, -.12, .12, .36)
ANCHORS = {
    'wall': (0, 0, 0), 'rail': (0, .918, .015),
    **{f'hook{i}': (x, 1.064, .150) for i, x in enumerate(HOOKS, 1)},
    'scarf': (.12, .967, .094), 'hem': (.045, .044, .090),
}
COLLISION = []  # Projects less than the player radius from a solid wall.


def coatrack(api):
    ash = api.paint('CoatrackAsh', 'd4ab78', 0, .62)
    steel = api.paint('CoatrackSteel', 'b5bdc0', .67, .31)
    wool = api.paint('CoatrackWool', 'ad4325', 0, .97)
    for mat in (ash, steel, wool):
        mat.use_backface_culling = True

    rail = api.box('Eschenleiste', ash, (0,.918,.015), (1.04,.144,.03), .006)
    grain = rail.data.uv_layers.new(name='Screen')
    for loop in rail.data.loops:
        x, neg_z, y = rail.data.vertices[loop.vertex_index].co
        grain.data[loop.index].uv = (.5+.92*x+.5*neg_z, .5+5.25*(y-.918)-2*neg_z)

    def crook(x, title, path):
        # Variable-radius sections normal to the casting's centreline.
        points = []
        for j, (y,z,r) in enumerate(path):
            before, after = path[max(j-1,0)], path[min(j+1,len(path)-1)]
            up = Vector((0, before[1]-after[1], after[0]-before[0])).normalized()
            for k in range(8):
                t = k*tau/8
                points.append(Vector((x+r*cos(t),y,z))+up*(r*sin(t)))
        faces = api.bridge(8,len(path))
        faces.extend([tuple(range(8)),tuple(range(len(points)-8,len(points)))])
        api.part(title, steel, points, faces, smooth=True)

    for x in HOOKS:
        # Octagonal escutcheons with a rolled edge and two countersunk fixings.
        contour = [(-.011,-.051),(.011,-.051),(.022,-.038),(.022,.038),
                   (.011,.051),(-.011,.051),(-.022,.038),(-.022,-.038)]
        plate = [(x+u*s, .918+v*s, z) for z,s in ((.029,1),(.038,1),(.041,.90))
                 for u,v in contour]
        api.part('Gussplatte', steel, plate,
                 api.bridge(8,3) + [tuple(range(8)),tuple(range(16,24))])
        for y in (.882,.954):
            api.rod('Schraubenkopf', steel, (x,y,.040), (x,y,.043), .0055, 6)
        crook(x,'Mantelhaken',[
            (.910,.038,.014), (.938,.070,.011), (.963,.111,.008), (.981,.139,.008),
            (.997,.149,.008), (1.039,.150,.008), (1.049,.150,.012),
            (1.058,.150,.015), (1.071,.150,.015), (1.080,.150,.009),
        ])
        crook(x,'Taschenhaken',[
            (.913,.038,.012), (.894,.065,.009), (.882,.088,.008),
            (.884,.106,.007), (.898,.118,.007), (.907,.119,.012),
            (.916,.119,.012), (.923,.119,.007),
        ])
    scarf(api, wool)


def scarf(api, wool):
    # From the long hem, around the shaft and down to the shorter hem.
    # A row gives the middle, the crosswise vector and the pleat depth.
    # At the saddle the fabric turns through 90° to lie along the metal.
    rows = [
        ((.045,.044,.090), (.145, .014,-.014), .016),
        ((.048,.088,.088), (.144, .012,-.016), .016),
        ((.049,.208,.082), (.136, .008,-.020), .015),
        ((.047,.376,.078), (.132, .004,-.026), .015),
        ((.041,.576,.084), (.125,-.002,-.008), .016),
        ((.041,.744,.095), (.119,-.007, .019), .014),
        ((.047,.858,.098), (.095,-.005, .050), .012),
        ((.068,.930,.096), (.055, .004, .062), .009),
        ((.100,.958,.094), (.012, .030, .056), .004),
        (ANCHORS['scarf'], (0,    .033, .052), .002),
        ((.140,.958,.094),(-.010, .030, .053), .004),
        ((.166,.931,.093),(-.047, .010, .065), .009),
        ((.192,.863,.098),(-.091, .004, .052), .014),
        ((.200,.746,.104),(-.115,-.004, .022), .016),
        ((.201,.567,.111),(-.122,-.008,-.012), .017),
        ((.198,.396,.118),(-.128,-.012,-.028), .016),
        ((.193,.300,.118),(-.135,-.015,-.029), .016),
        ((.195,.258,.115),(-.139,-.016,-.025), .016),
    ]
    n, m = 11, len(rows)
    folded = []
    for j,(center, span, depth) in enumerate(rows):
        normal = Vector((0, max(0,1-abs(j-9)*.39), min(1,abs(j-9)*.38))).normalized()
        for k in range(n):
            u = k/(n-1)-.5
            ripple = sin(tau*2.15*u+j*.105)*.71 + sin(tau*3.35*u-j*.16)*.29
            p = Vector(center)+Vector(span)*u+normal*(depth*ripple)
            folded.append(p)

    points, uv, faces = [], [], []
    for side in (1,-1):
        for j in range(m):
            for k in range(n):
                p = j*n+k
                across = folded[p+(k<n-1)]-folded[p-(k>0)]
                along = folded[p+n*(j<m-1)]-folded[p-n*(j>0)]
                points.append(folded[p]+across.cross(along).normalized()*(side*.0025))
                # Both stripe patterns follow their own hem even where the scarf twists.
                base = rows[0 if j <= 9 else -1][0][1]
                uv.append((.02+.96*k/(n-1), 1-(rows[j][0][1]-base)))
    size = n*m
    for j in range(m-1):
        for k in range(n-1):
            p = j*n+k
            face = (p,p+1,p+1+n,p+n)
            faces.extend((face,tuple(v+size for v in reversed(face))))
    rim = [*range(n), *range(2*n-1,size,n), *range(size-2,size-n-1,-1), *range(size-2*n,0,-n)]
    skin = len(faces)
    faces.extend((b,a,a+size,b+size) for a,b in zip(rim,rim[1:]+rim[:1]))
    cloth = api.part('Wollschal', wool, points, faces, uv=uv)
    for f in cloth.data.polygons:
        f.use_smooth = f.index < skin

    # Individual small bundles give the two hems a broken silhouette.
    for row in (0,m-1):
        for k in range(n-1):
            start = folded[row*n+k].lerp(folded[row*n+k+1], .5)
            stop = start.copy()
            stop.y = (0 if row == 0 else .217) + .005*(1+sin(k*4+row))
            if k == 0 and row == 0:
                stop.y = 0
            stop.x += .005*sin(1.7*k)
            stop.z += .004*cos(2.1*k)
            tips = [(p.x+r*cos(t), p.y, p.z+r*sin(t))
                    for p,r in ((start,.0046),(stop,.0028)) for t in (0,tau/3,2*tau/3)]
            strand = api.part('Fransenbündel', wool, tips,
                              api.bridge(3,2)+[(0,1,2),(3,4,5)], smooth=True)
            swatch = strand.data.uv_layers.new(name='Screen')
            for loop in swatch.data:
                loop.uv = (.5,.98)
