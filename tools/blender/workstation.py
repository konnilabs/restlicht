"""Desktop workstation in metres, origin on the desk, glass looking toward +Z."""

from math import cos, sin, tau
from mathutils import Vector

ANCHORS = {
    'tabletop': (0,0,0),
    'screen': (0,.342,-.08),
    'keyboard': (-.022,0,.258),
    'mouse': (.278,0,.259),
    'cable': (.179,0,-.291),
}
COLLISION = []  # Occupies only the existing tabletop.


def rounded(w, h, radius):
    """Twelve points around a rounded rectangle, reusable for concentric profiles."""
    for i, (sx, sy) in enumerate(((1,1), (-1,1), (-1,-1), (1,-1))):
        for j in range(3):
            a = (2*i+j)*tau/8
            yield (sx*(w/2-radius)+radius*cos(a), sy*(h/2-radius)+radius*sin(a))


def display_unit(api, case, alloy, glass, led):
    # Four degrees of tilt. All details use the same local datum on the display.
    angle = -.07
    def pos(x, y, z):
        return (x, .342+y*cos(angle)-z*sin(angle), -.08+y*sin(angle)+z*cos(angle))

    def trim(name, mat, x, y, z, w, h, d, radius=0):
        api.box(name, mat, pos(x,y,z), (w,h,d), radius, angle)

    # A thin front lip returns over the edge of the glass. The rear moulding
    # steps down towards the VESA plate instead of filling the entire depth.
    rings = [
        (.672,.378,.004, .000, .001), (.674,.380,.004, .000, .003),
        (.687,.400,.008,-.005, .003), (.691,.404,.010,-.005, .000),
        (.691,.404,.010,-.005,-.015), (.684,.397,.008,-.005,-.021),
        (.644,.357,.014,-.006,-.028), (.48,.254,.024,-.008,-.041),
        (.41,.201,.026,-.008,-.052),
    ]
    verts = [pos(x,y+dy,z) for w,h,r,dy,z in rings for x,y in rounded(w,h,r)]
    faces = api.bridge(12,len(rings))
    faces.append(tuple(range(len(verts)-12, len(verts))))
    # The bezel is open only at the front. Its return ends behind the glass.
    verts.extend(pos(x,y,-.004) for x,y in rounded(.672,.378,.004))
    faces.extend((i,(i+1)%12,len(verts)-12+(i+1)%12,len(verts)-12+i) for i in range(12))
    faces.append(tuple(range(len(verts)-12, len(verts))))
    api.part('Bildschirmgehäuse',case,verts,faces)
    trim('Entspiegeltes Glas',glass,0,0,-.001,.674,.38,.002,.0008)
    trim('Unterkante',alloy,0,-.203,.0025,.647,.0015,.002)
    trim('Betriebsanzeige',led,.307,-.196,.0035,.009,.0025,.0016,.0006)
    for i in range(5):
        h=.007-i*.0009
        trim('Lamellensignet',alloy,(i-2)*.0034,-.196,.0033,.0018,h,.001)

    for side in (-1,1):
        for i in range(9):
            trim('Lüftung',glass,side*(.08+i*.011),.062,-.052,.005,.033,.0015)
        trim('Anschlussleiste',glass,side*.124,-.082,-.052,.126,.024,.0025,.001)
    trim('Stromstecker',case,.091,-.082,-.061,.026,.018,.021,.002)
    # Back plate, rotating axle, brushed sleeves and a telescoping column.
    trim('Schwenkplatte',alloy,0,-.022,-.059,.124,.117,.017,.006)
    api.rod('Kippachse',case,(-.056,.315,-.167),(.056,.315,-.167),.026,16)
    for side in (-1,1):
        api.rod('Gelenkkappe',alloy,(side*.039,.315,-.167),(side*.053,.315,-.167),.028,16)
    api.box('Höhenschiene',alloy,(0,.251,-.166),(.059,.127,.026),.004)
    api.shell('Teleskopstütze',case,0,.082,
              [(.014,-.205),(.234,-.186),(.234,-.147),(.014,-.138)],.005)
    api.box('Führung',alloy,(0,.125,-.198),(.018,.193,.006),.001,.086)
    api.box('Standfuß',case,(0,.009,-.15),(.298,.018,.198),.008)
    api.box('Fußauflage',alloy,(0,.018,-.15),(.289,.005,.189),.002)


def keyboard(api, case, alloy, glass):
    cx,cz = -.022,.258
    # The bottom sits flat and the top slopes down toward the palm rest.
    def bed(x,z):
        return .0155-.055*(z-cz)
    api.shell('Tastaturschale',case,cx,.463,
              [(0,cz-.079),(.020,cz-.079),(.0115,cz+.079),(0,cz+.079)],.003)
    api.box('Tastenbett',glass,(cx,.015,cz),(.452,.003,.138),.001,.055)
    # All keycaps are tapered solids, grouped by row. One unit is 19 mm.
    pitch=.019
    left=cx-11.5*pitch
    def row(name, caps, z, mat=case):
        vertices,faces=[],[]
        for start,width in caps:
            x=left+(start+width/2)*pitch
            base=len(vertices)
            for h,inset in ((-.001,.0011),(.007,.0026)):
                for sx,sz in ((-1,-1),(1,-1),(1,1),(-1,1)):
                    px=x+sx*(width*pitch/2-inset)
                    pz=z+sz*(pitch/2-inset)
                    vertices.append((px,bed(px,pz)+h,pz))
            faces.extend(tuple(base+i for i in face) for face in
                         [(0,1,2,3),(4,5,6,7),*api.bridge(4,2)])
        api.part(name,mat,vertices,faces)

    row('Funktionstasten',[(i+.5*(1+i//4),1) for i in range(1,13)]
        +[(15.5+i,1) for i in range(3)],cz-.056)
    row('Escape',[(0,1)],cz-.056,alloy)
    alpha=[
        [1]*13+[2],
        [1.5]+[1]*12+[1.5],
        [1.75]+[1]*11+[2.25],
        [2.25]+[1]*10+[2.75],
        [1.25]*3+[6.25]+[1.25]*4,
    ]
    for j,widths in enumerate(alpha):
        z=cz-.031+j*pitch
        keys = [(sum(widths[:i]),w) for i,w in enumerate(widths)]
        nav = [[0,1,2],[0,1,2],[],[1],[0,1,2]][j]
        keys += [(15.5+i,1) for i in nav]
        keys += [(19+i,1) for i in range(4)] if j<4 else [(19,2),(21,1),(22,1)]
        row('Tastenreihe',keys,z)
    for i in range(3):
        api.box('Statusfenster',alloy,(left+(.5+i)*pitch+19*pitch,.0197,cz-.056),
                (.009,.001,.002))


def mouse(api, case, alloy, glass):
    cx,cz=.278,.259
    # Keep an asymmetric palm swell towards the user and a low nose.
    rings=[(-.058,.012,.014),(-.052,.026,.019),(-.034,.032,.026),
           (-.008,.031,.034),(.019,.034,.039),(.04,.03,.035),
           (.054,.021,.022),(.058,.011,.014)]
    outline=[(-.81,.0),(-1,.22),(-1,.47),(-.78,.79),(-.4,.95),(0,1),
             (.4,.95),(.78,.79),(1,.47),(1,.22),(.81,.0)]
    points=[(cx+u*w,.003+h*v,cz+z) for z,w,h in rings for u,v in outline]
    n,m = len(outline),len(rings)
    api.part('Mausschale',case,points,api.bridge(n,m)+[tuple(range(n)),tuple(range((m-1)*n,m*n))],
             smooth=True)
    api.box('Gleitplatte',glass,(cx,.002,cz),(.047,.004,.094),.0015)
    api.rod('Radmulde',glass,(cx-.007,.028,cz-.027),(cx+.007,.028,cz-.027),.011,12)
    api.rod('Mausrad',alloy,(cx-.004,.028,cz-.027),(cx+.004,.028,cz-.027),.013,16)
    api.shell('Tastentrennung',glass,cx,.0018,[(.018,cz-.053),(.023,cz-.052),
              (.03,cz-.034),(.038,cz-.008),(.026,cz-.009)],0)


def wiring(api, case, alloy, glass):
    # Transport a polygonal cross-section along each cubic, including the
    # horizontal portions which are laid directly on the desktop.
    def cord(name, start, curves, radius):
        path=[Vector(start)]
        for n,b,c,d in curves:
            a,b,c,d=path[-1],Vector(b),Vector(c),Vector(d)
            for i in range(1,n+1):
                t=i/n
                path.append(a*((1-t)**3)+3*b*((1-t)**2*t)+3*c*((1-t)*t*t)+d*(t**3))
        points=[]
        u=Vector((1,0,0))
        for i,p in enumerate(path):
            tangent=(path[min(i+1,len(path)-1)]-path[max(0,i-1)]).normalized()
            v=tangent.cross(u).normalized()
            u=v.cross(tangent)
            for j in range(6):
                angle=tau*j/6
                points.append(p+radius*(u*cos(angle)+v*sin(angle)))
        end=len(points)
        api.part(name,glass,points,api.bridge(6,len(path))+
                 [tuple(range(6)),tuple(range(end-6,end))],smooth=True)

    api.rod('Kabeldurchführung',alloy,(.179,0,-.291),(.179,.0038,-.291),.034,20)
    api.rod('Bürstendichtung',glass,(.179,.0036,-.291),(.179,.0045,-.291),.028,20)
    cord('Monitorleitung',(.091,.256,-.14),[
        (5,(.091,.256,-.203),(.112,.227,-.224),(.135,.156,-.24)),
        (5,(.161,.076,-.26),(.17,.067,-.291),(.17,.001,-.291))],.0042)
    api.box('Zugentlastung',case,(.111,.008,.179),(.011,.009,.014),.001)
    cord('Tastaturleitung',(.111,.008,.176),[
        (4,(.111,.004,.129),(.142,.0025,.097),(.151,.0025,.08)),
        (5,(.189,.0025,.011),(.211,.0025,-.112),(.207,.0025,-.185)),
        (4,(.205,.0025,-.233),(.193,.021,-.26),(.192,.003,-.286))],.0025)


def workstation(api):
    case=api.paint('StationCase','424d5b',.13,.53)
    alloy=api.paint('StationMetal','9aa9b6',.54,.41)
    glass=api.paint('StationGlass','101825',.07,.39)
    led=api.paint('StationLED','8de7ea',.02,.35,1.12)
    display_unit(api,case,alloy,glass,led)
    keyboard(api,case,alloy,glass)
    mouse(api,case,alloy,glass)
    wiring(api,case,alloy,glass)
