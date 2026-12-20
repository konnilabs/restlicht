"""Office quartz clock, fixed at the same local time as the copier."""

from math import cos, sin, tau

# Both hands turn clockwise from twelve. The hour hand advances continuously.
HOUR = (9 + 17/60) * tau/12
MINUTE = 17 * tau/60


def polar(angle, along, cross=0):
    return along*sin(angle) + cross*cos(angle), along*cos(angle) - cross*sin(angle)


ANCHORS = {
    'wall': (0, 0, 0),
    'dial': (0, 0, .033),
    'hour': (*polar(HOUR, .106), .04),
    'minute': (*polar(MINUTE, .155), .045),
}
COLLISION = []  # Mounted entirely above the existing lintel.


def wallclock(api):
    metal = api.paint('ClockCase', 'bbc5ca', .47, .31)
    ink = api.paint('ClockInk', '17232e', .09, .47)
    face = api.paint('ClockDial', 'faf9f2', .01, .73)
    accent = api.paint('ClockAccent', 'ed4b23', .08, .36)
    for mat in (metal, ink, face, accent):
        mat.use_backface_culling = True

    # Deep-drawn backing, rolled metal bezel and dark retaining ring.
    n = 64
    api.lathe('Uhrgehäuse', ink, (0,0,0), api.Z,
              [(0,.17),(.011,.195),(.027,.194)], 36)
    api.lathe('Metalllünette', metal, (0,0,0), api.Z,
              [(.012,.19),(.012,.198),(.015,.2),(.047,.2),(.052,.198),
               (.054,.194),(.054,.185),(.05,.18),(.018,.18)], n, True)
    api.lathe('Innenreif', ink, (0,0,0), api.Z,
              [(.023,.182),(.049,.182),(.048,.176),(.028,.176)], n, True)

    # The printed scale and soft shadows share a single planar UV projection.
    points = [(.178*cos(i*tau/n), .178*sin(i*tau/n), z) for z in (.026,.033) for i in range(n)]
    faces = [tuple(reversed(range(n))),tuple(range(n,2*n))] + api.bridge(n,2)
    uv = [(.5+x/.356,.5+y/.356) for x,y,z in points]
    api.part('Zifferblatt', face, points, faces, uv=uv)

    def cutout(name, mat, angle, base, height, shape):
        # A stamped part, described across and along the hand's local axis.
        pts = [(*polar(angle,u,v),z) for z in (base,base+height) for v,u in shape]
        m = len(shape)
        api.part(name, mat, pts, [tuple(range(m)),tuple(range(m,2*m))]+api.bridge(m,2))

    for i in range(12):
        # Longer batons at the quarters, double index at noon.
        for center in (-.005,.005) if i == 0 else (0,):
            h = .0032 if i == 0 else .0055 if i%3 == 0 else .0043
            a = .145 if i%3 == 0 else .149
            cutout('Stundenindex', ink, i*tau/12, .0325, .0025, [
                (center-h,a),(center+h,a),(center+h,.17),(center-h,.17)])

    # The axle bridges both stamped hands. Different heights give a clear
    # parallax between the printed scale, hands and central collar.
    api.rod('Zeigerachse', ink, (0,0,.032), (0,0,.048), .009, 20)
    cutout('Stundenzeiger', ink, HOUR, .037, .003, [
        (-.009,-.026),(.009,-.026),(.011,.013),(.009,.103),
        (.007,.106),(-.007,.106),(-.009,.103),(-.011,.013)])
    cutout('Minutenzeiger', ink, MINUTE, .0425, .0025, [
        (-.005,-.033),(.005,-.033),(.007,.009),(.005,.153),
        (.003,.155),(-.003,.155),(-.005,.153),(-.007,.009)])
    api.lathe('Zeigerring', metal, (0,0,0), api.Z,
              [(.044,.014),(.047,.014),(.049,.012)], 20)
    api.lathe('Rote Kappe', accent, (0,0,0), api.Z,
              [(.048,.010),(.051,.010),(.052,.008)], 20)
    api.rod('Achsstift', metal, (0,0,.051), (0,0,.0526), .0026, 12)
