"""RESTLICHT. A portal light curtain with a radiused reveal and recessed fins.

Game axes in metres. +Z faces the player. The threshold is the trigger plane.
The entire curtain is set back at least 180 mm from that plane, so the camera
never enters the luminous geometry while crossing at a grazing angle.
"""

from math import cos, sin, tau

ANCHORS = {
    'threshold': (0, 0, 0),
    'light': (0, 1.21, -.18),
    'status': (0, 2.56, .142),
    'left': (-1.305, 0, 0), 'right': (1.305, 0, 0),
    'revealL': (-1.21, 1.21, 0), 'revealR': (1.21, 1.21, 0),
}


def collision(api):
    return [api.box_collider((s*1.305,1.37,-.05), (.19,2.74,.4)) for s in (-1,1)]


def exit(api):
    box, rod, paint = api.box, api.rod, api.paint
    frame = paint('ExitFrame', '40535c', .27, .47)
    trim = paint('ExitTrim', 'bccbc9', .44, .29)
    seal = paint('ExitSeal', '14212a', .04, .69)
    anodised = paint('ExitAlloy', '7b969c', .31, .37)
    glow = paint('ExitLight', 'a4fff2', .03, .31, 2.37)
    edge = paint('ExitPilot', '6cd6c7', .05, .34, .44)
    for mat in (frame, trim, seal, anodised, glow, edge):
        mat.use_backface_culling = True

    def arch(name, mat, cx, cy, profile):
        # Sweep a folded section all the way around both bends. Separate
        # rings near each termination stop the AO travelling up the channels.
        centers = [(-cx, y, -1, 0) for y in [0,.10,.39,1.17,cy-.12]]
        for s in (-1,1):
            for i in range(13):
                a = tau*(i if s < 0 else 12-i)/48
                centers.append((s*cx,cy,s*cos(a),sin(a)))
            if s < 0:
                centers.extend((x,cy,0,1) for x in (-cx+.12,0,cx-.12))
        centers.extend((cx, y, 1, 0) for y in [cy-.12,1.17,.39,.10,0])
        verts = [(x+dx*r,y+dy*r,z) for x,y,dx,dy in centers for r,z in profile]
        n = len(profile)
        faces = api.bridge(n,len(centers)) + [tuple(range(n)), tuple(range(len(verts)-n,len(verts)))]
        obj = api.part(name,mat,verts,faces,smooth=True)
        obj.data.set_sharp_from_angle(angle=.32)

    def extrusion(name, mat, x, y, z, depth, contour, bevel=0):
        points = [(x+u,y+v,z+w) for w in (-depth/2,depth/2) for u,v in contour]
        n = len(contour)
        api.part(name,mat,points,api.bridge(n,2)+[tuple(range(n)),tuple(range(n,2*n))],bevel)

    def fastener(x,y,z):
        # Torx-like recess sunk into a rolled shoulder. Dark core set
        # slightly behind the rim to remain legible under grazing light.
        api.lathe('Rosette',trim,(x,y,z),api.Z,
                  [(-.002,.009),(.001,.009),(.003,.0075),(.003,.004),(.002,.0035)],12)
        rod('Schraubensitz',seal,(x,y,z+.001),(x,y,z+.0024),.0035,6)

    # Sheet-steel throat. Only the thin cyan strip is a pilot light.
    # A continuous stainless border protects the rubber labyrinth seals.
    arch('Innenlaibung',frame,1.07,2.26,[
        (.14,-.25),(.206,-.25),(.206,.108),(.192,.128),(.154,.128),
        (.146,.119),(.14,.109),(.14,.065),(.148,.057),(.148,.009),
        (.14,.001),(.14,-.109),(.148,-.117),(.148,-.145),(.14,-.153)])
    arch('Laibungsfalz',seal,1.07,2.26,[
        (.148,.009),(.148,.057),(.144,.057),(.144,.009)])
    arch('Schutzprofil',trim,1.07,2.26,[
        (.14,-.009),(.14,.002),(.147,.01),(.153,.01),(.153,-.009)])
    arch('Führungslinie',edge,1.07,2.26,[
        (.143,.023),(.143,.041),(.144,.041),(.144,.023)])
    arch('Hintere Staublippe',seal,1.07,2.26,[
        (.141,-.145),(.148,-.145),(.148,-.117),(.141,-.117)])
    arch('Einlaufkante',trim,1.07,2.26,[
        (.145,.117),(.156,.13),(.182,.13),(.188,.136),(.188,.141),
        (.184,.144),(.157,.144),(.151,.141),(.143,.13),(.142,.123)])

    # A deep front reveal and a rounded casing with a thin break line all
    # the way around the crowns. The side seam wraps onto the return.
    for s in (-1,1):
        box('Zargenholm',frame,(s*1.327,1.25,-.073),(.144,2.5,.354),.015)
    box('Querhaupt',frame,(0,2.54,-.071),(2.668,.28,.356),.013)
    arch('Abdeckrahmen',anodised,1.23,2.57,[
        (.102,-.249),(.164,-.249),(.17,-.242),(.17,-.174),(.165,-.168),
        (.165,-.158),(.17,-.152),(.17,.072),(.165,.094),(.152,.119),
        (.136,.133),(.12,.138),(.109,.138),(.103,.133)])
    arch('Aluminiumkehle',trim,1.23,2.57,[
        (.158,.108),(.153,.12),(.144,.128),(.142,.127),(.154,.102)])
    arch('Schattenfuge',seal,1.23,2.57,[
        (.068,.089),(.108,.089),(.109,.122),(.097,.125),(.068,.125)])

    # Fifteen replaceable optical cassettes. The diffuser is a convex
    # extrusion with a flat crown and soft shoulders. The rear remains dark.
    box('Rückwand',seal,(0,1.218,-.244),(2.435,2.415,.012),.003)
    for n in range(-7,8):
        x = n*.154
        box('Prismenkanal',frame,(x,1.21,-.228),(.095,2.358,.023),.006)
        for side in (-1,1):
            box('Lichtfalle',seal,(x+side*.039,1.21,-.209),(.014,2.298,.028),.004)
            box('Reflektorfalz',anodised,(x+side*.035,1.21,-.195),(.006,2.237,.007),.002)
        section = [(-.032,-.214),(-.032,-.201),(-.031,-.195),(-.028,-.189),
                   (-.024,-.184),(-.017,-.181),(-.008,-.18),(.008,-.18),
                   (.017,-.181),(.024,-.184),(.028,-.189),(.031,-.195),(.032,-.201),(.032,-.214)]
        vertices = [(x+u,y,v) for y in (.086,.15,.45,1.21,1.97,2.27,2.334) for u,v in section]
        m = len(section)
        diffuser = api.part('Opallamelle',glow,vertices,api.bridge(m,7)+
                            [tuple(range(m)),tuple(range(m*6,m*7))],smooth=True)
        diffuser.data.set_sharp_from_angle(angle=.69)
        for s in (-1,1):
            y = 1.21+s*1.144
            box('Steckschuh',anodised,(x,y,-.195),(.102,.079,.087),.008)
            box('Fassungsdichtung',seal,(x,y-s*.038,-.196),(.085,.012,.07),.003)
            box('Rastnase',trim,(x,y,-.15),(.046,.018,.006),.002)
    for y in (.041,2.379):
        box('Lagerleiste',frame,(0,y,-.162),(2.427,.053,.092),.006)

    # Slip-resistant sill. Shallow ramps meet the floor in front of the
    # trigger and leave the full opening clear for passage.
    api.shell('Trittschwelle',anodised,0,2.424,[
        (0,-.243),(.027,-.243),(.027,-.131),(.016,-.097),(.016,.11),
        (.013,.123),(.005,.15),(0,.15)],.002)
    for z in (-.072,-.037,-.002,.033,.068):
        box('Rutschhemmung',seal,(0,.016,z),(2.354,.003,.014),.001)
    box('Anlaufkante',trim,(0,.016,.105),(2.412,.0035,.016),.001)
    for s in (-1,1):
        for j in range(4):
            x = s*(.878+j*.074)
            box('Markierung Schwelle',edge,(x,.021,-.11),(.044,.002,.025),0,-.312)

    # Sliding access cheeks with inset horizontal louvres and sacrificial
    # kick plates. Vary the hardware by function, not by random placement.
    for s in (-1,1):
        x = s*1.3
        box('Klemmschiene',seal,(x,1.22,.114),(.103,2.44,.026),.005)
        for lo,hi in ((.025,.355),(.363,1.024),(1.032,1.517),(1.525,2.437)):
            mat = trim if lo < .1 else anodised
            box('Wartungsdeckel',mat,(x,(lo+hi)/2,.132),(.084,hi-lo,.018),.005)
            for y in (lo+.027,hi-.027):
                fastener(x,y,.141)
        for i in range(8):
            y = .482+i*.024
            box('Kühlschlitz',seal,(x,y,.141),(.053,.011,.003),.001)
            box('Lamellenkante',trim,(x,y+.005,.143),(.053,.004,.004),.001,-.32)
        box('Sensormodul',seal,(x,1.276,.141),(.071,.274,.012),.005)
        for i in range(3):
            y = 1.183+i*.029
            box('Betriebsanzeige',edge if i == 2 or s < 0 else frame,(x,y,.148),(.042,.012,.003),.001)
        for i in range(2 if s < 0 else 1):
            y = 1.32+i*.048
            rod('Fassung',trim,(x,y,.146),(x,y,.149),.021,16,.001)
            rod('Sensorauge',seal,(x,y,.148),(x,y,.15),.015,16)
        for j in range(3):
            y = .115+j*.045
            extrusion('Prägung',frame,x,y,.142,.004,
                      [(-.029,-.014),(0,0),(.029,-.014),(.029,-.003),(0,.012),(-.029,-.003)])
        for y in (.088,2.24):
            for z in (-.06,.04):
                box('Führungsniete',trim,(s*1.398,y,z),(.004,.012,.012),.001)

    # Inset legend. A transparent runtime label is centred at z=.144,
    # leaving a 2 mm air gap and a narrow brushed border around the insert.
    box('Sturzblende',anodised,(0,2.56,.115),(2.59,.231,.028),.014)
    box('Schildrahmen',trim,(0,2.56,.132),(1.235,.218,.019),.009)
    box('Schilderfach',seal,(0,2.56,.138),(1.188,.192,.008),.004)
    for s in (-1,1):
        for u in (.641,1.225):
            fastener(s*u,2.56,.128)
        for j in range(3):
            x = s*(.726+j*.084)
            extrusion('Wegmarke',edge if j == 0 else trim,x,2.56,.131,.006,
                      [(s*.013,-.052),(-s*.024,0),(s*.013,.052),
                       (s*.035,.052),(-s*.001,0),(s*.035,-.052)],.001)
        box('Sturzlüftung',seal,(s*1.084,2.56,.129),(.217,.116,.005),.002)
        for j in range(5):
            box('Lüftungslamelle',frame,(s*1.084,2.518+j*.021,.134),(.207,.011,.012),.002,-.27)
