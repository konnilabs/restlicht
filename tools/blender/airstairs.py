"""Towable boarding stairs, ascending along +Z from the apron to the aircraft."""

from math import cos, pi, sin, tau

from mathutils import Vector

ANCHORS = {
    'floor': (0, 0, 0),
    'frontL': (-.75, 0, 1.24),
    'frontR': (.75, 0, 1.24),
    'rearL': (-.75, 0, -1.24),
    'rearR': (.75, 0, -1.24),
    'footFL': (-.868, 0, 1.93),
    'footFR': (.868, 0, 1.93),
    'footRL': (-.868, 0, -1.93),
    'footRR': (.868, 0, -1.93),
    'platform': (0, 2.66, 1.93),
    'handrail': (-.77, 3.68, 1.93),
}
COLLISION = []  # Parked beyond the terminal glazing.


def airstairs(api):
    box, rod, shell, beam = api.box, api.rod, api.shell, api.beam
    X, Y, Z = api.X, api.Y, api.Z
    paint = api.paint('StairsPaint', 'd4e0e4', .14, .45)
    rail = api.paint('StairsRail', 'ffb422', .12, .39)
    alloy = api.paint('StairsAlloy', '8598a7', .48, .46)
    rubber = api.paint('StairsRubber', '1c2a38', .05, .72)
    for mat in (paint, rail, alloy, rubber):
        mat.use_backface_culling = True

    # Sheet-metal treads with a folded return, a contrasting nosing and
    # staggered rows of punched grip slots on the passenger surface.
    for i in range(13):
        y, z = (i+1)*.19, -2.7+i*.30
        shell('Stufenprofil', alloy, 0, 1.498, [
            (y-.059,z+.005), (y-.009,z+.005), (y,z+.015), (y,z+.304),
            (y-.019,z+.304), (y-.019,z+.026), (y-.059,z+.026)], 0)
        box('Antritt', rail if i == 0 else rubber, (0,y-.012,z+.018), (1.494,.028,.036))
        for row in range(2):
            slots = []
            for j in range(6):
                x = (j-2.5)*.216 + (row-.5)*.076
                slots.extend((x+dx,y+.001,z+.116+row*.098+dz)
                             for dx,dz in ((-.070,-.009),(-.070,.009),(.070,.009),(.070,-.009)))
            obj = api.part('Lochung', rubber, slots, [tuple(range(k,k+4)) for k in range(0,24,4)])
            for face in obj.data.polygons:
                if face.normal.z < 0:
                    face.flip()

    box('Podest', alloy, (0,2.586,1.914), (1.52,.148,1.428))
    box('Anlegepuffer', rubber, (0,2.575,2.634), (1.674,.164,.132), .012)
    box('Schwellenmarkierung', rail, (0,2.659,1.24), (1.483,.006,.08))

    for z in (-1.24, 1.24):
        rod('Starrachse', rubber, (-.75,.26,z), (.75,.26,z), .071, 10)
        box('Achsträger', alloy, (0,.329,z), (1.29,.115,.24))
    for z in (-1.93, 1.93):
        box('Stütztraverse', alloy, (0,.302,z), (1.81,.116,.135))

    for s in (-1, 1):
        # A triangulated frame carries the high end of the landing.
        x = .593*s
        box('Längsholm', rubber, (x,.333,0), (.126,.168,4.14))
        box('Holmkante', alloy, (x,.429,.073), (.146,.03,3.994))
        beam('Podeststütze', paint, (x,.418,1.893), (x,2.544,2.216), .124,.13)
        beam('Fachwerkstrebe', alloy, (x,.416,.426), (x,2.522,2.181), .087,.098)
        beam('Schrägstütze', paint, (x,.416,.457), (x,2.344,1.147), .111,.123)
        beam('Kopfband', alloy, (x,1.646,.897), (x,2.52,1.885), .087,.087)
        beam('Abspannung', alloy, (x,.396,.412), (x,1.263,-.576), .086,.095)
        beam('Treppenholm', alloy, (x,.414,-1.842), (x,2.527,1.494), .102,.134)
        for z in (-1.24, 1.24):
            # Two-piece steel rims sit in the sidewalls of the four solid tyres.
            hub = Vector((s*.75,.260,z))
            axis = X*s
            api.lathe('Vollgummireifen', rubber, hub, axis, [
                (-.098,.153), (-.098,.216), (-.075,.260), (.074,.260),
                (.099,.227), (.099,.153)], 16, True)
            api.lathe('Stahlfelge', alloy, hub, axis, [
                (-.087,.156), (.104,.156), (.108,.14), (.081,.115), (.081,.054)], 12)
            rod('Nabenkappe', rubber, hub+axis*.080, hub+axis*.12, .054, 10)
            for i in range(5):
                angle = tau*i/5
                screw = hub + (Y*cos(angle)+Z*sin(angle))*.092
                rod('Radmutter', rubber, screw+axis*.080, screw+axis*.099, .014, 6)
            shell('Radkasten', paint, s*.754,.255, [
                (.287,z-.365), (.49,z-.322), (.601,z-.209), (.601,z+.209),
                (.49,z+.322), (.287,z+.365), (.287,z+.331), (.462,z+.295),
                (.571,z+.191), (.571,z-.191), (.462,z-.295), (.287,z-.331)], 0)

        for z in (-1.93, 1.93):
            # Pads and tyres share the same ground plane, even through the frame.
            px = s*.868
            rod('Stützteller', rubber, (px,0,z), (px,.042,z), .132, 16)
            rod('Kolbenstange', alloy, (px,.038,z), (px,.272,z), .031, 8)
            rod('Stützzylinder', rail, (px,.155,z), (px,.459,z), .056, 10)
            box('Halter', rubber, (px,.302,z), (.153,.121,.156))

        # Rolled side panels hide the stair stringers. Safety stripes continue
        # along the level landing to the resilient aircraft bumper.
        shell('Treppenwange', paint, s*.77,.062, [
            (.090,-2.682), (.874,-2.682), (.97,-2.565), (3.345,1.185),
            (3.345,2.492), (3.284,2.558), (2.485,2.558), (2.485,1.331),
            (.090,-2.452)], 0)
        shell('Flankenband', rubber, s*.802,.006, [
            (.291,-2.675), (.435,-2.675), (2.895,1.209), (2.895,2.554),
            (2.751,2.554), (2.751,1.209)], 0)
        shell('Reflexstreifen', rail, s*.802,.006, [
            (.790,-2.650), (.834,-2.650), (3.263,1.185), (3.263,2.515),
            (3.219,2.515), (3.219,1.185)], 0)
        for i in range(3):
            z = 2.137+i*.12
            shell('Warnraute', rail, s*.805,.005, [
                (2.756,z-.065), (2.89,z+.008), (2.89,z+.074), (2.756,z+.001)], 0)
        # Flush service joints and the same fleet number on either side.
        for z in (-1.677,-.295,1.087):
            y = .363+(z+2.675)*.63333
            box('Blechstoß', alloy, (s*.801,y+.061,z), (.004,.942,.011))
        box('Typenschild', alloy, (s*.802,3.051,1.872), (.011,.265,.638))
        box('Emaille', paint, (s*.81,3.051,1.872), (.007,.239,.61))
        for i in range(5):
            box('Lamellensignet', rubber, (s*.815,3.051,1.872+s*(.237-.041*i)),
                (.006,.164-.024*i,.022))
        one = [(0,-.015),(.112,-.015),(.095,-.046),(.124,-.046),(.16,-.012),(.16,.019),(0,.019)]
        seven = [(.16,-.055),(.16,.067),(.135,.067),(0,-.003),(0,-.043),(.128,.025),(.128,-.055)]
        for offset, contour in ((.041,one),(.181,seven)):
            center = 1.872-s*offset
            shell('Fuhrparknummer 17', rubber, s*.815,.006,
                  [(2.971+h,center-s*dz) for h,dz in contour], 0)
        box('Gummianschlag', rubber, (s*.77,2.931,2.577), (.083,.747,.057))

        # Continuous tubular handrails, with rolled ends at both landings.
        x = s*.77
        path = [(.844,-2.614), (1.132,-2.614), (1.172,-2.603), (1.206,-2.57),
                (3.631,1.26), (3.649,1.304), (3.655,1.348), (3.655,2.426),
                (3.646,2.466), (3.611,2.502), (3.566,2.513), (3.271,2.513)]
        points = []
        for i, (y,z) in enumerate(path):
            a, b = path[max(i-1,0)], path[min(i+1,len(path)-1)]
            normal = Vector((0,b[1]-a[1],a[0]-b[0])).normalized()
            for j in range(8):
                t = j*tau/8
                points.append(Vector((x,y,z)) + .025*(X*cos(t) + normal*sin(t)))
        api.part('Handlauf', rail, points, api.bridge(8,len(path)) +
                 [tuple(range(8)),tuple(range(len(points)-8,len(points)))], smooth=True)
        for z in (-1.748,-.81,.13,1.067,1.904):
            h = min(3.655, 1.206+(z+2.57)*.633)
            rod('Geländerpfosten', rail, (x,h-.395,z), (x,h,z), .020, 8)
            cap = min(3.345,.97+(z+2.565)*.63333)
            rod('Geländermuffe', alloy, (x,cap-.032,z), (x,cap+.034,z), .031, 8)

    # Paired cross braces under the landing, seen through the rear opening.
    for s in (-1,1):
        beam('Kreuzverband', alloy, (-s*.593,.446,1.92), (s*.593,2.515,2.214), .056,.058)
