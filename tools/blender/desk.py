"""Twin workstation, in metres. +Z is the working edge, -Z the screen rail."""

ANCHORS = {
    'floor': (0, 0, 0),
    'tabletop': (0, .79, 0),
    'left': (-.8, .79, 0), 'right': (.8, .79, 0),
    'frontL': (-1.57, 0, .364), 'frontR': (1.57, 0, .364),
    'rearL': (-1.57, 0, -.338), 'rearR': (1.57, 0, -.338),
}


def collision(api):
    return [api.box_collider((0, .395, .035), (3.48, .79, 1.03))]


def desk(api):
    paint, box, rod = api.paint, api.box, api.rod
    top = paint('DeskLaminate', 'd4d7d4', .03, .57)
    frame = paint('DeskFrame', '98adba', .28, .43)
    steel = paint('DeskSteel', 'cbdbde', .56, .28)
    trim = paint('DeskTrim', '354556', .04, .63)
    for mat in (top, frame, steel, trim):
        mat.use_backface_culling = True

    # Double lip with a shadow gap. The rear 50 mm accepts the partition posts
    # and leaves the clamp pads resting flat at exactly 790 and 696.5 mm.
    box('HPL-Verbundplatte', top, (0,.769,.035), (3.48,.042,1.03), .007)
    box('Umleimer', frame, (0,.745,.035), (3.478,.008,1.028), .002)
    box('Kantenschutz', trim, (0,.735,.035), (3.466,.014,1.016), .004)
    box('Torsionskasten', frame, (0,.71225,.035), (3.45,.0315,1.01), .004)
    box('Kabelwanne', trim, (0,.585,-.39), (2.99,.018,.118), .003)
    box('Kabelkanal hinten', frame, (0,.635,-.445), (3,.119,.012), .003)
    box('Umfalzung', steel, (0,.615,-.328), (2.99,.014,.017), .004)
    for i in range(-13, 14):
        box('Kanalsteg', frame, (i*.11,.597,-.331), (.078,.039,.008), .003)

    for s in (-1, 1):
        x = s*1.57
        # Independently adjustable levelling feet with steel spindles.
        for z in (-.338,.364):
            rod('Gleitfuß', trim, (x,0,z), (x,.013,z), .036, 16, .002)
            rod('Gewinde', steel, (x,.013,z), (x,.031,z), .009, 10)
            rod('Kontermutter', frame, (x,.017,z), (x,.026,z), .017, 6)
        api.shell('T-Fuß', frame, x, .092, [
            (.026,-.386),(.053,-.383),(.069,-.287),(.079,-.162),
            (.079,.174),(.068,.31),(.053,.405),(.026,.412)], .006)
        for z in (-.387,.414):
            box('Endkappe', trim, (x,.04,z), (.089,.027,.014), .004)
        box('Innenprofil', steel, (x,.244,-.048), (.068,.34,.171), .013)
        box('Gleitring', trim, (x,.355,-.048), (.088,.017,.19), .006)
        box('Außenprofil', frame, (x,.521,-.048), (.087,.323,.187), .012)
        box('Plattenträger', trim, (x,.6765,.012), (.133,.04,.809), .007)
        for z in (-.104,.008):
            box('Längssicke', trim, (x+s*.0435,.516,z), (.001,.305,.005))
            for y in (.39,.645):
                rod('Rosette', steel, (x+s*.042,y,z), (x+s*.047,y,z), .012, 12, .001)
                rod('Innensechskant', trim, (x+s*.047,y,z), (x+s*.0474,y,z), .005, 6)

        # Two recessed brush strips sit behind the monitor stands.
        x = s*.82
        box('Einbauprofil', frame, (x,.79,-.397), (.361,.002,.091), .001)
        box('Bürstenleiste', trim, (x,.791,-.395), (.34,.002,.036), .001)
        box('Verschluss', steel, (x,.791,-.428), (.347,.002,.023), .001)
        for i in range(-4, 5):
            box('Lamelle', frame, (x+i*.036,.792,-.395), (.003,.001,.031))
