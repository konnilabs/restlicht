"""Static double-sided split-flap clock for the airport concourse, time 05:42."""

from math import cos, pi, sin

CENTER = -3.13
ANCHORS = {
    'ceiling': (0, 0, 0),
    'mountL': (-.86, 0, 0),
    'mountR': (.86, 0, 0),
    'front': (0, CENTER, .17),
    'back': (0, CENTER, -.17),
}
COLLISION = []  # At a 7.25 m ceiling the housing clears the floor by 3.64 m.


def numerals():
    """Ink outlines in metres, split across the hinge. Each contour stays on one leaf."""
    def arch(rx, ry):
        return [(rx*cos(i*pi/12), .13 + ry*sin(i*pi/12)) for i in range(13)]

    zero = [(.167, .011), *arch(.167, .169), (-.167, .011),
            (-.079, .011), *reversed(arch(.079, .084)), (.079, .011)]
    return {
        '0': [zero, [(x, -y) for x, y in zero]],
        '5': [
            [(-.146,.295), (.15,.295), (.15,.213), (-.061,.213), (-.068,.077),
             (-.030,.094), (.017,.099), (.064,.094), (.106,.075), (.14,.042),
             (.155,.011), (-.155,.011)],
            [(-.155,-.011), (-.046,-.011), (-.071,-.034), (-.156,-.034)],
            [(.045,-.011), (.155,-.011), (.163,-.045), (.164,-.145), (.159,-.189),
             (.144,-.226), (.118,-.259), (.084,-.282), (.043,-.295), (0,-.299),
             (-.051,-.292), (-.096,-.272), (-.132,-.239), (-.153,-.2),
             (-.161,-.157), (-.073,-.157), (-.065,-.18), (-.05,-.199),
             (-.028,-.211), (0,-.215), (.031,-.209), (.056,-.193), (.072,-.167),
             (.078,-.135), (.078,-.066), (.072,-.035)],
        ],
        '4': [
            [(.012,.295), (.109,.295), (-.026,.011), (-.126,.011)],
            [(.038,.120), (.122,.120), (.122,.011), (.038,.011)],
            [(-.135,-.011), (-.035,-.011), (-.058,-.06), (.038,-.06), (.038,-.011),
             (.122,-.011), (.122,-.06), (.178,-.06), (.178,-.141), (.122,-.141),
             (.122,-.295), (.038,-.295), (.038,-.141), (-.177,-.141), (-.177,-.1)],
        ],
        '2': [
            [*reversed(arch(.166,.169)), (.158,.084), (.142,.044),
             (.12,.011), (.005,.011), (.05,.066), (.071,.102), (.078,.13),
             *arch(.078,.084)[1:], (-.078,.127), (-.166,.127)],
            [(-.013,-.011), (.102,-.011), (-.064,-.212), (.166,-.212), (.166,-.295),
             (-.166,-.295), (-.166,-.198)],
        ],
    }


def flipclock(api):
    case = api.paint('FlipClockEnamel', '26313b', .28, .42)
    print_ink = api.paint('FlipClockInk', 'ffefd3', .02, .58, .24)
    brass = api.paint('FlipClockBrass', 'eba549', .44, .36, .12)
    for mat in (case, print_ink, brass):
        mat.use_backface_culling = True

    for x in (-.86, .86):
        api.lathe('Deckenflansch', case, (x, 0, 0), api.Y,
                  [(-.099,.054), (-.045,.054), (-.025,.105), (0,.105)], 10)
        api.rod('Stahlrohr', case, (x,-2.61,0), (x,-.09,0), .031, 8)
        api.lathe('Steckhülse', case, (x,CENTER+.48,0), api.Y,
                  [(-.004,.082), (.025,.082), (.048,.051), (.115,.051)], 10)
        api.rod('Klemmring', brass, (x,-2.546,0), (x,-2.531,0), .052, 10)

    # Sweep the case from one recessed instrument well to the opposite one.
    def perimeter(w, h, r, depth):
        for j, (sx, sy) in enumerate(((1,1), (-1,1), (-1,-1), (1,-1))):
            for i in range(4):
                a = (j + i/3)*pi/2
                # Leave 5 mm underneath the casting for the inspection cover.
                y = sy*(h-r) + r*sin(a)
                if sy < 0 and w == 1.2:
                    y += .005
                yield (sx*(w-r) + r*cos(a), CENTER+y, depth)

    profile = [(1.122,.400,.022,.088), (1.122,.400,.022,.155),
               (1.136,.414,.036,.170), (1.178,.458,.058,.170),
               (1.200,.480,.080,.148)]
    sections = [*profile, *((w,h,r,-d) for w,h,r,d in reversed(profile))]
    vertices = [v for ring in sections for v in perimeter(*ring)]
    api.part('Gussrahmen', case, vertices, api.bridge(16, len(sections)) +
             [tuple(range(16)), tuple(range(len(vertices)-16, len(vertices)))])

    # Shallow inspection cover and louvres on the underside facing the players.
    api.box('Revisionsblech', case, (0,CENTER-.469,0), (1.1,.022,.205), .008)
    for x in (-.85,.85):
        for i in range(-2,3):
            api.box('Lüftungslamelle', case, (x + .048*i,CENTER-.474,0),
                    (.013,.008,.163), angle=.023)

    # A gentle angle between the leaves catches light across the centre seam.
    def depth(y):
        return .145 - .048*abs(y)

    glyphs = numerals()
    for side in (-1, 1):
        # Rotate the complete instrument face 180 degrees for the reverse side.
        def face(x, y, z):
            return side*x, CENTER+y, side*z

        for y in (-.127, .127):
            api.rod('Punktfassung', case, face(0,y,.088), face(0,y,.143), .060, 10)
            api.rod('Bernstein', brass, face(0,y,.142), face(0,y,.151), .044, 12)

        for x in (-1.107, -.60, -.093, .093, .60, 1.107):
            api.box('Lagerbock', case, face(x,0,.108), (.028,.069,.055))

        for x, digit in zip((-.86, -.34, .34, .86), '0542'):
            for half in (-1, 1):
                outline = [(-.226,.009), (.226,.009), (.233,.016), (.233,.351),
                           (.216,.368), (-.216,.368), (-.233,.351), (-.233,.016)]
                points = [face(x+dx, half*y, depth(y)-dz)
                          for dz in (0, .018) for dx,y in outline]
                api.part('Klappe ' + digit, case, points, api.bridge(8, 2) +
                         [tuple(range(8)), tuple(range(8,16))])
            api.rod('Drehachse', case, face(x-.252,0,.127), face(x+.252,0,.127), .011, 6)
            for dx in (-.23, .23):
                api.rod('Achslager', brass, face(x+dx-.018,0,.128),
                        face(x+dx+.018,0,.128), .021, 6)

            for contour in glyphs[digit]:
                # Single-sided print just above the panel, including the tilt.
                points = [face(x+dx, y, depth(y)+.002) for dx,y in contour]
                obj = api.part('Aufdruck ' + digit, print_ink, points, [tuple(range(len(points)))])
                if obj.data.polygons[0].normal.y * side > 0:  # Game +Z maps to Blender -Y.
                    obj.data.flip_normals()

        # Repeat the five-bar mark from the departure boards.
        for i in range(5):
            api.box('Lamellensignet', brass, face((i-2)*.018,-.302,.112),
                    (.010,.053-i*.007,.052))
