"""Centrifugal pump and motor. Local +Z is the service aisle, -X the fan end."""

from math import cos, sin, tau

from mathutils import Vector


ANCHORS = {
    'floor': (0, 0, 0),
    'valve': (0, 1.53, .126),
    'left': (-.4, 1.53, .258),
    'right': (.4, 1.53, .258),
}


def collision(api):
    return [api.box_collider((0, .92, 0), (2.16, 1.84, 1.24))]


def pump(api):
    paint, box, rod, lathe = api.paint, api.box, api.rod, api.lathe
    part, bridge, shell, ring = api.part, api.bridge, api.shell, api.ring
    X, Y, Z = Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1))
    cast = paint('PumpCasting', '54958b', .20, .58)
    motor = paint('PumpMotor', '58829a', .22, .51)
    guard = paint('PumpGuard', 'e39c37', .14, .43)
    steel = paint('PumpSteel', 'b2bec1', .40, .37)
    iron = paint('PumpIron', '343f49', .28, .58)

    def bolt(p, axis, radius=.018, mat=steel):
        rod('Sechskantschraube', mat, p - axis*.002, p + axis*radius*.85, radius, 6)

    def elbow(p, a, b, bend, radius, mat):
        # Quarter torus. p is the centre of curvature, a/b the radial axes.
        points = []
        normal = a.cross(b)
        for i in range(9):
            t = i*tau/32
            radial = a*cos(t) + b*sin(t)
            for j in range(16):
                angle = j*tau/16
                points.append(p + radial*(bend+radius*cos(angle)) + normal*(radius*sin(angle)))
        part('Rohrbogen', mat, points, bridge(16, 9), smooth=True)

    def flange(p, axis, radius, mat):
        rod('Dichtung', iron, p-axis*.007, p+axis*.007, radius*.95, 20)
        for side in (-axis, axis):
            rod('Flansch', mat, p+side*.006, p+side*.041, radius, 20, .004)
        u = axis.orthogonal().normalized()
        v = axis.cross(u)
        for i in range(8):
            point = p + (u*cos(i*tau/8) + v*sin(i*tau/8))*radius*.83
            rod('Stehbolzen', steel, point-axis*.054, point+axis*.054, .013, 6)

    # One low foundation shared by the motor, pump and two floor penetrations.
    box('Sockel', iron, (0, .068, 0), (2.16, .136, 1.24), .023)
    box('Grundplatte', steel, (0, .143, 0), (2.1, .028, 1.18), .006)
    for z in (-.287, .237):
        box('Grundrahmen', iron, (-.055, .20, z), (1.84, .09, .156), .008)
        box('Flanschblech', motor, (-.055, .249, z), (1.87, .016, .172), .003)
        for x in (-.89, .78):
            bolt(Vector((x, .257, z)), Y, .026)
    for x in (-.94, .94):
        for z in (-.49, .49):
            rod('Unterlage', iron, (x,.156,z), (x,.17,z), .05, 12)
            bolt(Vector((x,.17,z)), Y, .033)

    # The drive train shares one longitudinal shaft axis.
    shaft = Vector((0, .72, -.025))
    for x, mat in ((-.653, motor), (-.238, motor), (.546, cast)):
        box('Maschinenfuß', mat, (x,.283,-.025), (.165,.054,.678), .007)
        shell('Stützrippe', mat, x, .115, [
            (.299, -.304), (.48, -.183), (.54, -.125),
            (.54, .075), (.48, .133), (.299, .254)], .008)
        for z in (-.30, .25):
            bolt(Vector((x, .31, z)), Y, .024)
    lathe('Stator', motor, shaft, X, [
        (-.826,.26),(-.79,.306),(-.745,.31),(-.721,.276),
        (-.168,.276),(-.154,.302),(-.115,.302),(-.073,.251),(-.057,.115)], 32)
    for i in range(28):
        a = i*tau/28
        if cos(a) > .85 or cos(a) < -.83:
            continue
        box('Kühlrippe', motor, (-.443,.72+.304*cos(a),-.025+.304*sin(a)),
            (.545,.063,.017), .004, a)
    for i in range(8):
        a = (i+.5)*tau/8
        bolt(shaft-X*.118 + (Y*cos(a)+Z*sin(a))*.275, X, .015)
    box('Klemmkasten', motor, (-.422, 1.025, -.025), (.297,.159,.304), .022)
    box('Deckeldichtung', iron, (-.422,1.105,-.025), (.306,.014,.31), .003)
    box('Gussdeckel', motor, (-.422,1.126,-.025), (.315,.035,.317), .009)
    for x in (-.55,-.294):
        for z in (-.153,.103):
            bolt(Vector((x,1.144,z)),Y,.011)
    rod('Kabelverschraubung', steel, (-.422,1.042,-.16), (-.422,1.042,-.237), .039, 8)
    rod('Kabel', iron, (-.422,1.042,-.232), (-.422,1.042,-.326), .019, 10)
    elbow(Vector((-.422,.952,-.326)), Y, -Z, .09, .019, iron)
    rod('Kabel', iron, (-.422,.952,-.416), (-.422,.15,-.416), .019, 12)
    rod('Kabeltülle', steel, (-.422,.21,-.416), (-.422,.15,-.416), .032, 8)

    # Recessed fan with swept vanes and an open, concentric protective grille.
    lathe('Lüfterhaube', motor, shaft, X, [
        (-.812,.312),(-.825,.335),(-.931,.335),(-.964,.322),(-.99,.29),
        (-.99,.244),(-.954,.239),(-.93,.268),(-.812,.268)], 32, True)
    rod('Luftkanal', iron, shaft-X*.86, shaft-X*.81, .275, 28)
    for i in range(7):
        blade = []
        for r, turn in ((.035,0), (.19,.16), (.25,.32), (.25,.62), (.158,.52), (.035,.46)):
            a = i*tau/7 + turn
            blade.append((.72+r*cos(a), -.025+r*sin(a)))
        shell('Lüfterblatt', motor, -.89, .063, blade, 0)
    for i in range(8):
        a = i*tau/8
        box('Gitterträger', steel, (-.991, .72+.143*cos(a), -.025+.143*sin(a)),
            (.013,.225,.014), 0, a)
        bolt(shaft-X*.99 + (Y*cos(a)+Z*sin(a))*.269, -X, .013)
    for r in (.094,.138,.18,.22,.247):
        ring('Schutzgitter', steel, shaft-X*1.001, X, r, .006, 28, 5)
    rod('Nabenabdeckung', iron, shaft-X*1.012, shaft-X*.847, .073, 20, .007)
    rod('Nabenschild', guard, shaft-X*1.018, shaft-X*1.011, .056, 20)
    bolt(shaft-X*1.018,-X,.017)

    rod('Welle', steel, shaft-X*.076, shaft+X*.42, .067)
    for x in (-.045, .28):
        rod('Kupplungsnabe', iron, shaft+X*(x-.035), shaft+X*(x+.035), .118, 18)
    # Bent yellow sheet-metal guard over the shaft coupling.
    arc = [(.72+.196*sin(i*tau/28), -.025+.196*cos(i*tau/28)) for i in range(15)]
    shell('Kupplungsschutz', guard, .116, .274, [(.41,.171)] + arc + [(.41,-.221)], .008)
    for s in (-1, 1):
        z = -.025 + s*.196
        box('Schutzblechfuß', guard, (.116,.334,z), (.265,.17,.025), .005)
        box('Fußwinkel', guard, (.116,.274,z+s*.038), (.267,.032,.099), .006)
        for x in (.035,.20):
            bolt(Vector((x,.29,z+s*.059)), Y, .016)
        for i in range(5):
            box('Lüftungsschlitz', iron, (.028+i*.044,.564,z), (.018,.15,.005), .002)

    # Scroll casing. Both the swept diameter and its distance to the shaft grow
    # towards the tangential outlet, whose centre line is at Z = .258.
    core = shaft + X*.55
    lathe('Lagergehäuse', cast, core, X, [
        (-.31,.123),(-.288,.158),(-.223,.169),(-.17,.267),(-.09,.309),
        (.105,.309),(.149,.278),(.157,.22),(.19,.132)], 28)
    points = []
    for i in range(37):
        t = i/36
        radial = Z*cos(t*tau) + Y*sin(t*tau)
        centre = core + radial*(.222+.061*t)
        for j in range(14):
            b = j*tau/14
            points.append(centre + X*(cos(b)*(.084+.067*t)) + radial*(sin(b)*(.076+.056*t)))
    part('Spiralgehäuse', cast, points, bridge(14,37)+[tuple(range(14)),tuple(range(504,518))], smooth=True)
    for i in range(10):
        a = i*tau/10
        bolt(core+X*.15 + (Y*cos(a)+Z*sin(a))*.246, X, .018)
    ring('Gehäusefuge', iron, core+X*.148, X, .218, .008, 28, 5)
    rod('Saugstutzen', cast, core+X*.173, core+X*.222, .111, 20)
    elbow(Vector((.772,.555,-.025)), Y, X, .165, .098, cast)
    rod('Saugleitung', cast, (.937,.555,-.025), (.937,.145,-.025), .098)
    flange(Vector((.937,.352,-.025)), Y, .138, cast)
    rod('Bodendichtung', iron, (.937,.148,-.025), (.937,.192,-.025), .132, 20)

    # The existing valve.glb fills the 80 cm gap. Its pipe axis is 132 mm
    # ahead of its mounting pad, so the pad is at Z = .258 - .132.
    lathe('Druckstutzen', cast, (.55,0,.258), Y,
          [(.717,.13),(.878,.125),(1.05,.096),(1.121,.096)], 20)
    rod('Steigleitung', motor, (.55,1.115,.258), (.55,1.38,.258), .078)
    flange(Vector((.55,1.116,.258)), Y, .142, cast)
    elbow(Vector((.4,1.38,.258)), X, Y, .15, .078, motor)
    elbow(Vector((-.4,1.53,.043)), Z, -X, .215, .078, motor)
    for s in (-1,1):
        p = Vector((s*.4,1.53,.258))
        rod('Druckmuffe', steel, p-X*.019, p+X*.019, .089, 20, .004)
    rod('Druckleitung', motor, (-.615,1.53,.043), (-.615,1.53,-.305), .078)
    elbow(Vector((-.615,1.38,-.305)), Y, -Z, .15, .078, motor)
    rod('Fallrohr', motor, (-.615,1.38,-.455), (-.615,.147,-.455), .078)
    rod('Bodendichtung', iron, (-.615,.153,-.455), (-.615,.188,-.455), .123, 20)
    box('Ventilstütze', iron, (.044,1.18,.106), (.056,.716,.036), .005)
    box('Anschlussplatte', steel, (0,1.53,.115), (.241,.19,.022), .006)

    # Readable analogue manometer. Raised scale and pointer avoid extra maps.
    dial = Vector((.488,1.745,.258))
    rod('Messanschluss', steel, dial-Y*.206, dial-Y*.087, .016, 12)
    rod('Druckmutter', iron, dial-Y*.137, dial-Y*.084, .027, 6)
    rod('Manometer', iron, dial-Z*.043, dial+Z*.032, .095, 24, .005)
    rod('Zifferblatt', steel, dial+Z*.032, dial+Z*.035, .082, 24)
    ring('Einfassung', cast, dial+Z*.034, Z, .087, .006, 24, 5)
    for i in range(-5,6):
        direction = X*sin(i*.431) + Y*cos(i*.431)
        start = dial + Z*.035
        rod('Skalenstrich', iron, start+direction*.06, start+direction*.075, .003, 5)
    rod('Zeiger', iron, dial+Z*.038, dial+Z*.038-X*.036+Y*.05, .004, 6)
    rod('Zeigerlager', guard, dial+Z*.035, dial+Z*.045, .011, 8)
