"""Reinforced service case. The latches face +Z, all fittings stay inside the corner shoes."""

from math import cos, sin, tau

from mathutils import Vector


ANCHORS = {'floor': (0, 0, 0), 'lid': (0, 1.12, 0)}


def collision(api):
    return [api.box_collider((0, .56, 0), (1.12, 1.12, 1.12))]


def crate(api):
    box, rod, part, bridge = api.box, api.rod, api.part, api.bridge
    shell = api.paint('CrateShell', '8a9686', .13, .57)
    steel = api.paint('CrateSteel', 'c5cfd0', .43, .39)
    rubber = api.paint('CrateRubber', '202930', .03, .74)
    trim = api.paint('CrateTrim', '586e76', .27, .47)
    amber = api.paint('CrateAmber', 'f3a832', .1, .52)
    X, Y, Z = Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1))

    def slab(name, mat, y, height, size, bevel):
        box(name, mat, (0,y,0), (size,height,size), bevel)

    slab('Bodenwanne', trim, .09, .106, 1.044, .025)
    slab('Kofferwand', shell, .492, .766, .958, .034)
    slab('Unteres Spannband', steel, .151, .079, 1.056, .009)
    slab('Stoßleiste', trim, .199, .022, 1.035, .006)
    slab('Oberes Spannband', trim, .838, .082, 1.048, .012)
    slab('Aluminiumfalz', steel, .873, .026, 1.06, .005)
    slab('Deckeldichtung', rubber, .894, .02, 1.044, .003)
    slab('Deckelfalz', steel, .915, .025, 1.06, .005)
    slab('Deckelrahmen', trim, .955, .063, 1.048, .008)
    slab('Deckel', shell, 1.016, .129, 1.022, .024)

    # Folded metal corners and outer bumpers. The upper and lower pieces
    # stop on their own side of the gasket, leaving the lid free to open.
    def angle(name, mat, sx, sz, y, top, face, length, bevel):
        profile = [(length,face), (.521,face), (face,.521), (face,length),
                   (.456,length), (.456,.456), (length,.456)]
        n = len(profile)
        vertices = [(sx*x,h,sz*z) for h in (y,top) for x,z in profile]
        part(name, mat, vertices, bridge(n,2)+[tuple(range(n)),tuple(range(n,2*n))], bevel)

    for sx in (-1,1):
        for sz in (-1,1):
            angle('Eckprofil', trim, sx, sz, .092, .877, .539, .411, .006)
            angle('Stapelecke unten', steel, sx, sz, .046, .218, .558, .372, .009)
            angle('Stapelecke oben', steel, sx, sz, .949, 1.105, .558, .372, .009)
            box('Gummifuß', rubber, (sx*.454,.027,sz*.454), (.183,.054,.183), .012)
            box('Stapelpuffer', trim, (sx*.459,1.105,sz*.459), (.166,.03,.166), .008)
            for axis, side in ((X*sx,Z*sz),(Z*sz,X*sx)):
                for y in (.128,1.02):
                    p = side*.472 + Y*y
                    rod('Senkkopf', rubber, p+axis*.554, p+axis*.56, .014, 8)
                for y in (.3,.754):
                    p = side*.472 + Y*y
                    rod('Nietkopf', steel, p+axis*.537, p+axis*.545, .012, 8)

    # Pressed panels have a real 31 mm return around each handle recess.
    # Each contour is (half-width, half-height, corner radius, depth).
    for normal in (X, -X, Z, -Z):
        tangent = Y.cross(normal)

        def point(u, y, d):
            return tangent*u + Y*y + normal*d

        def block(name, mat, u, y, d, w, h, depth, bevel=0):
            size = (w,h,depth) if normal.z else (depth,h,w)
            box(name, mat, point(u,y,d), size, bevel)

        def surround(name, mat, profile):
            verts = []
            for w,h,r,d in profile:
                for i,(sx,sy) in enumerate(((1,1),(-1,1),(-1,-1),(1,-1))):
                    for j in range(4):
                        a = (i+j/3)*tau/4
                        verts.append(point(sx*(w-r)+r*cos(a), .503+sy*(h-r)+r*sin(a), d))
            part(name, mat, verts, bridge(16,len(profile),True))

        surround('Formwand', shell, [(.445,.314,.041,.472),(.436,.308,.038,.499),
                 (.417,.293,.034,.51),(.164,.085,.029,.51),(.144,.065,.018,.476)])
        surround('Griffrahmen', trim, [(.205,.118,.027,.508),(.197,.11,.025,.521),
                 (.16,.082,.021,.521),(.139,.063,.016,.478)])
        block('Griffmulde', rubber, 0,.503,.479,.302,.141,.008,.003)
        for s in (-1,1):
            for y in (.435,.571):
                rod('Niete', steel, point(s*.17,y,.518), point(s*.17,y,.525), .008, 8)
            block('Grifflager', steel, s*.104,.54,.508,.048,.045,.054,.006)
            block('Griffbügel', steel, s*.104,.501,.522,.023,.091,.022,.005)
            block('Versteifung', shell, s*.295,.466,.517,.069,.397,.036,.012)
        rod('Tragebügel', steel, point(-.111,.465,.52), point(.111,.465,.52), .012, 12)
        rod('Gummigriff', rubber, point(-.082,.465,.52), point(.082,.465,.52), .019, 14, .004)
        block('Reflektorleiste', trim, 0,.726,.514,.258,.054,.018,.006)
        for u in (-.08,0,.08):
            block('Sicherheitsmarke', amber, u,.726,.524,.071,.032,.005,.002)

    for x in (-.295,.295):
        # Two over-centre toggle latches at the front. Each has a hinged
        # lever and a wire bail reaching up to the catch on the lid.
        box('Spannplatte', trim, (x,.794,.532), (.136,.178,.018), .006)
        box('Gegenhalter', steel, (x,.958,.535), (.131,.055,.029), .007)
        box('Verschlusshebel', steel, (x,.785,.547), (.073,.13,.021), .008)
        box('Sicherungsriegel', amber, (x,.754,.557), (.054,.028,.006), .002)
        for side in (-1,1):
            dx = x+side*.048
            rod('Spannbügel', steel, (dx,.826,.55), (dx,.954,.55), .007, 10)
            rod('Blindniet', rubber, (dx,.967,.548), (dx,.967,.553), .008, 8)
        for y in (.826,.945):
            rod('Spannachse', trim, (x-.058,y,.55), (x+.058,y,.55), .01, 12)
        # Rear hinge leaves and knuckles around a shared pin.
        for y in (.839,.949):
            box('Scharnierlasche', steel, (x,y,-.531), (.194,.097,.015), .004)
            for dx in (-.065,.065):
                rod('Blindniet', rubber, (x+dx,y,-.535), (x+dx,y,-.544), .011, 8)
        rod('Scharnierstift', steel, (x-.114,.894,-.539), (x+.114,.894,-.539), .011, 12)
        for dx in (-.069,0,.069):
            rod('Scharnierrolle', trim, (x+dx-.032,.894,-.539), (x+dx+.032,.894,-.539), .02, 12)
        box('Stapelschiene', trim, (x,1.09,0), (.086,.044,.931), .014)
        box('Kanteneinlage', steel, (x,1.109,0), (.043,.012,.859), .005)
    for z in (-.26,-.13,0,.13,.26):
        box('Deckelsicke', shell, (0,1.079,z), (.402,.039,.058), .014)
