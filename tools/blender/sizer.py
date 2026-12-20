"""Empty cabin-bag gauge for B6. The 550 × 400 × 230 mm opening faces +Z."""

from math import cos, sin, tau

ANCHORS = {
    'floor': (0, 0, 0),
    'rearL': (-.355, 0, -.212),
    'rearR': (.355, 0, -.212),
    'frontL': (-.355, 0, .212),
    'frontR': (.355, 0, .212),
    'print': (0, 1.24, -.15),
    'tray': (0, .44, .035),
    'rim': (0, .84, .035),
}
COLLISION = [{'type': 'box', 'center': (0, .715, 0), 'size': (.88, 1.43, .52)}]


def sizer(api):
    box, rod = api.box, api.rod
    paint = api.paint('SizerFrame', '2d4b68', .21, .46)
    metal = api.paint('SizerAlloy', 'd4e0ea', .37, .33)
    grip = api.paint('SizerGrip', 'ffb434', .04, .52)
    pad = api.paint('SizerRubber', '17212e', .03, .76)
    for mat in (paint, metal, grip, pad):
        mat.use_backface_culling = True

    def hoop(name, height, radius):
        # Tangent return bends clear even the square corners of a cabin bag.
        points = []
        for j, (sx, sz) in enumerate(((1,1), (-1,1), (-1,-1), (1,-1))):
            for i in range(5):
                a = (j + i/4)*tau/4
                for k in range(12):
                    r = .026 + radius*cos(k*tau/12)
                    points.append((sx*.268 + r*cos(a), height + radius*sin(k*tau/12),
                                   .035 + sz*.108 + r*sin(a)))
        api.part(name, metal, points, api.bridge(12, 20, True), smooth=True)

    for leg in ('rearL', 'rearR', 'frontL', 'frontR'):
        x, _, z = ANCHORS[leg]
        api.lathe('Gummifuß', pad, (x,0,z), api.Y,
                  [(0,.031), (.004,.035), (.018,.035), (.024,.03)], 16)
        rod('Stellschraube', metal, (x,.023,z), (x,.033,z), .015, 12)

    for s in (-1, 1):
        x = s*.355
        box('Standkufe', paint, (x,.054,0), (.062,.046,.502), .008)
        for end in (-1, 1):
            box('Endstopfen', pad, (x,.054,end*.253), (.064,.048,.014), .004)
        rod('Rückenholm', metal, (x,.074,-.205), (x,1.377,-.205), .021, 16)
        rod('Schutzkappe', pad, (x,1.375,-.205), (x,1.39,-.205), .022, 16, .003)
        rod('Vorderholm', metal, (x,.074,.172), (x,.411,.172), .021, 16)
        for z in (-.205, .172):
            rod('Steckmuffe', paint, (x,.075,z), (x,.132,z), .026, 16, .003)
            rod('Klemmring', metal, (x,.122,z), (x,.13,z), .027, 16)
        api.shell('Knotenblech', paint, x, .024,
                  [(.075,-.189), (.209,-.189), (.209,-.181), (.086,-.063), (.075,-.063)], .003)
        for y in (1.102, 1.357):
            box('Schildschelle', paint, (x,y,-.201), (.06,.043,.062), .006)
        box('Wannenträger', paint, (x,.404,-.016), (.052,.04,.432), .005)
        box('Halterlasche', paint, (s*.329,.744,-.146), (.078,.049,.119), .006)
        rod('Sicherungsstift', metal, (s*.354,.744,-.087), (s*.354,.744,-.083), .011, 10)

    # A folded lip surrounds a flush anti-slip mat. Both transverse beams
    # sit below the tray so a bag resting on it has the full 400 mm height.
    for z in (-.099, .169):
        box('Quertraverse', paint, (0,.402,z), (.716,.038,.045), .004)
    box('Bodenwanne', metal, (0,.427,.035), (.622,.02,.304), .005)
    box('Rutschmatte', pad, (0,.438,.035), (.551,.004,.231), .001)
    for s in (-1, 1):
        box('Seitenfalz', paint, (s*.309,.438,.035), (.012,.042,.308), .003)
        box('Stirnfalz', paint, (0,.431,.035+s*.15), (.614,.056,.012), .003)
    box('Kennstreifen', grip, (0,.43,.191), (.397,.018,.004), .001)

    # Upper and middle rails wrap around four stanchions. The thicker
    # measuring sleeves set the exact inner spans of 550 and 230 mm.
    hoop('Einführbügel', .821, .013)
    hoop('Gepäckbügel', .629, .009)
    for s in (-1, 1):
        x, z = s*.294, .035+s*.134
        rod('Längsauflage', grip, (-.212,.821,z), (.212,.821,z), .019, 16, .003)
        rod('Querauflage', grip, (x,.821,-.037), (x,.821,.107), .019, 16, .003)
        for end in (-1, 1):
            cx, cz = s*.288, .035+end*.126
            rod('Eckrohr', metal, (cx,.434,cz), (cx,.818,cz), .012, 12)
            rod('Fußbuchse', paint, (cx,.437,cz), (cx,.484,cz), .016, 12, .002)
            rod('Sicherungsstab', metal, (end*.154,.436,z), (end*.154,.81,z), .006, 8)
            rod('Anschlag', pad, (end*.217,.821,z), (end*.228,.821,z), .017, 12)

    # The insert sits behind the rolled edges of the dark enamel housing.
    box('Schildgehäuse', paint, (0,1.24,-.173), (.88,.38,.036), .016, segments=3)
    box('Aluminiumfassung', metal, (0,1.24,-.156), (.851,.354,.009), .004)
    box('Beschriftungsfeld', pad, (0,1.24,-.152), (.837,.34,.004), .001)
