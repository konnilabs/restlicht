"""Split steel bracket for a horizontal 138 mm pipe. Pivot at the wall."""

from math import cos, sin, tau


AXIS = .132
ANCHORS = {
    'wall': (0, 0, 0),
    'pipe': (0, 0, AXIS),
    'boltTop': (0, .101, .157),
    'boltBottom': (0, -.101, .157),
}
COLLISION = []


def pipeclamp(api):
    rubber = api.paint('ClampGrip', '293139', .02, .67)
    steel = api.paint('ClampBand', '8a868b', .35, .43)
    zinc = api.paint('ClampBolt', 'd4dddc', .42, .44)

    # Match the exact flats of the twelve-sided tube in pipes.ts. The rubber
    # projects 6 mm past the sheet metal at each end of the bore.
    rings = [(-.035,.069), (-.035,.076), (.035,.076), (.035,.069)]
    vertices = [(x, r*sin(tau*i/12), AXIS+r*cos(tau*i/12)) for x,r in rings for i in range(12)]
    liner = api.part('Gummieinlage', rubber, vertices, api.bridge(12,4,True), smooth=True)
    liner.data.set_sharp_from_angle(angle=.7)

    # Form each ear as part of the bent strap. The two halves meet only at
    # the fasteners, leaving an 8 mm tightening gap above and below the tube.
    def arc(radius):
        return [(radius*sin(tau*i/12), radius*cos(tau*i/12)) for i in range(-2,3)]

    contour = [(-.116,.012),(-.086,.012), *arc(.085), (.086,.012),(.116,.012),
               (.116,.004),(.074,.004), *reversed(arc(.0755)), (-.074,.004),(-.116,.004)]
    n = len(contour)
    faces = api.bridge(n,2)+[tuple(range(n)),tuple(range(n,2*n))]
    for side in (-1, 1):
        points = [(x, y, AXIS+side*z) for x in (-.029,.029) for y,z in contour]
        band = api.part('Halbschelle', steel, points, faces, smooth=True)
        band.data.set_sharp_from_angle(angle=.7)

    # A short contoured stand-off contacts the back half of the band.
    api.box('Wandplatte', steel, (0,0,.006), (.092,.144,.012))
    api.shell('Konsole', steel, 0, .052, [
        (-.054,.011),(-.033,.058),(0,.049),(.033,.058),(.054,.011)], 0)

    for y in (-.101, .101):
        api.rod('Gewinde', steel, (0,y,.118), (0,y,.146), .006, 4)
        for label, profile in (
            ('Mutter', [(.109,.013),(.121,.013)]),
            ('Schraubenkopf', [(.143,.013),(.155,.013),(.157,.011)]),
        ):
            bolt = api.lathe(label, zinc, (0,y,0), api.Z, profile, 6)
            bolt.data.set_sharp_from_angle(angle=.7)
