"""Terminal B, airside control tower with a twelve-sided cab and gallery."""

from math import cos, sin, tau

import bpy
from mathutils import Vector


ANCHORS = {
    'floor': (0, 0, 0),
    'platform': (0, 18.936, 0),
    'cabin': (0, 21.312, 0),
    'light': (0, 29.124, 0),
    'doorBottom': (-2.223, .8208, .1872),
    'doorTop': (-2.223, 2.8224, .1872),
}
# The tower stands beyond the apron glazing, outside the playable terminal.
COLLISION = []


def tower(api):
    paint, rod, beam, box = api.paint, api.rod, api.beam, api.box
    shell = paint('TowerShell', 'c5ccd0', .12, .53)
    glass = paint('TowerGlass', '294656', .17, .24)
    light = paint('TowerLight', 'ff1108', 0, .35, 3.2)
    for mat in (shell, glass, light):
        mat.use_backface_culling = True

    def radial(index, r, h):
        a = tau * index / 12
        return Vector((r*cos(a), h, r*sin(a)))

    def section(name, mat, profile):
        # A common set of vertical arrises ties the shaft, deck and glazing
        # together. Keep the flats distinct even at a distance.
        points = [radial(i, r, y) for y, r in profile for i in range(12)]
        faces = api.bridge(12, len(profile))
        faces.extend([tuple(range(12)), tuple(range(len(points)-12, len(points)))])
        api.part(name, mat, points, faces)

    # All dimensions are in full-size metres, including the former 3.60
    # scene multiplier. Object transforms stay at unit scale in the source.
    # Tapered concrete core with a service entrance, a stairwell window
    # on each third face and narrow floor divisions behind the glass.
    section('Fundament', shell, [(0,2.844), (.234,2.844), (.378,2.592)])
    section('Sockel', glass, [(.36,2.25), (.792,2.25), (.882,2.1744)])
    section('Treppenhaus', shell, [(.846,2.0988), (2.934,2.0988), (3.636,1.71), (15.804,1.4004)])
    dx, sill, dz = ANCHORS['doorBottom']
    top = ANCHORS['doorTop'][1]
    box('Eingang', glass, (dx+.207, (sill+top)/2, dz), (.414,top-sill,.8784))
    box('Vordach', shell, (-2.1888,top+.089,dz), (.8568,.162,1.3716))
    for side in (-1,1):
        box('Einfassung', shell, (dx+.055, (sill+top)/2, dz+side*.466),
            (.188,top-sill+.026,.066))
    box('Türgriff', shell, (dx-.028,sill+1.02,dz-.328), (.075,.364,.044))

    # Five equal rises to a 1.10 m landing. The stepped underside bears on
    # the apron and keys into the chamfered foundation at the tower end.
    rise, run = sill/5, .31
    landing = dx-1.10
    foot = landing-4*run
    profile = [(foot,0)]
    for i in range(5):
        edge = foot+i*run
        h = (i+1)*rise
        profile.extend([(edge,h), (edge+run if i < 4 else dx-.012,h)])
        box('Trittkante', glass, (edge+.026,h-.012,dz), (.054,.028,1.155))
    profile.extend([(dx-.012,.24),(-2.906,.24),(-2.906,0)])
    points = [(x,y,dz+side*.684) for side in (-1,1) for x,y in profile]
    n = len(profile)
    api.part('Außentreppe', shell, points,
             [tuple(range(n)), tuple(range(n,2*n))] + api.bridge(n,2))
    box('Schwelle', glass, (dx-.02,sill-.026,dz), (.11,.049,.991))
    for side in (-1,1):
        z = dz + .62*side
        for x,y in [(foot+.09,rise),(foot+2*run+.09,3*rise),(landing+.09,sill),(dx-.16,sill)]:
            rod('Stütze', glass, (x,y-.02,z), (x,y+1,z), .026, 6)
        for h,r in ((.515,.021),(1,.033)):
            elbow = (landing+.09,sill+h,z)
            rod('Treppengeländer', glass, (foot+.076,rise+h-.007,z), elbow, r, 6)
            rod('Podestgeländer', glass, elbow, (dx-.145,sill+h,z), r, 6)

    for i in (0, 3, 6, 9):
        beam('Fensterband', glass, radial(i,1.6776,3.744), radial(i,1.3824,15.372), .5688, .2088)
        for j in range(1, 6):
            p = radial(i, 1.7892-j*.0504, 3.744+j*1.9296)
            tangent = radial(i+3, .2988, 0)
            beam('Brüstung', shell, p-tangent, p+tangent, .0936, .2952)

    # A cantilevered service gallery stands proud of the inclined glass.
    section('Technikgeschoss', glass, [(15.336,1.4256), (15.912,1.6236), (17.928,3.9744), (18.576,4.2516)])
    section('Unterzug', shell, [(15.282,1.4724), (15.6816,1.6452), (15.8436,1.6452)])
    section('Kragplatte', shell, [(18.1692,4.3092), (18.5976,5.5692), (18.8316,5.7024)])
    section('Laufsteg', glass, [(18.8028,5.7312), (18.936,5.7312)])
    for i in range(12):
        beam('Konsole', shell, radial(i,1.5048,15.6132), radial(i,4.842,18.3744), .2124, .3132)
        rod('Geländerpfosten', shell, radial(i,5.5692,18.9144), radial(i,5.5692,20.2896), .0612, 6)
        for y, d in ((19.5264,.0684), (20.2392,.1152)):
            beam('Reling', shell, radial(i,5.5692,y), radial(i+1,5.5692,y), d, d)

    # Trapezoidal panes, outward-sloped to avoid reflections in the cab.
    # The thinner casement bars bisect the flats, not the circumcircle.
    section('Kanzelboden', shell, [(18.9324,4.1436), (19.782,4.1436), (19.9188,4.3416)])
    section('Verglasung', glass, [(19.872,4.2732), (21.492,4.8384), (22.6512,5.2416)])
    for i in range(12):
        beam('Eckprofil', shell, radial(i,4.3164,19.8324), radial(i,5.2884,22.6548), .1656, .1656)
        beam('Sprosse', shell, radial(i+.5,4.1436,19.836), radial(i+.5,5.0904,22.6512), .0756, .0828)
    section('Sonnenschutz', glass, [(22.518,5.328), (22.7016,5.9148), (22.914,5.9148)])
    section('Dachblende', shell, [(22.8276,5.94), (23.202,5.94), (23.3712,5.6952), (23.4936,4.1832)])
    section('Dachaufbau', glass, [(23.4432,2.628), (24.048,2.628), (24.1452,2.43)])
    section('Abdeckung', shell, [(24.066,2.7252), (24.2568,2.7252), (24.3792,2.4804)])

    # Clear the roofline from the terminal's low viewing angle. Separate
    # aerial heights and an offset radome break up the silhouette.
    for x, z, h in ((-1.332,-3.528,26.532), (2.124,-3.024,25.812), (-.648,4.104,27.396)):
        rod('Antennenfuß', glass, (x,23.292,z), (x,24.1272,z), .2628, 8)
        rod('Funkantenne', glass, (x,24.084,z), (x,h,z), .0648, 6)
        rod('Isolator', shell, (x,24.984,z), (x,25.2792,z), .1116, 8)
    rod('Querträger', glass, (-.648,26.3592,3.5316), (-.648,26.3592,4.662), .054, 6)
    api.lathe('Radom', shell, (1.512,0,1.9116), api.Y, [
        (24.084,.468), (24.912,.5976), (25.272,.4788), (25.4808,.2772), (25.5312,.0972)], 12)

    for i in (0, 4, 8):
        beam('Maststrebe', glass, radial(i,1.1088,24.3288), radial(i,.1296,26.7048), .1404, .1404)
    rod('Hauptmast', glass, (0,24.2892,0), (0,27.306,0), .1908, 8)
    rod('Mastspitze', glass, (0,27.252,0), (0,28.8648,0), .1152, 8)
    rod('Leuchtenhalter', shell, (0,28.674,0), (0,28.8864,0), .288, 12)
    api.lathe('Hindernisfeuer', light, ANCHORS['light'], api.Y, [
        (-.252,.2592), (.0468,.2592), (.1872,.2016), (.252,.0828)], 12)

    # Bake the broad morning sky tint per pane. The existing dark hardware
    # shares this draw call. No environment map is needed for a distant cab.
    nodes = glass.node_tree.nodes
    pigment = nodes.new('ShaderNodeVertexColor')
    pigment.layer_name = 'Glas'
    glass.node_tree.links.new(pigment.outputs['Color'], nodes['Principled BSDF'].inputs['Base Color'])
    for obj in bpy.context.scene.objects:
        if obj.active_material != glass:
            continue
        mesh = obj.data
        colors = mesh.color_attributes.new(name='Glas', type='BYTE_COLOR', domain='CORNER')
        for face in mesh.polygons:
            glint = max(0, -.62*face.normal.x + .78*face.normal.y)**6
            for index in face.loop_indices:
                rgb = (.022,.061,.093)
                if obj.name == 'Verglasung':
                    height = mesh.vertices[mesh.loops[index].vertex_index].co.z
                    t = max(0, 1 - abs(height-21.492)/1.62)
                    rgb = (.045+t*.077+glint*.25, .102+t*.23+glint*.22, .14+t*.29+glint*.11)
                colors.data[index].color = (*rgb, 1)
