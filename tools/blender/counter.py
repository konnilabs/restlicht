"""Terminal B, closed boarding desk. +Z faces passengers, −Z faces staff."""

from math import cos, pi, sin


ANCHORS = {
    'floor': (0, 0, 0),
    'worktop': (0, 1.055, .245),
    'scanner': (.855, 1.047, .244),
    'screen': (-1.32, 1.28, -.256),
    'status': (0, .581, .478),
}


def collision(api):
    return [api.box_collider((0, .72, 0), (3.4, 1.44, 1.04))]


def counter(api):
    paint, box, rod, shell = api.paint, api.box, api.rod, api.shell
    shell_mat = paint('CounterShell', 'd4dcdd', .07, .39)
    trim = paint('CounterTrim', '9daeb9', .53, .36)
    band = paint('CounterBand', '41acaa', .13, .40)
    case = paint('CounterCase', '213442', .14, .49)
    glass = paint('CounterGlass', '0d1b27', .12, .23)
    for mat in (shell_mat, trim, band, case, glass):
        mat.use_backface_culling = True

    def slab(name, mat, x, z, width, depth, bottom, top, radius, edge, opening=None):
        # Sweep a rolled edge around the whole plan. With an aperture, return
        # down its inside wall to leave a real opening through the worktop.
        points = []
        def contour(cx, cz, w, d, r, y):
            for corner, (sx, sz) in enumerate(((1,1), (-1,1), (-1,-1), (1,-1))):
                for step in range(7):
                    a = (corner + step / 6) * pi / 2
                    points.append((cx + sx*(w/2-r) + r*cos(a), y, cz + sz*(d/2-r) + r*sin(a)))
        for inset, y in ((edge,bottom), (0,bottom+edge), (0,top-edge), (edge,top)):
            contour(x, z, width-2*inset, depth-2*inset, radius-inset, y)
        if opening:
            # Keep baked contact shading local to the inset, including on the long slab.
            if width > 1:
                cx, cz, w, d, r = opening
                contour(cx, cz, w+.064, d+.064, r+.032, top)
            contour(*opening, top)
            contour(*opening, bottom)
        n = 28
        faces = api.bridge(n, len(points)//n, bool(opening))
        if not opening:
            faces.extend((tuple(range(n)), tuple(range(len(points)-n, len(points)))))
        api.part(name, mat, points, faces)

    def lock(x, y, z, side):
        rod('Schließzylinder', trim, (x,y,z), (x,y,z+side*.009), .02, 12, .002)
        box('Schlüsselloch', glass, (x,y,z+side*.009), (.004,.021,.002))

    # Wrap the brushed kick plate, lower bumper and coloured trim around both ends.
    slab('Sockeldichtung', case, 0, .014, 3.104, .787, 0, .049, .079, .003)
    slab('Edelstahlsockel', trim, 0, .014, 3.098, .783, .045, .18, .076, .005)
    slab('Stoßleiste', case, 0, .003, 3.283, .888, .145, .205, .119, .006)
    slab('Korpus', shell_mat, 0, .003, 3.277, .884, .204, .748, .116, .005)
    slab('Schreibfläche', trim, 0, -.031, 3.30, .978, .738, .789, .094, .006)
    slab('Aufsatz', shell_mat, 0, .199, 3.277, .492, .787, .945, .116, .005)
    slab('Terminalband', band, 0, .198, 3.294, .513, .887, .965, .124, .003)
    slab('Schattenfuge', case, 0, .198, 3.269, .495, .962, .994, .114, .003)
    slab('Passagiertheke', shell_mat, 0, .245, 3.4, .55, .988, 1.055, .116, .01,
         opening=(.855, .244, .352, .286, .027))

    # Two locked aluminium roller shutters. Each slat has a curved leading lip.
    for side in (-1, 1):
        x = side*1.102
        box('Rolladenkasten', case, (x,.553,.455), (.756,.661,.037), .015)
        for s in (-1, 1):
            box('Führungsschiene', trim, (x+s*.365,.552,.473), (.02,.646,.028), .004)
        box('Sturz', shell_mat, (x,.859,.469), (.705,.035,.037), .005)
        for i in range(11):
            y = .317+i*.048
            shell('Rollladenprofil', trim, x, .698,
                  [(y,.466), (y,.48), (y+.005,.484), (y+.036,.482),
                   (y+.044,.479), (y+.045,.466)], 0)
        box('Endschiene', shell_mat, (x,.283,.475), (.699,.063,.029), .005)
        lock(x, .283, .488, 1)
        for s in (-1, 1):
            box('Ziehgriff', case, (x+s*.18,.289,.495), (.131,.019,.027), .004)
        # A flush service door and cooling grilles on each return.
        box('Wartungsfuge', case, (side*1.639,.482,0), (.005,.418,.423), .002)
        box('Revisionsblech', trim, (side*1.642,.482,0), (.006,.404,.41), .002)
        for i in range(7):
            box('Lüftungsschlitz', case, (side*1.645,.379+i*.032,0), (.003,.014,.26))
        for y in (.319,.641):
            for z in (-.167,.167):
                rod('Vierteldrehverschluss', case, (side*1.644,y,z), (side*1.648,y,z), .01, 8)

    # Changeable sign behind a retaining frame. The printed insert is a local canvas.
    box('Statusfeld', case, (0,.555,.452), (1.435,.676,.041), .018)
    box('Wechselrahmen', trim, (0,.581,.469), (1.338,.363,.016), .007)
    box('Einschub', case, (0,.581,.477), (1.309,.336,.002))
    for side in (-1, 1):
        for y in (.307,.813):
            rod('Senkschraube', trim, (side*.653,y,.471), (side*.653,y,.475), .009, 10)
        box('Halteclip', trim, (side*.593,.753,.478), (.071,.028,.011), .003)

    # The reader's glass sits 8 mm below the counter. Inlaid white corners
    # mark the placement of a boarding pass even when the scanner is dark.
    x, y, z = ANCHORS['scanner']
    slab('Scannerfassung', case, x, z, .362, .296, .996, 1.056, .031, .002,
         opening=(x,z,.277,.209,.014))
    box('Lesefenster', glass, (x,y-.006,z), (.29,.012,.22), .003)
    for sx in (-1, 1):
        for sz in (-1, 1):
            box('Lesemarke', shell_mat, (x+sx*.105,y+.0004,z+sz*.089), (.035,.0008,.004))
            box('Lesemarke', shell_mat, (x+sx*.12,y+.0004,z+sz*.074), (.004,.0008,.028))
    box('Sensor', glass, (x,1.056,z+.123), (.116,.002,.013))
    for dx in (-.032, 0, .032):
        rod('Kontrollfenster', trim, (x+dx,1.056,z+.123), (x+dx,1.058,z+.123), .004, 8)

    # Staff side. Hinged lockers, a printer with paper outlet and the dark
    # monitor on a height-adjustable arm, clear of the terminal lettering.
    for x in (-1.006,0,1.006):
        box('Schrankfuge', case, (x,.473,-.443), (.994,.529,.018), .006)
        box('Schranktür', shell_mat, (x,.473,-.452), (.981,.516,.026), .005)
        box('Griffmulde', case, (x,.661,-.466), (.26,.052,.009), .004)
        box('Griffkante', trim, (x,.679,-.474), (.255,.015,.022), .003)
        lock(x+.39,.659,-.464,-1)
    box('Bordkartendrucker', case, (.83,.88,-.218), (.306,.182,.316), .022)
    box('Deckel', trim, (.83,.964,-.218), (.311,.032,.32), .012)
    box('Papierausgabe', glass, (.83,.921,-.377), (.239,.024,.004))
    box('Ausgabeauflage', trim, (.83,.888,-.411), (.241,.013,.096), .004)
    x, y, z = ANCHORS['screen']
    rod('Tischflansch', case, (x,.788,-.139), (x,.806,-.139), .082, 20, .003)
    rod('Tragarm', trim, (x,.804,-.139), (x,1.263,-.139), .032, 16)
    box('VESA-Halter', case, (x,1.264,-.172), (.126,.119,.099), .008)
    rod('Drehgelenk', trim, (x-.073,1.263,-.14), (x+.073,1.263,-.14), .029, 12)
    box('Bildschirm', case, (x,y,z+.03), (.529,.32,.053), .014)
    box('Monitorrückwand', case, (x,y,z+.058), (.439,.241,.043), .019)
    box('LCD', glass, (x,y,z+.003), (.5,.285,.006), .002)
    for dx in range(-9,10):
        box('Kühlschlitz', glass, (x+dx*.019,y+.095,z+.079), (.009,.029,.003))
    box('Bedienfeld', case, (x+.042,.799,-.387), (.431,.02,.15), .007)
    for j in range(5):
        for i in range(15):
            if j == 0 and 4 <= i <= 10:
                continue
            box('Taste', glass, (x+.042+(i-7)*.027,.81,-.441+j*.027), (.024,.007,.023))
    box('Leertaste', glass, (x+.042,.81,-.441), (.187,.007,.023))
