"""Reinforced grille in front of the light well. The wall is at local Z=0."""

ANCHORS = {
    'wall': (0, 0, 0),
    'first': (-1.14, 0, .19),
    'last': (1.128, 0, .19),
    'light': (0, 0, .13),
}
COLLISION = []


def shaft(api):
    box, rod = api.box, api.rod
    frame = api.paint('ShaftFrame', '48576a', .36, .51)
    dark = api.paint('ShaftBar', '263543', .28, .54)
    steel = api.paint('ShaftSteel', 'b2bec4', .48, .38)
    seal = api.paint('ShaftSeal', '131b22', .06, .74)

    # Leave a channel for the existing wall strip at +470 mm behind each jamb.
    for s in (-1, 1):
        x = s*1.225
        box('Montagefuß', seal, (x,-.15,.019), (.123,1.15,.038), .004)
        box('Montagefuß oben', seal, (x,.60,.019), (.123,.17,.038), .004)
    box('Sturzauflage', seal, (0,.669,.019), (2.34,.04,.038), .004)
    box('Brüstungsauflage', seal, (0,-.69,.019), (2.34,.074,.038), .004)

    # Continuous folded returns. Each section gives half-width, lower edge,
    # upper edge and distance from the concrete. The light panel fits inside.
    def surround(name, material, profile):
        verts = [(x,y,z) for w,b,t,z in profile for x,y in ((-w,b),(w,b),(w,t),(-w,t))]
        api.part(name, material, verts, api.bridge(4, len(profile), True))

    surround('Stahlzarge', frame, [
        (1.294,-.734,.694,.032), (1.30,-.74,.70,.038), (1.30,-.74,.70,.054),
        (1.279,-.719,.693,.069), (1.279,-.719,.693,.196), (1.269,-.709,.688,.211),
        (1.182,-.656,.652,.211), (1.158,-.648,.648,.173), (1.158,-.648,.648,.032)])
    surround('Falzdichtung', seal, [
        (1.292,-.732,.697,.059), (1.292,-.732,.697,.073), (1.272,-.712,.687,.073),
        (1.272,-.712,.687,.059)])
    surround('Kantenschutz', steel, [
        (1.287,-.727,.698,.176), (1.287,-.727,.698,.185), (1.272,-.712,.688,.185),
        (1.272,-.712,.688,.176)])
    surround('Anschlag Leuchtplatte', seal, [
        (1.164,-.654,.654,.119), (1.164,-.654,.654,.137), (1.155,-.645,.645,.137),
        (1.156,-.646,.646,.119)])

    # The 162 mm pitch, 53 mm uprights and 84 mm rails define the light
    # apertures. Keep the fasteners within the silhouettes of the rails.
    for i in range(15):
        x = ANCHORS['first'][0] + i*.162
        box('Gitterstab', dark, (x,0,.19), (.053,1.34,.054), .004)
        # A rear flange leaves the original 15 mm air gap to the luminous face.
        box('Flansch', dark, (x,0,.155), (.043,1.332,.020), .002)
        rod('Nietkopf', steel, (x,0,.221), (x,0,.232), .011, 10, .002)
    for y in (-.630, 0, .635):
        box('Querträger', frame, (0,y,.202), (2.42,.084,.040), .005)
        box('Steg', dark, (0,y-.029,.222), (2.36,.006,.003), .001)

    def bolt(x, y):
        rod('Unterlegscheibe', seal, (x,y,.224), (x,y,.230), .027, 16, .001)
        rod('Sechskantschraube', steel, (x,y,.229), (x,y,.240), .020, 6, .002)

    # Each gusset wraps around the clear rectangle, with clipped corners and
    # a diagonal transition between the two legs of the angle.
    profile = [(.022,0), (.268,0), (.29,.022), (.29,.063), (.268,.085),
               (.148,.085), (.108,.125), (.108,.248), (.086,.27), (.022,.27),
               (0,.248), (0,.022)]
    n = len(profile)
    for sx in (-1, 1):
        box('Lasche Mittelsteg', steel, (sx*1.211,0,.218), (.108,.084,.016), .004)
        bolt(sx*1.219, 0)
        for sy in (-1, 1):
            edge = .684 if sy == 1 else .691
            def at(u, v, z):
                return (sx*(1.275-u), sy*(edge-v), z)
            vertices = [at(u, v, z) for z in (.210, .226) for u, v in profile]
            faces = api.bridge(n, 2) + [tuple(range(n)), tuple(range(n, 2*n))]
            api.part('Ecklasche', steel, vertices, faces, .004)
            for u, v in ((.05,.043), (.235,.043), (.054,.212)):
                x, y, _ = at(u, v, 0)
                bolt(x, y)
