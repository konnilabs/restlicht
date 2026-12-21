"""Generate RESTLICHT's source scenes and static, material-batched glTF models in metres."""

import argparse
import importlib
import json
import sys
from math import cos, sin, tau
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector

X, Y, Z = Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1))
CV = lambda p: (p[0], -p[2], p[1])  # Game coordinates in Blender's Z-up space.


def paint(name, color, metal, rough, emit=0):
    def linear(channel):
        v = channel / 255.
        return v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4

    rgba = (*[linear(v) for v in bytes.fromhex(color)], 1.)
    mat = bpy.data.materials.new(name)
    mat.diffuse_color, mat.metallic, mat.roughness = rgba, metal, rough
    shader = mat.node_tree.nodes.get('Principled BSDF') if mat.node_tree else None
    if shader is None:
        mat.use_nodes = True
        shader = mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = rgba
    shader.inputs['Metallic'].default_value = metal
    shader.inputs['Roughness'].default_value = rough
    if emit:
        shader.inputs['Emission Color'].default_value = rgba
        shader.inputs['Emission Strength'].default_value = emit
    return mat


def part(name, mat, points, faces, bevel=0, smooth=False, uv=None, segments=2):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([CV(p) for p in points], [], faces)
    if uv:
        layer = mesh.uv_layers.new(name='Screen')
        for loop in mesh.loops:
            layer.data[loop.index].uv = uv[loop.vertex_index]
    else:
        bm = bmesh.new()
        bm.from_mesh(mesh)
        bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
        if smooth or bevel:
            for face in bm.faces:
                face.smooth = bevel > 0 or len(face.verts) == 4
        bm.to_mesh(mesh)
        bm.free()
    mesh.materials.append(mat)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    if bevel:
        mod = obj.modifiers.new('Kantenradius', 'BEVEL')
        mod.width = bevel
        mod.segments = 1 if bevel < .01 else segments
        mod.limit_method = 'ANGLE'
        mod.angle_limit = .36
        mod.harden_normals = True
        normal = obj.modifiers.new('Flächennormalen', 'WEIGHTED_NORMAL')
        normal.keep_sharp = True
    return obj


def box(name, mat, p, size, bevel=0, angle=0, segments=2):
    corners = []
    for z in (-.5, .5):
        for x, y in ((-.5, -.5), (.5, -.5), (.5, .5), (-.5, .5)):
            xx, yy = x * size[0], y * size[1]
            corners.append((p[0] + xx, p[1] + yy*cos(angle) - z*size[2]*sin(angle),
                            p[2] + yy*sin(angle) + z*size[2]*cos(angle)))
    faces = [(3, 2, 1, 0), (4, 5, 6, 7)]
    faces += [(i, (i+1) % 4, (i+1) % 4+4, i+4) for i in range(4)]
    return part(name, mat, corners, faces, bevel, segments=segments)


def beam(name, mat, a, b, width, height, bevel=0):
    axis = Vector(b) - Vector(a)
    u = axis.cross(Y).normalized() * (width / 2)
    v = axis.cross(u).normalized() * (height / 2)
    corners = [Vector(p) + u*i + v*j for p in (a, b) for i, j in ((-1,-1), (1,-1), (1,1), (-1,1))]
    return part(name, mat, corners, [(0,1,2,3), (4,5,6,7)] +
                [(i, (i+1)%4, (i+1)%4+4, i+4) for i in range(4)], bevel)


def bridge(n, m, loop=False):
    return [(i*n+j, i*n+(j+1)%n, ((i+1)%m)*n+(j+1)%n, ((i+1)%m)*n+j)
            for i in range(m if loop else m-1) for j in range(n)]


def lathe(name, mat, p, axis, profile, n=20, closed=False):
    """Sweep (axial distance, radius) around the given unit axis."""
    axis = axis.normalized()
    u = axis.orthogonal().normalized()
    v = axis.cross(u)
    points = [Vector(p) + axis*d + (u*cos(tau*j/n) + v*sin(tau*j/n))*r
              for d, r in profile for j in range(n)]
    faces = bridge(n, len(profile), closed)
    if not closed:
        faces.extend([tuple(range(n)), tuple(range(len(points)-n, len(points)))])
    return part(name, mat, points, faces, smooth=True)


def rod(name, mat, a, b, r, n=16, bevel=0):
    axis = Vector(b) - Vector(a)
    h = axis.length
    profile = [(0,r), (h,r)] if not bevel else [(0,r-bevel), (bevel,r), (h-bevel,r), (h,r-bevel)]
    return lathe(name, mat, a, axis, profile, n)


def ring(name, mat, p, axis, radius, gauge, n=24, sides=6):
    lathe(name, mat, p, axis, [(sin(tau*i/sides)*gauge, radius+cos(tau*i/sides)*gauge)
                              for i in range(sides)], n, True)


def shell(name, mat, x, width, contour, bevel):
    """Extrude a side profile on the transverse axis."""
    n = len(contour)
    points = [(x+dx, y, z) for dx in (-width/2, width/2) for y, z in contour]
    faces = [tuple(range(n)), tuple(range(n, 2*n))] + bridge(n, 2)
    part(name, mat, points, faces, bevel, segments=2)


def chair():
    base = paint('ChairFrame', '39424b', .36, .44)
    rubber = paint('ChairGrip', '171f26', .06, .65)
    steel = paint('ChairSteel', 'a4adba', .73, .24)
    cloth = paint('ChairFabric', '456681', .025, .86)
    for i in range(5):
        direction = Vector((sin(tau*i/5), 0, cos(tau*i/5)))
        side = direction.cross(Y)
        p = direction*.312
        beam('Fußstrebe', base, (.0,.164,.0), p + Y*.087, .054, .034, .009)
        rod('Rollenhalter', base, p + Y*.025, p + Y*.109, .022, 12, .003)
        for k in (-1,1):
            c = p + Y*.031
            rod('Doppelrolle', rubber, c+side*(k*.007), c+side*(k*.028), .031, 12, .003)
            rod('Nabe', steel, c+side*(k*.028), c+side*(k*.03), .011, 8)
    rod('Gasdruckfeder', steel, (0,.145,0), (0,.393,0), .024, 18)
    lathe('Schutzhülse', base, (0,0,0), Y, [(.12,.046), (.13,.053), (.202,.053),
          (.207,.042), (.272,.042), (.276,.036), (.324,.036), (.33,.032)])
    box('Wippmechanik', rubber, (0,.375,0), (.255,.076,.24), .017)
    rod('Hebel', steel, (.06,.37,.056), (.247,.334,.056), .008, 10)
    box('Griff', rubber, (.252,.334,.056), (.039,.018,.082), .008)
    box('Sitzträger', base, (0,.412,.021), (.47,.057,.424), .024)
    box('Sitzpolster', cloth, (0,.465,.023), (.51,.095,.47), .046, segments=3)
    shell('Rückenbügel', base, 0, .086, [(.39,-.06),(.37,-.24),(.398,-.277),
          (.467,-.292),(.8,-.292),(.8,-.254),(.467,-.254),(.412,-.231),(.423,-.06)], .009)
    box('Rückenschale', base, (0,.829,-.262), (.446,.544,.061), .029, -.101, 3)
    box('Rückenpolster', cloth, (0,.848,-.224), (.422,.485,.08), .036, -.101, 3)
    box('Lordosenpolster', cloth, (0,.648,-.179), (.422,.135,.063), .03, -.09, 3)
    for k in (-1,1):
        x = k*.288
        box('Armlehnenbügel', base, (k*.21,.398,0), (.19,.027,.077), .007)
        box('Stütze', base, (x,.537,-.026), (.037,.303,.072), .012, -.18)
        box('Armauflage', rubber, (x,.692,0), (.071,.043,.271), .02, segments=3)


def panel():
    rim = paint('PanelFrame', 'c4cbd0', .32, .48)
    inner = paint('PanelSocket', '44525d', .24, .6)
    light = paint('PanelLight', 'daefff', .0, .43, 1.65)
    box('Einbauwanne', inner, (0,-.0038,0), (1.15,.0045,.54))
    shell('Mittelsteg', rim, 0, 1.122, [
        (-.005,-.011),(-.005,.011),(-.057,.011),(-.073,.005),
        (-.073,-.005),(-.057,-.011)], 0)
    for s in (-1,1):
        box('Rahmen lang', rim, (0,-.0375,s*.273), (1.18,.075,.034), .003)
        box('Rahmen kurz', rim, (s*.5735,-.0375,0), (.031,.073,.515), .003)
        z = s*.128
        # Folded sheet reflector with a 2 mm return behind the lit surface.
        fold = [(-.054,-.121),(-.034,-.107),(-.018,-.077),(-.01,-.036),
                (-.01,.036),(-.018,.077),(-.034,.107),(-.055,.130)]
        contour = [(y,z+s*d) for y,d in fold]
        shell('Spiegelrinne', rim, 0, 1.12, contour+[(y+.002,d) for y,d in reversed(contour)], 0)
        rod('Leuchtstoffröhre', light, (-.525,-.041,z), (.525,-.041,z), .016, 16)
        for side in (-1,1):
            box('Fassung', inner, (side*.545,-.035,z), (.032,.057,.051), .006)
            rod('Fassungsring', rim, (side*.524,-.041,z), (side*.537,-.041,z), .019, 12)

        # A shallow V in section and an arch under each tube keep the thin
        # louvres readable from the aisle without blocking the luminous glass.
        arch = [(-.124,-.048,-.072),(-.052,-.057,-.068),(0,-.06,-.066),
                (.052,-.057,-.068),(.129,-.048,-.072)]
        for i in range(-5,6):
            x = i*.094
            vertices = []
            for d, top, bottom in arch:
                vertices.extend([(x-.004,top,z+s*d), (x+.004,top,z+s*d), (x,bottom,z+s*d)])
            part('Querlamelle', rim, vertices, bridge(3,len(arch))+[(0,1,2),(12,13,14)])


def bench(seats=(-.68,0,.68)):
    rail = paint('BenchRail', '495464', .37, .45)
    steel = paint('BenchAlloy', 'a8b7c8', .63, .3)
    vinyl = paint('BenchVinyl', '264976', .06, .55)
    trim = paint('BenchTrim', '17263c', .14, .59)
    for x in (-.77,.77):
        box('Standfuß', steel, (x,.046,-.017), (.1,.064,.685), .016)
        for z in (-.301,.264):
            box('Gleiter', trim, (x,.011,z), (.096,.022,.103), .008)
        box('Bein', steel, (x,.18,-.045), (.075,.256,.127), .021, .24)
    box('Querträger', rail, (0,.3,0), (2.1,.105,.119), .018)
    profile = [(.865,-.39), (.906,-.388), (.92,-.371), (.917,-.348), (.902,-.335),
               (.575,-.219), (.524,-.189), (.49,-.148), (.467,-.092), (.458,-.023),
               (.472,.316), (.463,.369), (.441,.39), (.409,.39), (.389,.368),
               (.405,.327), (.394,-.023), (.404,-.108), (.435,-.184), (.498,-.251),
               (.56,-.282)]
    for x in seats:
        shell('Sitzschale', vinyl, x, .59, profile, .016)
        for k in (-1,1):
            box('Unterzug', rail, (x+k*.216,.372,.03), (.047,.055,.52), .012, -.032)
        box('Kopfband', trim, (x,.803,-.301), (.529,.093,.027), .013, -.334)
    for x in (-1.02,-.34,.34,1.02):
        shell('Armlehne', steel, x, .058, [(.32,-.087),(.625,-.18),(.664,-.166),
              (.68,-.122),(.68,.21),(.655,.232),(.622,.209),(.622,-.105),(.33,-.023)], .013)
        box('Armauflage', trim, (x,.68,.044), (.06,.025,.365), .011)
    return rail, steel, vinyl, trim


def sign():
    case = paint('GateFrame', '232e39', .31, .49)
    alloy = paint('GateMetal', '647484', .58, .36)
    face = paint('GateDisplay', 'ffffff', 0, .54)
    band = paint('GateTrim', 'edb341', .13, .52)
    for x in (-.812,.812):
        rod('Abhängung', alloy, (x,.305,0), (x,.794,0), .025, 14)
        rod('Klemme', case, (x,.329,0), (x,.384,0), .045, 16, .005)
        box('Montageplatte', alloy, (x,.806,0), (.18,.028,.138), .008)
    box('Gehäuse', case, (0,0,0), (2.42,.68,.15), .032, segments=3)
    box('Bodenband', band, (0,-.314,.069), (2.344,.017,.013), .003)
    for s in (-1,1):
        for y in (-.242,.242):
            rod('Verschluss', alloy, (s*1.173,y,.074), (s*1.173,y,.078), .012, 8)
    part('Anzeigefläche', face, [(-1.14,-.27,.077), (1.14,-.27,.077), (1.14,.27,.077),
         (-1.14,.27,.077)], [(0,1,2,3)], uv=[(0,0),(1,0),(1,1),(0,1)])


def valve():
    iron = paint('ValveCasting', '3b6866', .32, .62)
    red = paint('ValveWheel', 'b93721', .3, .46)
    brass = paint('ValveBrass', 'd4a669', .64, .37)
    steel = paint('ValveSteel', '828487', .51, .41)
    box('Wandhalter', steel, (0,0,.054), (.23,.18,.108), .012)
    pivot = Vector((0,0,.132))
    rod('Rohr', iron, pivot - X*.4, pivot + X*.4, .078, 24)
    lathe('Gusskörper', iron, pivot, X, [(-.153,.076),(-.116,.091),(-.072,.117),(-.03,.13),
          (.03,.13),(.072,.117),(.116,.091),(.153,.076)], 24)
    for k in (-1,1):
        p = pivot + X*(k*.25)
        for m in (-1,1):
            rod('Flansch', iron, p + X*(m*.003), p + X*(m*.036), .132, 28, .005)
        rod('Flanschdichtung', steel, p-X*.004, p+X*.004, .124, 26)
        for j in range(8):
            c = p + (Y*sin(tau*j/8) + Z*cos(tau*j/8))*.105
            rod('Schraube', steel, c-X*.051, c+X*.051, .014, 6)
    lathe('Ventilhals', iron, pivot, Z, [(.031,.102), (.126,.084), (.131,.101), (.156,.101),
          (.164,.068), (.19,.06)], 24)
    rod('Verschraubung', brass, (0,0,.319), (0,0,.348), .06, 8, .005)
    rod('Spindel', steel, (0,0,.32), (0,0,.429), .026)
    ring('Handrad', red, (0,0,.412), Z, .25, .02, 40, 10)
    for i in range(6):
        c = (X*cos(i*tau/6)+Y*sin(i*tau/6))*.249
        rod('Speiche', red, (0,0,.399), c+Z*.412, .014, 10)
    rod('Nabe', red, (0,0,.373), (0,0,.432), .058, 20, .007)
    rod('Mutter', brass, (0,0,.43), (0,0,.45), .033, 6, .003)


def cage():
    casing = paint('CageHousing', '5d5a50', .42, .48)
    wire = paint('CageGuard', '322e25', .35, .58)
    light = paint('CageLight', 'ffb75c', .02, .25, 2.45)
    box('Wandplatte', casing, (0,0,.021), (.167,.415,.042), .014)
    pivot = Vector((0,0,.13))
    for k in (-1,1):
        box('Wandhalter', casing, (0,k*.176,.076), (.105,.066,.094), .009)
        lathe('Fassung', casing, pivot, Y*k, [(.151,.101), (.157,.11), (.189,.11),
              (.211,.091), (.221,.052), (.23,.048)], 24)
        rod('Dichtring', wire, pivot + Y*(k*.142), pivot + Y*(k*.153), .092, 22)
    lathe('Glaskolben', light, pivot, Y, [(-.148,.058), (-.134,.069), (-.112,.074), (.112,.074),
          (.134,.069), (.148,.058)], 24)
    for j in range(10):
        c = pivot + (X*cos(tau*j/10) + Z*sin(tau*j/10))*.089
        rod('Schutzbügel', wire, c - Y*.16, c + Y*.16, .005, 8)
    for y in (-.105,0,.105):
        ring('Käfigring', wire, pivot + Y*y, Y, .09, .005)


# The tilted touchscreen uses a separate UV island and a runtime emissive map.
PANEL_PIVOT = Vector((.289, 1.147, .333))
PANEL_ANGLE = -.61


def console_point(x, y, z):
    c, s = cos(PANEL_ANGLE), sin(PANEL_ANGLE)
    return PANEL_PIVOT + Vector((x, c*y - s*z, s*y + c*z))


def copier():
    ivory = paint('CopierCase', 'd4d6ce', .035, .54)
    grey = paint('CopierTrim', '828d93', .21, .46)
    carbon = paint('CopierCarbon', '202832', .12, .48)
    paper = paint('CopierPaper', 'f7f6ec', .0, .86)
    display = paint('CopierDisplay', '78def6', .0, .23, 1.2)
    green = paint('CopierStatus', '42e4ba', .05, .28, 1.1)

    def extrusion(name, mat, z, depth, contour, bevel):
        # XY profiles for the curved feeder and for trays sloping along X.
        n = len(contour)
        points = [(x,y,z+side) for side in (-depth/2,depth/2) for x,y in contour]
        part(name, mat, points, [tuple(range(n)), tuple(range(n,2*n))]+bridge(n,2), bevel)

    def slope(name, mat, x, y, z, width, height, depth, rise, bevel=0):
        contour = [(x+i*width,y+j*height+i*rise) for i,j in
                   ((-.5,-.5),(.5,-.5),(.5,.5),(-.5,.5))]
        extrusion(name, mat, z, depth, contour, bevel)

    # Twin casters tucked into a dark, raised steel plinth.
    for x in (-.318,.391):
        for z in (-.307,.207):
            for side in (-1, 1):
                rod('Laufrolle', carbon, (x+side*.005,.034,z), (x+side*.032,.034,z), .034, 16, .003)
            box('Rollengabel', grey, (x,.061,z), (.068,.038,.057), .005)
    box('Sockel', carbon, (.037,.094,-.054), (.844,.068,.67), .014)
    box('Grundkörper', grey, (.037,.465,-.076), (.884,.695,.63), .018)
    box('Kassettenschacht', carbon, (.037,.468,.249), (.883,.7,.046), .007)

    # Three cassettes with an actual hand opening behind the overhanging rail.
    for i, (bottom, top) in enumerate(((.13,.321), (.327,.471), (.477,.616))):
        y = top-.053
        box('Kassettenfront', ivory, (.037,(bottom+y-.019)/2,.29), (.882,y-.019-bottom,.052), .006)
        box('Griffleiste', ivory, (.037,top-.016,.29), (.882,.032,.059), .006)
        for k in (-1,1):
            box('Griffwange', ivory, (.037+k*.286,y+.001,.29), (.31,.042,.052), .003)
        box('Griffmulde', carbon, (.037,y,.277), (.263,.046,.017), .007)
        box('Zugkante', grey, (.037,y+.016,.307), (.258,.01,.025), .003)
        box('Papierstand', carbon, (.406,y-.004,.317), (.044,.012,.005), .002)
        box('Füllstand', grey, (.398-i*.005,y-.004,.32), (.022-i*.006,.006,.003))
        for j in range(i+1):
            box('Kassettenmarkierung', grey, (-.355+.016*j,y,.317), (.009,.02,.004))
    box('Serviceklappe', ivory, (.037,.719,.284), (.882,.191,.064), .014)
    box('Typenschild', carbon, (-.283,.756,.318), (.16,.047,.006), .003)
    for i in range(5):
        h=.026-i*.003
        box('Lamellensignet', ivory, (-.345+i*.009,.756,.322), (.005,h,.002))
    box('Inventarstreifen', grey, (-.261,.756,.322), (.078,.008,.001))
    box('Klappengriff', carbon, (.317,.786,.316), (.198,.019,.008), .004)
    # Right-hand duplex unit with side access, latch, hinge and two fan grilles.
    box('Duplexmodul', ivory, (.507,.552,-.066), (.114,.532,.594), .023)
    box('Bypassklappe', grey, (.568,.604,-.045), (.022,.383,.505), .01)
    box('Einzug', ivory, (.582,.589,-.045), (.026,.347,.484), .011)
    box('Entriegelung', carbon, (.596,.737,-.045), (.012,.026,.162), .005)
    rod('Bypassachse', carbon, (.589,.432,-.241), (.589,.432,.151), .016, 12)
    for z in (-.203,.113):
        rod('Bypassgelenk', grey, (.589,.432,z-.026), (.589,.432,z+.026), .023, 12)
    for side in (-1,1):
        for i in range(10):
            x=.037+side*.442
            box('Lüftungsschlitz', carbon, (x,.156+i*.011,-.176), (.006,.005,.258))
            if side<0:
                box('Abluft', carbon, (x,.54+i*.014,-.102), (.006,.008,.376))

    # Deep, open receiving bay with a rear wall, offset stack and delivery rollers.
    box('Ausgabeboden', carbon, (.04,.828,-.047), (.912,.041,.72), .009)
    box('Schachtrückwand', carbon, (.04,.95,-.317), (.894,.228,.176), .016)
    box('Fixiereinheit', carbon, (.353,.953,-.003), (.259,.23,.597), .018)
    box('Seitenteil', ivory, (.488,.948,-.045), (.09,.261,.662), .012)
    box('Transportblende', grey, (.347,.945,.294), (.223,.196,.035), .01)
    for i in range(8):
        box('Abluftschlitz', carbon, (.347,.899+.011*i,.312), (.148,.005,.004))
    for z in (-.151,.008,.167):
        rod('Transportwalze', grey, (.214,.947,z-.029), (.214,.947,z+.029), .024, 10)
    slope('Fangschale', carbon, -.285,.876,.012, .684,.027,.421,-.062,.006)
    slope('Papieranschlag', grey, -.615,.918,.012, .022,.038,.421,-.006,.004)
    for i in range(4):
        slope('Kopien', paper, -.12+.011*i,.876+i*.002,.037+.004*i,
              .42,.003,.297,-.038)
    box('Scannerunterseite', carbon, (.018,1.077,-.068), (1.001,.05,.721), .011)
    box('Scannerrahmen', ivory, (.018,1.127,-.068), (1.015,.084,.722), .017, segments=3)
    box('Vorlagenglas', carbon, (.018,1.172,-.074), (.978,.011,.684), .005)
    box('Andruckdeckel', ivory, (.018,1.202,-.081), (.969,.052,.658), .019, segments=3)
    box('Deckelgriff', grey, (-.214,1.191,.247), (.285,.024,.022), .007)
    for x in (-.269,.302):
        rod('Deckelgelenk', grey, (x-.057,1.167,-.396),(x+.057,1.167,-.396),.032,12)

    # Document feeder. The raised input deck and the return shelf are separate.
    box('Vorlagenrückgabe', grey, (.093,1.231,-.083), (.608,.024,.377), .01)
    extrusion('Originaleinzug', ivory, -.083,.432, [
        (-.444,1.218),(-.444,1.291),(-.435,1.332),(-.405,1.363),
        (-.357,1.379),(-.17,1.379),(-.124,1.368),(-.093,1.344),
        (-.082,1.31),(-.124,1.271),(-.134,1.218)], .012)
    extrusion('Einzugshaube', grey, -.083,.412, [
        (-.409,1.361),(-.366,1.389),(-.181,1.389),(-.144,1.379),
        (-.115,1.36),(-.108,1.332),(-.145,1.346)], .008)
    box('Papierschacht', carbon, (-.104,1.291,-.083), (.069,.082,.362), .009)
    for z in (-.174,.008):
        rod('Einzugsrolle', grey, (-.064,1.326,z-.022),(-.064,1.326,z+.022),.023,12)
    slope('Vorlagenträger', carbon, .118,1.311,-.083, .427,.02,.342,.065,.005)
    for i in range(3):
        slope('Originale', paper, .085+.005*i,1.3175+.00376*i,-.083, .297,.003,.21,.045)
    for z in (-.198,.032):
        slope('Papierführung', grey, .047,1.329,z, .226,.053,.017,.034,.005)
        slope('Führungsnase', ivory, .078,1.359,z, .065,.014,.025,.01,.003)
    for i in range(6):
        slope('Druckzeile', grey, .017+i*.014,1.3152+i*.00212,-.079, .002,.001,.131,.0003)

    # Angled keypad, display bezel and switchgear. Coordinates relative to the hinge.
    def key(name, mat, x, y, z, width, height, depth, bevel=0):
        box(name, mat, console_point(x,y,z), (width,height,depth), bevel, PANEL_ANGLE)

    def button(name, mat, x, y, r, z=0.024):
        rod(name, mat, console_point(x,y,z-.002),console_point(x,y,z+.006),r,16,.0015)

    box('Bedienkonsole Halterung', grey, (.286,1.118,.295), (.24,.09,.102), .012)
    key('Bedienkonsole', carbon, 0,0,0,.444,.192,.048,.018)
    key('Bildschirmrahmen', grey,-.071,.005,.024,.234,.136,.004,.002)
    part('Touchscreen', display, [console_point(-.071+x,.005+y,.027)
         for x,y in ((-.112,-.063),(.112,-.063),(.112,.063),(-.112,.063))],
         [(0,1,2,3)], uv=[(0,0),(1,0),(1,1),(0,1)])
    for j in range(4):
        for i in range(3):
            x,y=.071+i*.028,.049-.03*j
            key('Zifferntaste', ivory if j<3 or i==1 else grey, x,y,.026,.022,.021,.008,.002)
            digit=(j*3+i+1) if j<3 else 0
            segments=['abcdef','bc','abdeg','abcdg','bcfg','acdfg','acdefg','abc','abcdefg','abcdfg']
            if j<3 or i==1:
                for s in segments[digit]:
                    if s in 'adg':
                        key('Tastenaufdruck',carbon,x,y+{'a':.005,'g':0,'d':-.005}[s],.0305,.006,.001,.001)
                    else:
                        key('Tastenaufdruck',carbon,x+(.003 if s in 'bc' else -.003),
                            y+(.0025 if s in 'bf' else -.0025),.0305,.001,.005,.001)
    button('Startfassung', grey, .177,.036,.027)
    button('Start', green, .177,.036,.021,.030)
    button('Stopp', grey, .177,-.022,.016)
    key('Stoppsymbol', ivory, .177,-.022,.031,.011,.011,.002)
    key('Betriebsanzeige', green, -.203,.057,.024,.006,.017,.003)
    for j in range(3):
        key('Funktionstaste', grey, -.203,.011-.028*j,.026,.014,.018,.007,.002)


def box_collider(center, size):
    return {'type': 'box', 'center': center, 'size': size}


MODELS = {
    'chair': (chair, {'floor': (0,0,0)}, [{'type':'cylinder', 'center':(0,.55,0),
                                           'radius':.36, 'height':1.10}]),
    'panel': (panel, {'ceiling': (0,0,0), 'light': (0,-.076,0)}, []),
    'bench': (bench, {'floor': (0,0,0)}, [box_collider((0,.46,0), (2.1,.92,.78))]),
    'sign': (sign, {'center':(0,0,0), 'display':(0,0,.077), 'ceiling':(0,.82,0)}, []),
    'valve': (valve, {'wall':(0,0,0), 'left':(-.4,0,.132), 'right':(.4,0,.132),
                      'wheel':(0,0,.412)}, [box_collider((0,0,.225), (.8,.54,.45))]),
    'cage': (cage, {'wall':(0,0,0), 'light':(0,0,.13)}, []),
    'exit': None,
    'copier': (copier, {'floor':(0,0,0),
                        'display':tuple(round(v,6) for v in console_point(-.071,.005,.027)),
                        'output':(-.12,.894,.037)}, [box_collider((0,.695,0), (1.28,1.39,.87))]),
    'workstation': None,
    'departure': None,
    'pump': None,
    'vent': None,
    'plant': None,
    'plant_b': None,
    'counter': None,
    'crate': None,
    'tower': None,
    'cabinet': None,
    'controller': None,
    'pedestal': None,
    'cart': None,
    'drain': None,
    'tray': None,
    'shaft': None,
    'partition': None,
    'gateplate': None,
    'traverse': None,
    'sidedoor': None,
    'pillar': None,
    'hosereel': None,
    'wallclock': None,
    'sizer': None,
    'pipeclamp': None,
    'notepad': None,
    'lightstrip': None,
    'cornerguard': None,
    'mug': None,
    'tug': None,
    'condensate': None,
    'desk': None,
    'hosefeed': None,
    'kiosk': None,
    'pinboard': None,
    'pipesleeve': None,
    'trailer': None,
    'phone': None,
    'grille': None,
    'chargebench': None,
    'ceilingvent': None,
    'junctionbox': None,
    'beacon': None,
    'shredder': None,
    'upperclamp': None,
    'speaker': None,
    'archivebox': None,
    'flipclock': None,
    'hoist': None,
    'coatrack': None,
    'lockers': None,
    'pumpsign': None,
    'tasklamp': None,
    'suitcase': None,
    'ladder': None,
    'timeclock': None,
    'airstairs': None,
    'cablereel': None,
    'cooler': None,
    'gatemic': None,
    'bellows': None,
}


def batch_geometry():
    # Keep individual parts and their editable bevels in the source.
    # Only the exported copy is flattened into one static mesh per material.
    for obj in bpy.context.scene.objects:
        obj.select_set(obj.type == 'MESH')
    bpy.context.view_layer.objects.active = bpy.context.selected_objects[0]
    bpy.ops.object.convert(target='MESH')
    batches = {}
    for obj in bpy.context.selected_objects:
        batches.setdefault(obj.active_material.name, []).append(obj)
    for name, items in batches.items():
        bpy.ops.object.select_all(action='DESELECT')
        for obj in items:
            obj.select_set(True)
        obj = items[0]
        bpy.context.view_layer.objects.active = obj
        if len(items) > 1:
            bpy.ops.object.join()
        obj.name, obj.data.name = name, name
    return sorted(batches.keys())


def bake_contacts():
    """Bake short-range occlusion across adjacent parts, in model space."""
    from mathutils.bvhtree import BVHTree

    meshes = [obj.data for obj in bpy.context.scene.objects if obj.type == 'MESH']
    verts, faces = [], []
    for mesh in meshes:
        start = len(verts)
        verts.extend(v.co.copy() for v in mesh.vertices)
        faces.extend(tuple(start + i for i in p.vertices) for p in mesh.polygons)
    tree = BVHTree.FromPolygons(verts, faces)

    # Fibonacci sphere. Cosine weighting keeps the result smooth across bevels.
    radius = .14
    rays = []
    for i in range(64):
        z = (i + .5) / 32 - 1
        r, angle = (1 - z*z)**.5, i * 2.39996323
        rays.append(Vector((r*cos(angle), r*sin(angle), z)))
    for mesh in meshes:
        if mesh.materials[0].name in ('CopierDisplay', 'DepartureDisplay', 'StationGlass', 'StationLED',
                                      'ControllerPrint', 'TowerLight', 'StripDiffuser'):
            continue
        colors = mesh.color_attributes.new(name='Contact', type='BYTE_COLOR', domain='CORNER')
        cache = {}
        for loop, n, color in zip(mesh.loops, mesh.corner_normals, colors.data):
            normal = n.vector
            key = loop.vertex_index, tuple(normal)
            if key not in cache:
                origin = mesh.vertices[loop.vertex_index].co + normal * .0003
                blocked = total = 0.
                for ray in rays:
                    weight = normal.dot(ray)
                    if weight <= 0:
                        continue
                    total += weight
                    distance = tree.ray_cast(origin, ray, radius)[3]
                    if distance is not None:
                        blocked += weight * (1 - distance / radius)**2
                cache[key] = 1 - .78 * blocked / max(total, .001)
            color.color = (cache[key],) * 3 + (1.,)


def frame_source(key):
    corners = [p for obj in bpy.context.scene.objects if obj.type == 'MESH' for p in obj.bound_box]
    lo = Vector([min(row) for row in zip(*corners)])
    hi = Vector([max(row) for row in zip(*corners)])
    for screen in bpy.data.screens:
        for area in screen.areas:
            for space in area.spaces:
                if space.type == 'FILE_BROWSER' and space.params:
                    # Blender persists the whole directory buffer, including bytes
                    # after a shorter replacement. Clear the home path before
                    # pointing the browser at the directory of the shared .blend.
                    space.params.directory = b'/' * len(space.params.directory)
                    space.params.directory = b'//'
            if area.type != 'VIEW_3D':
                continue
            space = area.spaces.active
            space.shading.color_type = 'MATERIAL'
            view = space.region_3d
            view.view_location = (lo + hi) / 2
            view.view_distance = (hi - lo).length * 1.65
            view.view_rotation = Vector((-.55, 1, .7 if key == 'panel' else -.34)).to_track_quat('-Z', 'Y')


def export(key, spec, src_dir, out_dir):
    # Larger assemblies live in separate modules and share these modelling helpers.
    if spec is None:
        module = importlib.import_module('plant' if key == 'plant_b' else key)
        api = sys.modules[__name__]
        shape = module.collision(api) if hasattr(module, 'collision') else module.COLLISION
        spec = (lambda: getattr(module, key)(api), module.ANCHORS, shape)
    builder, anchors, collision = spec
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version = 0
    bpy.context.scene.unit_settings.system = 'METRIC'
    builder()
    source = src_dir / (key + '.blend')
    for name, xyz in anchors.items():
        anchor = bpy.data.objects.new('anchor_' + name, None)
        anchor.location = CV(xyz)
        anchor.empty_display_size = .02
        bpy.context.collection.objects.link(anchor)
    bpy.context.view_layer.update()
    frame_source(key)
    bpy.ops.wm.save_as_mainfile(filepath=str(source), compress=True, check_existing=False)
    materials = batch_geometry()
    contacts = key in ('exit', 'copier', 'workstation', 'departure', 'pump', 'vent',
                       'plant', 'plant_b', 'counter', 'crate', 'cabinet', 'controller', 'tower',
                       'pedestal', 'cart', 'drain', 'tray', 'shaft', 'partition', 'gateplate', 'traverse',
                       'sidedoor', 'pillar', 'hosereel', 'wallclock', 'sizer', 'pipeclamp',
                       'notepad', 'lightstrip', 'cornerguard', 'mug', 'tug', 'condensate', 'desk', 'hosefeed',
                       'kiosk', 'pinboard', 'pipesleeve', 'trailer', 'phone', 'grille',
                       'chargebench', 'ceilingvent', 'junctionbox', 'beacon', 'shredder', 'upperclamp',
                       'speaker', 'archivebox', 'flipclock', 'hoist', 'coatrack', 'lockers', 'pumpsign',
                       'tasklamp', 'suitcase', 'ladder', 'timeclock', 'airstairs', 'cablereel',
                       'cooler', 'gatemic', 'bellows')
    if contacts:
        bake_contacts()
    coords = [(v.co.x, v.co.z, -v.co.y) for ob in bpy.context.scene.objects
              if ob.type == 'MESH' for v in ob.data.vertices]
    lo = [round(min(row),5) for row in zip(*coords)]
    hi = [round(max(row),5) for row in zip(*coords)]
    filename = out_dir / (key + '.glb')
    result = bpy.ops.export_scene.gltf(
        filepath=str(filename), export_format='GLB', export_yup=True, export_animations=False,
        export_vertex_color='ACTIVE' if contacts else 'MATERIAL',
        export_cameras=False, export_lights=False, check_existing=False,
    )
    if 'FINISHED' not in result or filename.read_bytes()[:4] != b'glTF':
        raise RuntimeError(f'Export failed: {filename}')
    return {
        'file': f'assets/models/{key}.glb', 'source': f'art/blender/generated/{key}.blend',
        'min': lo, 'max': hi, 'dimensions': [round(b-a,5) for a,b in zip(lo,hi)],
        'anchors': anchors, 'collision': collision, 'materials': materials,
    }


def main():
    sys.dont_write_bytecode = True
    sys.path.insert(0, str(Path(__file__).parent.resolve()))
    parser = argparse.ArgumentParser()
    parser.add_argument('--source-dir', type=Path, required=True)
    parser.add_argument('--out-dir', type=Path, required=True)
    parser.add_argument('--model', choices=MODELS)
    args = parser.parse_args(sys.argv[sys.argv.index('--')+1:])
    src_dir = args.source_dir.resolve()
    out_dir = args.out_dir.resolve()
    src_dir.mkdir(exist_ok=True, parents=True)
    out_dir.mkdir(exist_ok=True, parents=True)
    metadata = out_dir / 'manifest.json'
    if args.model:
        manifest = json.loads(metadata.read_text())
        if manifest['blender'] != bpy.app.version_string:
            parser.error('Different Blender version, rerun without --model to regenerate all sources.')
        models = manifest['models']
        models[args.model] = export(args.model, MODELS[args.model], src_dir, out_dir)
        # Partial exports keep registry order so they do not change the PWA revision.
        manifest['models'] = {name: models[name] for name in MODELS if name in models}
    else:
        manifest = {'blender': bpy.app.version_string, 'units':'m', 'up':'+Y', 'front':'+Z',
                    'models': {k:export(k,v,src_dir,out_dir) for k,v in MODELS.items()}}
    metadata.write_text(json.dumps(manifest, indent=2) + '\n')


if __name__ == '__main__':
    main()
