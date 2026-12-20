"""Twin axial rooftop condenser. Long axis Z, intake on +X, dimensions in metres."""

from math import cos, sin, tau

ANCHORS = {
    'roof': (0, 0, 0),
    'fan_a': (0, .944, -.42),
    'fan_b': (0, .944, .42),
}
COLLISION = []


def fan(api, z, phase, case, trim, shadow):
    # The dark well is recessed behind a folded, tapered metal collar.
    api.rod('Lüfterwanne', shadow, (0, .896, z), (0, .916, z), .363, 24)
    api.lathe('Lüfterkranz', case, (0, 0, z), api.Y, [
        (.899, .378), (.986, .369), (.986, .344), (.899, .338),
    ], 24, True)
    api.rod('Rotornabe', trim, (0, .912, z), (0, .963, z), .068, 12)

    # Six swept, pitched blades per rotor. Stagger the two rotors slightly.
    profile = [(.046, -.019), (.165, -.07), (.285, -.076),
               (.324, -.032), (.306, .031), (.14, .048), (.046, .019)]
    n = len(profile)
    for i in range(6):
        a = phase + i*tau/6
        points = [(r*cos(a) - t*sin(a), y + .17*t, z + r*sin(a) + t*cos(a))
                  for y in (.933, .941) for r, t in profile]
        api.part('Rotorschaufel', case, points,
                 [tuple(range(n)), tuple(range(n, 2*n))] + api.bridge(n, 2))

    # Three wire hoops welded to eight radial stays. The outer collar and
    # centre plate hold the stays just above the plane of the blades.
    for radius, count in ((.114, 12), (.196, 16), (.281, 24)):
        api.ring('Schutzring', shadow, (0, .979, z), api.Y, radius, .006, count, 4)
    for i in range(8):
        a = (i + .5)*tau/8
        def spoke(r):
            return (r*cos(a), .989, z + r*sin(a))
        api.beam('Schutzsteg', shadow, spoke(.042), spoke(.363), .015, .015)
    api.rod('Gitterplatte', shadow, (0, .974, z), (0, .998, z), .056, 12)
    api.rod('Zentralschraube', trim, (0, .997, z), (0, 1, z), .024, 6)


def vent(api):
    case = api.paint('VentCase', '70869c', .28, .49)
    trim = api.paint('VentTrim', 'a1b5c7', .48, .41)
    shadow = api.paint('VentShadow', '1d2c3b', .15, .62)

    # Rubber isolation pads and exposed levelling studs with hex locknuts.
    for z in (-.725, .725):
        for x in (-.354, .354):
            api.rod('Gummifuß', shadow, (x, 0, z), (x, .036, z), .068, 10)
            api.rod('Gewindebolzen', trim, (x, .031, z), (x, .108, z), .021, 8)
            api.rod('Kontermutter', case, (x, .071, z), (x, .101, z), .042, 6)
        api.box('Montageschiene', shadow, (0, .119, z), (.91, .044, .124), .006)
    api.box('Grundrahmen', case, (0, .153, 0), (.923, .055, 1.732), .008)
    api.box('Maschinengehäuse', case, (-.01, .514, 0), (.85, .696, 1.65), .009)
    api.box('Deckelfalz', shadow, (0, .849, 0), (.918, .036, 1.724))
    api.box('Abdeckblech', trim, (0, .881, 0), (.96, .046, 1.81), .008)
    for s in (-1, 1):
        fan(api, s*.42, s*.19, case, trim, shadow)

    # Actual inclined blades over a dark intake, with a folded stiffener.
    api.box('Ansaugöffnung', shadow, (.417, .51, .147), (.014, .617, 1.337))
    for i in range(11):
        y = .23 + i*.055
        api.part('Wetterschutzlamelle', case,
                 [(x, y+dy, z) for z in (-.525, .82) for x, dy in
                  ((.422, .019), (.465, -.008), (.465, -.019), (.422, .011))],
                 [(0,1,2,3), (4,5,6,7)] + api.bridge(4, 2))
    for z in (-.524, .144, .818):
        api.box('Versteifungsprofil', trim, (.439, .502, z), (.061, .673, .027), .004)
    for y in (.192, .819):
        api.box('Kantleiste', case, (.437, y, .144), (.057, .033, 1.36), .003)

    # Narrow switchgear door with a recessed latch and equipment plate.
    api.box('Revisionsfuge', shadow, (.424, .504, -.68), (.034, .654, .285))
    api.box('Revisionsklappe', case, (.445, .504, -.68), (.029, .629, .261), .006)
    api.box('Griffmulde', shadow, (.458, .529, -.6), (.009, .137, .045))
    api.box('Verschluss', trim, (.465, .528, -.603), (.012, .094, .014))
    api.box('Typenschild', trim, (.46, .722, -.682), (.003, .055, .153))
    for y in (.283, .677):
        api.rod('Scharnier', trim, (.452, y, -.809), (.452, y+.059, -.809), .011, 8)

    # Insulated stub connections and service louvres on the end panels.
    for s in (-1, 1):
        api.box('Abluftgitter', shadow, (-.13, .542, s*.827), (.45, .444, .014))
        for i in range(8):
            api.box('Gittersteg', case, (-.13, .354+i*.053, s*.838), (.455, .021, .023))
        for y, r in ((.33, .068), (.568, .053)):
            def port(a, b, radius, material, sides):
                api.rod('Anschluss', material, (.255, y, s*a), (.255, y, s*b), radius, sides)
            port(.818, .843, r+.022, shadow, 12)
            port(.841, .878, r, trim, 8)
            port(.875, .9, r-.004, shadow, 6)
