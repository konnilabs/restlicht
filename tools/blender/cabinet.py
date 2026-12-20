"""Three folded-steel filing doors. Local +Z faces the aisle."""

from math import cos, sin


DOORS = (-.792, 0, .792)
ANCHORS = {
    'floor': (0, 0, 0),
    **{f'card{i+1}': (round(x + .181, 3), 1.487, .391) for i, x in enumerate(DOORS)},
}


def collision(api):
    return [api.box_collider((0, 1, 0), (2.4, 2, .8))]


def cabinet(api):
    box, rod, paint = api.box, api.rod, api.paint
    frame = paint('CabinetFrame', '929fa5', .21, .53)
    door = paint('CabinetDoor', 'c5ccca', .09, .49)
    recess = paint('CabinetRecess', '37454f', .09, .68)
    steel = paint('CabinetSteel', 'c5d0d5', .49, .33)
    card = paint('CabinetCard', 'eee9d9', 0, .74)
    for mat in (frame, door, recess, steel, card):
        mat.use_backface_culling = True

    def aperture(name, mat, sections, bevel):
        # A series of rectangular contours returns through the opening and
        # closes on the back of the sheet, leaving the finger well hollow.
        points = [(x+sx*w/2, y+sy*h/2, z) for x,y,z,w,h in sections
                  for sx,sy in ((-1,-1),(1,-1),(1,1),(-1,1))]
        api.part(name, mat, points, api.bridge(4, len(sections), True), bevel)

    def lock(x, y, angle):
        rod('Schlossrosette', recess, (x,y,.381), (x,y,.391), .023, 16, .002)
        rod('Schlossring', steel, (x,y,.389), (x,y,.395), .019, 16, .001)
        rod('Trennfuge', recess, (x,y,.394), (x,y,.396), .014, 16)
        rod('Vernickelter Zylinder', steel, (x,y,.395), (x,y,.398), .012, 16, .0006)
        # A stepped keyway turns with each cylinder.
        profile = [(-.0021,-.011),(.002,-.011),(.002,.001),(.004,.001),
                   (.004,.01),(-.003,.01),(-.003,-.002),(-.0021,-.002)]
        points = [(x+u*cos(angle)-v*sin(angle), y+u*sin(angle)+v*cos(angle), z)
                  for z in (.397,.399) for u,v in profile]
        api.part('Schlüsselkanal', recess, points,
                 [tuple(range(8)),tuple(range(8,16))] + api.bridge(8,2))

    def pull(x, y):
        # The stamped surround runs 39 mm back from its lip. The pull itself
        # spans the cavity, with a finger gap behind its rounded inner edge.
        aperture('Einlassgriff', recess, [
            (x,y,.382,.121,.258), (x,y,.394,.121,.258),
            (x,y,.394,.100,.233), (x,y,.355,.085,.215),
            (x,y,.355,.100,.234), (x,y,.382,.100,.234)], .002)
        box('Griffmulde', recess, (x,y,.349), (.107,.241,.016), .004)
        for side in (-1, 1):
            box('Griffsteg', frame, (x+.023,y+side*.109,.377), (.036,.021,.036), .004)
        box('Bügel', steel, (x+.023,y,.389), (.032,.223,.019), .005)
        box('Griffeinlage', recess, (x+.023,y,.398), (.017,.188,.003), .001)

    def index_window(i):
        x, y, z = ANCHORS[f'card{i+1}']
        box('Kartenfach', recess, (x,y,.385), (.277,.097,.009), .003)
        box('Karteikarte', card, (x,y,z-.0015), (.252,.082,.003), .0005)
        aperture('Etikettenrahmen', steel, [
            (x,y,.388,.271,.093), (x,y,.397,.271,.093),
            (x,y,.397,.246,.076), (x,y,.388,.246,.076)], .0015)
        for side in (-1, 1):
            u = x + side*.129
            rod('Befestigungsniet', frame, (u,y,.395), (u,y,.399), .0035, 8, .0007)

    # Recessed plinth, front shadow gap, folded side panels and rolled cap.
    box('Bodendichtung', recess, (0,.011,-.014), (2.298,.022,.684), .003)
    box('Sockel', frame, (0,.051,-.017), (2.33,.072,.71), .005)
    box('Korpus', frame, (0,1.028,-.033), (2.37,1.917,.718), .006)
    box('Türanschlag', recess, (0,1.036,.33), (2.385,1.914,.021), .003)
    box('Bodenfalz', frame, (0,.089,0), (2.397,.031,.797), .004)
    box('Deckplatte', frame, (0,1.981,0), (2.4,.038,.8), .005)
    for side in (-1,1):
        box('Seitenwange', door, (side*1.186,1.033,-.027), (.018,1.886,.743), .004)
        box('Vordere Abkantung', frame, (side*1.192,1.035,.365), (.016,1.878,.052), .003)
        for z in (-.371,.314):
            box('Stehfalz', frame, (side*1.196,1.032,z), (.006,1.872,.049), .002)
            for y in (.16,1.90):
                rod('Senkniet', steel, (side*1.198,y,z), (side*1.2,y,z), .007, 10, .0006)
        for i in range(5):
            box('Sockelschlitz', recess, (side*(.941+i*.031),.046,.338), (.016,.032,.002))

    for i, x in enumerate(DOORS):
        # The two intermediate contours keep contact shading near the cutout
        # instead of interpolating across the full height of the painted door.
        u, y = x+.272, 1.056
        aperture('Türblatt', door, [
            (x,1.033,.337,.779,1.842), (x,1.033,.385,.779,1.842),
            (x,1.033,.385,.731,1.79), (u,y,.385,.145,.282),
            (u,y,.385,.108,.246), (u,y,.337,.108,.246)], .0035)
        for h in (.301,1.763):
            axis = x-.3935
            rod('Scharnierstift', recess, (axis,h-.049,.379), (axis,h+.049,.379), .006, 10)
            for s in (-1,1):
                center = h+s*.024
                rod('Scharnierrolle', steel, (axis,center-.022,.379), (axis,center+.022,.379), .008, 10, .001)
        pull(u,y)
        lock(u,1.234,(0,1.51,-.14)[i])
        index_window(i)
