"""Airport tandem seating with a shared charging console, dimensions in metres."""

from math import cos, sin, tau


def front(x, v, depth=0):
    """The socket plate tilts towards a seated passenger, normal (0, .6, .8)."""
    return (x, .652 + .8*v + .6*depth, -.131 - .6*v + .8*depth)


ANCHORS = {
    'floor': (0, 0, 0),
    'tray': (0, .5685, .126),
    'socketL': front(-.18, -.012),
    'socketR': front(.18, -.012),
}


def collision(api):
    return api.MODELS['bench'][2]


def chargebench(api):
    # The aluminium spine carries both the power feed and the table bracket.
    rail, steel, _, trim = api.bench((-.68, .68))
    api.box('Konsolenfuß', rail, (0, .43, -.01), (.264, .18, .089), .008)
    api.box('Aufnahme', trim, (0, .512, 0), (.42, .032, .31))
    api.box('Ablage', steel, (0, .541, .017), (.586, .044, .614), .015)
    api.box('Gummimatte', trim, (0, .565, .126), (.56, .006, .366), .002)

    # Recessed front, open for the two sockets. The rear casting and the
    # folded edge close the space between the plate and the back of the unit.
    api.shell('Gehäuse', rail, 0, .55, [
        (.559,-.09), (.718,-.20925), (.718,-.249),
        (.702,-.265), (.559,-.265)], .006)
    def rect(w, h):
        return [(-w,-h),(w,-h),(w,h),(-w,h)]

    trim_loops = [(.272, .095, -.026), (.277,.101,-.006),
                  (.271,.095,.001), (.261,.085,.001), (.26,.084,-.001)]
    api.part('Alurahmen', steel, [front(x,v,d) for w,h,d in trim_loops for x,v in rect(w,h)],
             api.bridge(4,len(trim_loops)))
    api.part('Blende hinten', trim, [front(x,v,-.021) for x,v in rect(.27,.094)], [(0,1,2,3)])

    # A single printed plate with real apertures. Each aperture fans into
    # four corners of its cell and shares the same continuous UV projection.
    points, faces, uv = [], [], []
    def add(x, v):
        points.append(front(x,v))
        uv.append(((512+1700*x)/1024, 1-(180-1700*v)/512))
        return len(points)-1

    def slot(left, right, hole):
        corners = [add(left,-.085),add(right,-.085),add(right,.085),add(left,.085)]
        rim = [add(x,v) for x,v in hole]
        step = len(hole)//4
        for i,k in enumerate(corners):
            j = i*step
            nxt = (i+1) % 4
            mid = j + step//2
            faces.append((k,corners[nxt],rim[mid]))
            for a in range(j,j+step):
                corner = k if a < mid else corners[nxt]
                faces.append((corner,rim[(a+1)%len(rim)],rim[a]))

    for side in [-1,1]:
        left, right = (-.261,-.124) if side < 0 else (.124,.261)
        x = .18 * side
        v = -.012
        angles = [tau*(i/16-3/8) for i in range(16)]
        ring = [(x+.024*cos(a),v+.024*sin(a)) for a in angles]
        slot(left, right, ring)
        profile = [(0,.026),(.002,.024),(.002,.021),(-.016,.021)]
        api.part('Steckdosenring', steel,
                 [front(x+r*cos(a),v+r*sin(a),d) for d,r in profile for a in angles],
                 api.bridge(16,len(profile)))
        # The bottom of each well has its own UV island for the pin holes.
        api.part('Steckdosentopf', rail, [front(x+.021*cos(a),v+.021*sin(a),-.016) for a in angles],
                 [tuple(range(16))], uv=[((240+60*cos(a))/1024,1-(430-60*sin(a))/512) for a in angles])
        for s in [-1,1]:
            api.box('Schutzkontakt', steel, front(x,v+s*.019,-.008), (.006,.003,.017), angle=-.643501109)
        api.rod('Sicherungsstift', steel, front(.242*side,0), front(.242*side,0,.0016), .0045, 10)
        for cx,w,h,lo,hi in [(.084,.008,.0038,.07,.124),(.056,.0055,.00245,0,.07)]:
            center = side*cx
            corners = rect(w,h) if w > .006 else [
                (-w+h,-h), (w-h,-h), (w,-.00075), (w,.00075),
                (w-h,h), (-w+h,h), (-w,.00075), (-w,-.00075)]
            aperture = [(center+a,v+b) for a,b in corners]
            slot(*sorted([side*lo,side*hi]), aperture)
            api.part('USB-Fassung', steel, [front(a,b,d) for d in [0,-.009] for a,b in aperture],
                     api.bridge(len(aperture),2))
            api.part('USB-Rand', steel,
                     [front(center+a*f,v+b*f,.0005) for f in (1,1.22) for a,b in corners],
                     api.bridge(len(aperture),2))
            api.box('USB-Kontakt', steel, front(center,v,-.006), (1.55*w,.001,.008), angle=-.643501109)
    api.part('Bedienfeld', rail, points, faces, uv=uv)
    pad = [(cos(j*tau/32), sin(j*tau/32)) for j in range(32)]
    api.part('Ladezone', rail, [(x*.058,.5685,.126-v*.058) for x,v in pad], [tuple(range(32))],
             uv=[((600+dx*64)/1024,1-(430-dy*64)/512) for dx,dy in pad])
