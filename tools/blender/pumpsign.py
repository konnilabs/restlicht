"""Pressed pump-room sign. The wall is at Z=0, the printed face points to +Z."""

from math import cos, pi, sin

ANCHORS = {
    'wall': (0, 0, 0),
    'mountL': (-.792, 0, 0),
    'mountR': (.792, 0, 0),
    'print': (0, 0, .029),
}
COLLISION = []  # Mounted on the lintel or inside the existing wall margin.


def pumpsign(api):
    steel = api.paint('PumpSignSteel', 'b7afa2', .43, .43)
    enamel = api.paint('PumpSignEnamel', 'ffffff', .06, .48)
    for mat in (steel, enamel):
        mat.use_backface_culling = True

    # Two packing strips under the fasteners bridge the gap to the concrete.
    for side in ('mountL', 'mountR'):
        api.box('Wandauflage', steel, (ANCHORS[side][0],0,.005), (.038,.196,.01))

    # Each ring follows the same four bend centres. The last ring is the
    # actual print surface, so its lettering cannot intersect the front.
    def ring(r, z):
        return [(sx*.806+r*cos(a), sy*.096+r*sin(a), z)
                for corner, (sx,sy) in enumerate(((1,1),(-1,1),(-1,-1),(1,-1)))
                for a in ((corner+j/3)*pi/2 for j in range(4))]

    back = ring(.018,.009)
    n = len(back)
    rim = back + ring(.024,.014) + ring(.024,.024) + ring(.021,.027)
    api.part('Bördelkante', steel, rim, api.bridge(n,4) +
             [tuple(range(n)), tuple(range(3*n,4*n))])

    # The enamel rolls over the rim. Project the same print onto the bevel,
    # leaving a 1.636 x .216 m clear face at the centre.
    face = ring(.02,.026) + ring(.018,.0275) + ring(.012,ANCHORS['print'][2])
    faces = api.bridge(n,3) + [tuple(reversed(range(n))),tuple(range(2*n,3*n))]
    def uv(value, span):
        return min(1, max(0, .5+value/span))
    api.part('Emailschild', enamel, face, faces,
             uv=[(uv(x,1.636),uv(y,.216)) for x,y,z in face])

    # A recessed slot separates the two halves of each screw head.
    for sx in (-1,1):
        for sy in (-1,1):
            x, y = sx*.792, sy*.078
            washer = api.lathe('Unterlegscheibe', steel, (x,y,0), api.Z,
                               [(.028,.014),(.030,.014),(.031,.012)], 10)
            washer.data.set_sharp_from_angle(angle=.75)
            for turn in (0, pi):
                angles = [turn+sx*.7+sy*.35+.145+(pi-.29)*i/5 for i in range(6)]
                head = [(x+r*cos(a), y+r*sin(a), z)
                        for r,z in ((.010,.0305),(.009,.036)) for a in angles]
                caps = [tuple(range(6)),tuple(range(6,12))]
                api.part('Schlitzschraube', steel, head, api.bridge(6,2)+caps)
