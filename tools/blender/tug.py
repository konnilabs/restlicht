"""Battery baggage tractor, local +Z forward. Parked on the wet apron at B."""

from math import cos, sin, tau

from mathutils import Vector

ANCHORS = {
    'floor': (0, 0, 0),
    'frontL': (-.555, 0, .82),
    'frontR': (.555, 0, .82),
    'rearL': (-.555, 0, -.82),
    'rearR': (.555, 0, -.82),
    'seat': (-.215, .852, -.315),
    'hitch': (0, .315, -1.497),
    'nose': (0, .355, 1.44),
}
# Beyond the curtain wall, outside the playable footprint.
COLLISION = []


def tug(api):
    box, shell, rod = api.box, api.shell, api.rod
    X, Y, Z = api.X, api.Y, api.Z
    coat = api.paint('TugPaint', 'f6ad24', .10, .45)
    rubber = api.paint('TugRubber', '27303a', .025, .73)
    metal = api.paint('TugAlloy', 'a4b3c1', .62, .36)
    lens = api.paint('TugLens', 'd4e4e9', .18, .24)
    red = api.paint('TugReflector', 'dc3425', .09, .31)
    for mat in (coat, rubber, metal, lens, red):
        mat.use_backface_culling = True

    # Low-slung frame and sealed traction battery. The deep side channels
    # leave room for steering lock and a step down into the driver's footwell.
    box('Rahmen', rubber, (0,.285,0), (.82,.235,2.52), .032)
    box('Batterietrog', coat, (0,.414,-.05), (.842,.242,2.43), .014)
    for z in (-.82,.82):
        rod('Achse', rubber, (-.56,.30,z), (.56,.30,z), .098, 12)

    def wheel(key):
        hub = Vector(ANCHORS[key]) + .30*Y
        axis = X if hub.x > 0 else -X
        api.lathe('Vollgummireifen', rubber, hub, axis, [
            (-.106,.168), (-.117,.252), (-.092,.296), (-.068,.3),
            (.068,.3), (.092,.296), (.117,.263), (.123,.212),
            (.121,.19), (.112,.168)], 24, True)
        api.lathe('Stahlfelge', metal, hub, axis, [
            (-.096,.173), (.12,.173), (.124,.161), (.119,.15),
            (.079,.135), (.079,.076), (.105,.058)], 20)
        rod('Nabenkappe', rubber, hub+axis*.097, hub+axis*.136, .055, 12)
        for i in range(6):
            a = i*tau/6
            p = hub + (Y*cos(a) + Z*sin(a))*.101
            rod('Radmutter', rubber, p+axis*.076, p+axis*.098, .016, 6)

    for key in ('frontL','frontR','rearL','rearR'):
        wheel(key)

    # Hexagonal wheel arches are part of the folded steel sides, not dark
    # circles on a solid hull. Both steps have a raised outer nosing.
    for s in (-1,1):
        for end in (-1,1):
            contour = [(.224,.353), (.224,.462), (.46,.462), (.605,.603),
                       (.65,.698), (.65,.946), (.573,1.093), (.433,1.167),
                       (.231,1.167), (.231,1.312), (.687,1.312), (.748,1.25),
                       (.748,.414), (.693,.353)]
            shell('Radkasten', coat, s*.55, .28, [(h,end*z) for h,z in contour], .008)
            box('Radhausschale', rubber, (s*.419,.462,end*.82), (.017,.437,.769))
        box('Einstieg', coat, (s*.536,.226,0), (.318,.123,.748), .018)
        box('Trittblech', metal, (s*.535,.291,0), (.31,.026,.699), .005)
        for i in range(-4,5):
            box('Rutschprofil', rubber, (s*.535,.306,i*.073), (.278,.009,.019))
        box('Trittkante', rubber, (s*.692,.251,0), (.031,.074,.685), .007)
        box('Rückstrahler', lens, (s*.71,.251,0), (.01,.034,.256))
        box('Schmutzfänger', rubber, (s*.55,.215,-1.18), (.251,.282,.025))

    # Battery compartment, removable lids, charge socket and recessed vents.
    box('Heckkasten', coat, (0,.606,-.935), (.842,.275,.714), .018)
    box('Deckelfuge', rubber, (0,.753,-.948), (1.318,.023,.665), .009)
    box('Wartungshaube', coat, (0,.78,-.946), (1.321,.041,.664), .013)
    box('Antirutschmatte', rubber, (0,.805,-.938), (.853,.013,.51), .004)
    for s in (-1,1):
        for i in range(5):
            box('Lüftungsschlitz', rubber, (s*.692,.699,-.866+i*.071), (.009,.061,.033), .003)
        box('Ladesteckdose', rubber, (s*.692,.668,-1.17), (.019,.108,.13), .009)
        rod('Schutzkappe', metal, (s*.7,.667,-1.17), (s*.71,.667,-1.17), .036, 10)
        box('Haubenverschluss', rubber, (s*.59,.765,-.928), (.049,.091,.069), .006)
        box('Sicherungsbügel', metal, (s*.59,.806,-.928), (.044,.017,.041))
    box('Spritzwand', coat, (0,.558,.92), (.861,.369,.845), .016)
    shell('Bughaube', coat, 0, 1.318, [
        (.727,.4), (.727,1.28), (.76,1.28), (.83,1.18), (.91,.514), (.88,.4)], .012)
    for s in (-1,1):
        box('Haubenscharnier', metal, (s*.47,.789,1.254), (.136,.046,.039), .007)
        box('Zierleiste', rubber, (s*.663,.773,.77), (.014,.027,.589))
        # Black fleet numerals, upright from either side of the hood.
        for digit, outline in (
            ('1', [(-.06,.705),(-.035,.728),(-.019,.728),(-.019,.662),(-.039,.662),
                   (-.039,.705),(-.05,.696)]),
            ('7', [(-.003,.728),(.054,.728),(.054,.712),(.029,.662),(.008,.662),
                   (.034,.712),(-.003,.712)])):
            shell('Fuhrparknummer '+digit, rubber, s*.691, .006, [(h,.807-s*dz) for dz,h in outline], 0)
        box('Seitenblinker', rubber, (s*.692,.623,1.208), (.015,.069,.113), .005)
        box('Blinkerglas', coat, (s*.702,.623,1.208), (.014,.049,.091), .005)

    # Replaceable collision bars, lamps, black-on-amber safety chevrons.
    box('Frontpuffer', rubber, (0,.355,1.358), (1.422,.235,.164), .026)
    box('Heckpuffer', rubber, (0,.345,-1.315), (1.412,.228,.135), .024)
    box('Kühlergitter', rubber, (0,.598,1.345), (.614,.184,.023), .009)
    for i in range(3):
        box('Kühlerlamelle', metal, (0,.544+i*.052,1.36), (.545,.013,.012))
    for s in (-1,1):
        box('Scheinwerfergehäuse', rubber, (s*.493,.601,1.314), (.259,.165,.062), .009)
        box('Scheinwerfer', lens, (s*.457,.606,1.346), (.139,.099,.022), .008)
        box('Blinker', coat, (s*.578,.606,1.346), (.052,.099,.024), .008)
        box('Rücklichtgehäuse', rubber, (s*.499,.574,-1.312), (.269,.141,.064), .009)
        box('Schlusslicht', red, (s*.534,.578,-1.346), (.154,.088,.022), .008)
        box('Rückfahrlicht', lens, (s*.408,.578,-1.346), (.063,.088,.022), .007)
        for z in (-1.386,1.444):
            box('Warnfeld', coat, (s*.47,.351,z), (.399,.136,.011))
            for i in range(3):
                x = s*(.34+.121*i)
                api.beam('Schraffur', rubber, (x-.034*s,.295,z+(.007 if z>0 else -.007)),
                         (x+.034*s,.407,z+(.007 if z>0 else -.007)), .008,.054)

    # Open clevis, cross pin and manual release lever.
    box('Zugmaulträger', metal, (0,.325,-1.389), (.256,.26,.061), .009)
    for h in (.245,.385):
        box('Zugmaul', rubber, (0,h,-1.484), (.216,.048,.215), .012)
    rod('Kupplungsbolzen', metal, (0,.183,-1.497), (0,.461,-1.497), .033, 10)
    rod('Entriegelung', metal, (0,.444,-1.497), (.188,.509,-1.497), .015, 8)
    rod('Griffstück', red, (.142,.493,-1.497), (.257,.534,-1.497), .024, 8)
    box('Kupplungsblech', coat, (0,.579,-1.311), (.696,.233,.051), .01)
    box('Rückstrahler', red, (0,.596,-1.341), (.374,.035,.012))

    # Open, unoccupied driving position. Bolsters and a reclined backrest
    # outline the seat against the far side of the apron.
    x = ANCHORS['seat'][0]
    box('Sitzsockel', rubber, (x,.621,-.322), (.419,.171,.462), .015)
    for s in (-1,1):
        box('Sitzschiene', metal, (x+s*.149,.72,-.332), (.041,.032,.475), .006)
    box('Sitzpolster', rubber, (x,.792,-.315), (.507,.12,.485), .043)
    box('Rückenlehne', rubber, (x,1.069,-.562), (.519,.568,.127), .046, angle=-.17)
    for s in (-1,1):
        box('Seitenwange', rubber, (x+s*.219,.844,-.329), (.081,.099,.401), .025, segments=1)
        box('Lehnenwange', rubber, (x+s*.212,1.064,-.505), (.089,.456,.094), .026, angle=-.17, segments=1)
    for i in range(3):
        box('Lehnenpolster', rubber, (x,.96+i*.097,-.479-i*.0166), (.324,.084,.042), .009, angle=-.17)
    box('Gurtschloss', red, (x-.269,.839,-.43), (.045,.097,.046), .007)
    box('Fußraum', rubber, (0,.529,.137), (.835,.018,.462))
    for dx in (-.098,.089):
        box('Pedal', metal, (x+dx,.564,.322), (.093,.036,.16), .005, angle=-.32)
    shell('Instrumentenpult', rubber, x, .575, [
        (.813,.376), (.918,.321), (1.017,.416), (1.017,.545), (.895,.616), (.809,.513)], .012)
    box('Anzeige', metal, (x,.963,.363), (.209,.081,.013), .003, angle=.8)
    hub = Vector((x,1.155,.187))
    axis = Vector((0,.77,-.64)).normalized()
    rod('Lenksäule', rubber, (x,.827,.461), hub, .044, 10)
    api.ring('Lenkrad', rubber, hub, axis, .184,.019, 24, 6)
    for i in range(3):
        a = i*tau/3 + tau/4
        end = hub + (X*cos(a)+axis.cross(X)*sin(a))*.182
        rod('Speiche', rubber, hub, end, .014, 6)
    rod('Hupe', metal, hub, hub+axis*.031, .046, 12)
    box('Bedienkonsole', coat, (.217,.67,-.108), (.239,.261,.421), .023)
    box('Schaltkulisse', rubber, (.218,.811,-.108), (.196,.023,.367), .008)
    rod('Fahrhebel', metal, (.203,.817,-.053), (.203,.941,.005), .014, 8)
    rod('Hebelgriff', rubber, (.203,.92,-.005), (.203,.985,.024), .032, 10)
    rod('Nothalt', red, (.229,.822,-.215), (.229,.863,-.215), .035, 10)

    # Hand grips on the cowl, rear luggage guard and unlit amber beacon.
    for s in (-1,1):
        # Sweep a round handle between the two bosses on the sloping bonnet.
        points = []
        for h,z,a in ((.869,.509,0), (1.016,.509,0), (1.042,.52,.785), (1.052,.545,1.571),
                      (1.052,.797,1.571), (1.042,.822,2.356), (1.016,.833,3.142), (.847,.833,3.142)):
            for i in range(8):
                r = .019*sin(i*tau/8)
                points.append((s*.557+.019*cos(i*tau/8),h-r*sin(a),z+r*cos(a)))
        faces = api.bridge(8,8) + [tuple(range(8)), tuple(range(56,64))]
        api.part('Haltegriff', rubber, points, faces, smooth=True)
        rod('Heckbügel', rubber, (s*.557,.778,-1.165), (s*.557,.996,-1.165), .022, 8)
    rod('Heckbügel', rubber, (-.575,.981,-1.165), (.575,.981,-1.165), .022, 8)
    mast = (.468,0,-.741)
    api.lathe('Leuchtenträger', rubber, mast, Y, [
        (.797,.053), (.874,.053), (.887,.026), (1.466,.026), (1.495,.079), (1.523,.079)], 12)
    api.lathe('Kennleuchte', coat, mast, Y, [
        (1.521,.072), (1.535,.073), (1.542,.067), (1.612,.067), (1.632,.054), (1.64,.031)], 16)
