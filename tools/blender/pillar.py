"""Sectional terminal column. Floor pivot, with an oval capital under the roof."""

from math import cos, sin, tau

ANCHORS = {
    'floor': (0, 0, 0),
    'ceiling': (0, 7.25, 0),
    'bumper': (0, .42, .425),
    'shaft': (0, 1.62, .4),
    'crown': (0, 7.2, .86),
}
# The overhead flare begins well above the player. Keep the original footprint.
COLLISION = [{'type': 'box', 'center': (0, 3.625, 0), 'size': (.85, 7.25, .85)}]


def pillar(api):
    coat = api.paint('PillarEnamel', 'd7d8d1', .075, .64)
    steel = api.paint('PillarSteel', '738696', .79, .37)
    seal = api.paint('PillarSeal', '35404b', .045, .74)
    for mat in (coat, steel, seal):
        mat.use_backface_culling = True

    def sweep(name, mat, profile, sector=None):
        # Sweep height, radius X and optional radius Z. Separate folded panels
        # expose the darker core through actual vertical and horizontal joints.
        n = 32
        if sector is None:
            angles = [i*tau/n for i in range(n)]
        else:
            mid = sector*tau/4
            half = tau/8 - .010
            angles = [mid + half*(i/4 - 1) for i in range(9)]
        points = [(p[1]*cos(a), p[0], p[-1]*sin(a)) for a in angles for p in profile]
        m = len(profile)
        faces = api.bridge(m, len(angles), sector is None)
        if sector is not None:
            faces.extend((tuple(range(m)), tuple(range(len(points)-m, len(points)))))
        obj = api.part(name, mat, points, faces, smooth=True)
        obj.data.set_sharp_from_angle(angle=.32)

    # Dark backing and compliant cove at the terrazzo joint.
    api.rod('Fugenhinterlegung', seal, (0,.018,0), (0,6.56,0), .393, 32)
    sweep('Sockeldichtung', seal, [
        (0,.389), (0,.416), (.014,.416), (.023,.407),
        (.053,.407), (.059,.401), (.08,.401), (.08,.389)])
    sweep('Trittschutz', steel, [
        (.066,.39), (.066,.408), (.072,.414), (.099,.414), (.103,.411),
        (.351,.411), (.355,.414), (.38,.414), (.386,.408), (.386,.39)])
    sweep('Anprallgummi', seal, [
        (.383,.39), (.383,.408), (.396,.421), (.405,.425),
        (.432,.425), (.445,.42), (.454,.405), (.454,.39)])
    sweep('Abschlussfalz', steel, [
        (.451,.391), (.451,.407), (.459,.407), (.465,.401), (.465,.391)])

    for j in range(4):
        # Fold the edges inwards by 3 mm. The second loop keeps the baked
        # ambient occlusion local to the joint instead of tinting whole panels.
        for bottom, top in ((.47,.949), (1.011,3.252), (3.264,5.505), (5.517,6.49)):
            sweep('Mantelblech', coat, [
                (bottom,.392), (bottom,.397), (bottom+.003,.4), (bottom+.08,.4),
                (top-.08,.4), (top-.003,.4), (top,.397), (top,.392)], j)

        # Stainless kick guard with paired flush fasteners and dark sockets.
        a = (j+.5)*tau/4
        for y in (.142,.312):
            def at(r):
                return (r*cos(a), y, r*sin(a))
            api.rod('Befestigungsring', seal, at(.409), at(.412), .014, 12)
            api.rod('Senkkopf', steel, at(.4115), at(.414), .011, 12)
            api.rod('Innensechskant', seal, at(.4135), at(.415), .005, 6)

    sweep('Trennprofil', seal, [
        (.955,.392), (.955,.401), (.961,.407), (.999,.407), (1.005,.401), (1.005,.392)])
    sweep('Dekorband', steel, [
        (.97,.405), (.97,.41), (.99,.41), (.99,.405)])
    sweep('Halsring', steel, [
        (6.498,.391), (6.498,.402), (6.508,.412), (6.536,.412), (6.546,.402), (6.546,.391)])

    # The long axis follows the hall. Even at the wall row the drip edge
    # has 2 cm of clearance from the projecting transfer-wing fascia.
    sweep('Trichterkopf', coat, [
        (6.549,.39), (6.549,.401), (6.60,.407), (6.675,.417,.439),
        (6.78,.433,.53), (7.10,.487,.807), (7.146,.498,.847),
        (7.158,.498,.847), (7.158,.39)])
    sweep('Deckenteller', steel, [
        (7.155,.39), (7.155,.502,.85), (7.165,.51,.86),
        (7.207,.51,.86), (7.215,.502,.85), (7.215,.39)])
    sweep('Deckenfuge', seal, [
        (7.212,.39), (7.212,.492,.837), (7.25,.492,.837), (7.25,.39)])
