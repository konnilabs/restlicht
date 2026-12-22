"""Forgotten carry-on. Its resting plane follows the trolley rack towards +Z."""

from math import atan, cos, pi, sin

import bpy
from mathutils import Matrix

# The crossbars of cart.glb fall 10.73 mm every 74 mm along the rack.
ANGLE = atan(.145)


def on_rack(x, y, z):
    c, s = cos(ANGLE), sin(ANGLE)
    return (x, round(y*c-z*s, 6), round(y*s+z*c, 6))


ANCHORS = {
    'base': (0, 0, 0),
    'handle': on_rack(0, .130, -.208),
    'zipper': on_rack(-.136, .093, -.061),
    'tag': on_rack(-.059, .187, -.110),
    'wheelL': on_rack(-.103, .144, .200),
    'wheelR': on_rack(.103, .144, .200),
}
COLLISION = []  # Fully inside its parent trolley's obstacle.


def suitcase(api):
    box, rod, lathe = api.box, api.rod, api.lathe
    shell = api.paint('SuitcaseShell', 'a83248', .14, .35)
    rubber = api.paint('SuitcaseRubber', '211f27', .06, .55)
    trim = api.paint('SuitcaseTrim', 'ffffff', .23, .46)
    for mat in (shell, rubber, trim):
        mat.use_backface_culling = True

    def mould(name, mat, x, z, profile, steps=4):
        # Rounded sections in the XZ plane, from the contact face up.
        points = []
        for y, w, d, r in profile:
            for j, (sx, sz) in enumerate(((1,1), (-1,1), (-1,-1), (1,-1))):
                for i in range(steps+1):
                    a = (j+i/steps)*pi/2
                    points.append((x+sx*(w-r)+r*cos(a), y, z+sz*(d-r)+r*sin(a)))
        n = 4*(steps+1)
        faces = api.bridge(n, len(profile))
        faces += [tuple(range(n)), tuple(range(len(points)-n,len(points)))]
        api.part(name, mat, points, faces, smooth=True)

    # The broad flat back rests directly on the trolley's four central rods.
    profile = [(0,.114,.156,.022), (.004,.125,.167,.028), (.013,.133,.175,.032),
               (.029,.1375,.180,.037), (.081,.1375,.180,.037), (.085,.134,.177,.034)]
    mould('Unterschale', shell, 0,-.014, profile)
    mould('Deckel', shell, 0,-.014, [(.186-y,w,d,r) for y,w,d,r in reversed(profile)])
    mould('Reißverschlussband', rubber, 0,-.014,
          [(.084,.135,.178,.035), (.102,.135,.178,.035)])
    mould('Kette', trim, 0,-.014, [(.0915,.136,.179,.036), (.0945,.136,.179,.036)])
    for x in (-.097,-.022,.022,.097):
        mould('Sicke', shell, x,-.014,
              [(.185,.012,.141,.010), (.192,.008,.136,.007), (.195,.004,.132,.0038)], 2)

    # Two opposing sliders and pivoting pulls against the exposed side.
    for sign in (-1,1):
        z = -.061 + sign*.010
        box('Schieber', rubber, (-.135,.093,z), (.003,.014,.017))
        rod('Gelenkstift', trim, (-.136,.089,z), (-.136,.097,z), .0015, 8)
        # A real opening through each stamped pull, clear of the teeth.
        link = []
        for sy, height, start, end in ((.0025,.0055,0,.034), (.0015,.003,.013,.029)):
            contour = [(.093-sy,z+sign*start), (.093+sy,z+sign*start),
                       (.093+height,z+sign*end), (.093-height,z+sign*end)]
            for x in ((-.1362,-.1374) if not start else (-.1374,-.1362)):
                link.extend((x, y, d) for y,d in contour)
        api.part('Zuglasche', trim, link, api.bridge(4,4,True))

    # Retracted carry handle in a dark pocket with two brushed metal hinges.
    box('Griffschale', rubber, (0,.130,-.193), (.173,.054,.009), .004)
    for side in (-1,1):
        x = side*.070
        box('Griffgelenk', trim, (x,.130,-.201), (.019,.031,.023), .003)
        box('Dämpfer', rubber, (side*.064,.130,-.203), (.016,.025,.023))
    rod('Tragegriff', rubber, (-.064,.130,-.208), (.064,.130,-.208), .009, 12)

    # Four small twin casters. Each pair turns around one shared axle.
    for x in (-.103,.103):
        for y in (.042,.144):
            rod('Drehkranz', rubber, (x,y,.156), (x,y,.174), .025, 12)
            box('Rollengabel', rubber, (x,y,.186), (.010,.025,.036))
            rod('Radachse', trim, (x-.019,y,.2), (x+.019,y,.2), .007, 10)
            for side in (-1,1):
                rod('Nabenkappe', rubber, (x+side*.018,y,.200), (x+side*.020,y,.200), .0036, 8)
            for offset in (-.0115,.0115):
                lathe('Doppelrolle', rubber, (x+offset,y,.200), api.X,
                      [(-.006,.016), (-.004,.020), (.004,.020), (.006,.016)], 12)

    # Inset maker's badge between the two inner mouldings.
    box('Emblem', rubber, (0,.187,.105), (.018,.004,.038), .001)
    for i in range(5):
        box('Lamellensignet', trim, (0,.189,.093+.006*i), (.012-i*.0015,.002,.003))

    # The sleeve loops around the grip before folding forward across the lid.
    # Only the tag is UV mapped. The rest of the trim uses the atlas border.
    def strip(name, path, width):
        # Independent vertices keep both sides of the thin, backface-culled
        # paper editable without creating duplicate faces in Blender.
        points, uv, faces = [], [], []
        back = 2 * len(path)
        for i, (x,y,z,t) in enumerate(path):
            for side in (-1,1):
                points.append((x+side*width/2,y,z))
                uv.append(((128+side*106)/256, 1-t/768))
            if i:
                j = 2*i
                front = (j-2,j,j+1,j-1)
                faces.append(front)
                faces.append(tuple(back + v for v in reversed(front)))
        api.part(name, trim, points * 2, faces, uv=uv * 2)

    strip('Schlaufe', [
        (-.048,.160,-.208,10), (-.048,.144,-.220,10), (-.048,.119,-.220,10),
        (-.048,.117,-.201,10), (-.048,.128,-.198,10), (-.048,.141,-.199,10),
        (-.048,.160,-.208,10), (-.050,.175,-.192,10), (-.052,.184,-.182,10),
        (-.053,.187,-.171,10), (-.054,.187,-.166,10),
    ], .016)
    strip('Gepäckband', [
        (-.054,.187,-.166,20), (-.059,.187,-.110,282), (-.061,.187,-.051,558),
        (-.062,.195,-.031,660), (-.063,.190,-.020,716),
    ], .046)

    # Apply the tilt to the editable geometry as well as the exported mesh,
    # leaving the scene origin at the centre of the contact plane.
    tilt = Matrix.Rotation(ANGLE, 4, 'X')
    for obj in bpy.context.scene.objects:
        if obj.type == 'MESH':
            obj.data.transform(tilt)
