"""Three-drawer mobile pedestal. Local +Z faces the seated user."""

from math import cos, sin, tau

from mathutils import Vector


ANCHORS = {
    'floor': (0, 0, 0),
    'lock': (.186, .572, .354),
    'frontL': (-.206, 0, .295),
    'frontR': (.206, 0, .295),
    'rearL': (-.206, 0, -.276),
    'rearR': (.206, 0, -.276),
}
COLLISION = []  # Both units fit inside the desk's existing obstacle.


def pedestal(api):
    paint, box, rod = api.paint, api.box, api.rod
    case = paint('PedestalCase', '8296a3', .16, .51)
    door = paint('PedestalDoor', 'b2bec6', .08, .51)
    trim = paint('PedestalTrim', '283845', .04, .69)
    steel = paint('PedestalSteel', 'c5d0d5', .45, .34)
    for mat in (case, door, trim, steel):
        mat.use_backface_culling = True

    def stamp(name, mat, sections):
        # Sweep from the outside of the drawer to the inside of its finger
        # opening. Additional rails on the face limit the spread of baked AO.
        points = [(sx*w/2,y+sy*h/2,z) for y,z,w,h in sections
                  for sx,sy in ((-1,-1),(1,-1),(1,1),(-1,1))]
        api.part(name, mat, points, api.bridge(4, len(sections), True))

    def drawer(bottom, top, grip):
        y, h = (bottom+top)/2, top-bottom
        stamp('Schubladenblende', door, [
            (y,.312,.498,h), (y,.344,.498,h), (y,.348,.49,h-.008),
            (y,.348,.464,h-.028), (grip,.348,.252,.077),
            (grip,.348,.216,.054), (grip,.312,.216,.054)])
        # A real recess with sloping sides, a dark back and folded upper rail.
        stamp('Griffmulde', trim, [
            (grip,.345,.23,.064), (grip,.35,.23,.064), (grip,.353,.224,.058),
            (grip,.353,.207,.046), (grip,.319,.19,.035),
            (grip,.319,.22,.056), (grip,.345,.22,.056)])
        box('Griffrückwand', trim, (0,grip,.318), (.207,.046,.006))
        api.shell('Griffschiene', steel, 0, .212, [
            (grip+.026,.346), (grip+.027,.353), (grip+.025,.355),
            (grip+.010,.355), (grip+.008,.353), (grip+.008,.347),
            (grip+.011,.344), (grip+.014,.346)], 0)

    def caster(anchor, angle):
        # Stagger the four swivel axes. Each tyre has a vertex at floor level,
        # independent of its rotation in the horizontal plane.
        axis = Vector((cos(angle), 0, sin(angle)))
        tangent = axis.cross(api.Y)
        center = Vector(ANCHORS[anchor]) + api.Y*.036
        bearing = center - tangent*.017 + api.Y*.037
        rod('Drehkranz', trim, bearing, bearing+api.Y*.021, .023, 10)
        rod('Schwinge', case, center, bearing+api.Y*.004, .012, 8)
        rod('Radachse', steel, center-axis*.028, center+axis*.028, .012, 10)
        for side in (-1,1):
            points = [center + axis*(side*u) + (tangent*sin(tau*i/12) - api.Y*cos(tau*i/12))*.036
                      for u in (.009,.026) for i in range(12)]
            api.part('Doppelrolle', trim, points,
                     [tuple(range(12)),tuple(range(12,24))] + api.bridge(12,2), smooth=True)

    for anchor, angle in [('frontL',.94),('frontR',-1.08),('rearL',-.18),('rearR',.32)]:
        caster(anchor, angle)
    box('Bodentraverse', case, (0,.099,-.008), (.522,.022,.682), .004)
    box('Korpus', case, (0,.369,-.029), (.517,.532,.652), .004)
    box('Schattenfugen', trim, (0,.369,.304), (.513,.531,.026))
    for side in (-1,1):
        box('Seitenteil', case, (side*.258,.366,-.001), (.014,.538,.694), .003)
    box('Deckelfuge', trim, (0,.634,-.003), (.525,.008,.699))
    box('Deckplatte', case, (0,.645,0), (.53,.018,.71), .004)

    drawer(.114,.332,.272)
    drawer(.338,.48,.424)
    drawer(.486,.627,.572)
    x,y,z = ANCHORS['lock']
    rod('Schlossfassung', trim, (x,y,.345), (x,y,z-.002), .0195, 14)
    rod('Schlossring', steel, (x,y,z-.003), (x,y,z-.001), .016, 14)
    rod('Schließzylinder', case, (x,y,z-.002), (x,y,z), .012, 14, .0005)
    box('Schlüsselkanal', trim, (x,y,z), (.0035,.017,.0018))
