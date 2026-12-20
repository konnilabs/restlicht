"""Four-way return grille for the 625 mm suspended ceiling. Local +Y is up."""

ANCHORS = {
    'ceiling': (0, 0, 0),
    'rim': (.280, -.047, 0),
    'vane': (.253, -.054, 0),
    'screen': (0, -.078, 0),
}
COLLISION = []


def ceilingvent(api):
    enamel = api.paint('ReturnEnamel', 'dee2dd', .18, .42)
    plenum = api.paint('ReturnPlenum', '303b43', .18, .61)
    for material in (enamel, plenum):
        material.use_backface_culling = True

    # A closed set of four mitred sheets. Each profile is given as
    # (half-width, distance below the ceiling plane).
    def fold(name, mat, profile):
        points = [(sx*r, -h, sz*r) for r, h in profile
                  for sx, sz in ((-1,-1), (-1,1), (1,1), (1,-1))]
        api.part(name, mat, points, api.bridge(4, len(profile), True))

    api.box('Filterkassette', plenum, (0, -.0035, 0), (.605, .007, .605))
    fold('Umlaufende Dichtung', plenum, [
        (.300, .006), (.300, .013), (.274, .013), (.274, .006)])
    fold('Abgekantete Zarge', enamel, [
        (.295, .012), (.295, .019), (.301, .035), (.301, .042),
        (.296, .047), (.271, .047), (.266, .044), (.263, .040),
        (.263, .012), (.267, .012)])
    # Both arms of the mounting cross tie the five nested deflectors back
    # into the frame. The leading edges project progressively farther down.
    api.box('Tragkreuz X', plenum, (0, -.0105, 0), (.53, .007, .012))
    api.box('Tragkreuz Z', plenum, (0, -.0145, 0), (.012, .007, .53))
    for j in range(5):
        r = .257 - .038*j
        h = .054 + .005*j
        fold(f'Leitblech {j+1}', enamel, [
            (r-.028, .009), (r-.028, h-.034), (r-.008, h-.010),
            (r, h-.004), (r, h), (r-.007, h),
            (r-.031, h-.032), (r-.031, .009)])

    fold('Rahmen der Revisionskappe', enamel, [
        (.063, .011), (.063, .061), (.072, .077), (.072, .080),
        (.070, .082), (.056, .082), (.056, .076), (.061, .011)])
    api.box('Lochblech', plenum, (0, -.076, 0), (.114, .004, .114))

    for x in (-.282, .282):
        for z in (-.282, .282):
            head = api.lathe('Vierteldrehverschluss', plenum, (x, 0, z), -api.Y,
                             [(.046, .008), (.048, .008), (.049, .006)], 8)
            head.data.set_sharp_from_angle(angle=.75)
            api.box('Schlitz', enamel, (x, -.04925, z), (.009, .0005, .0015))
