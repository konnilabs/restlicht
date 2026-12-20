"""Terminal B linear luminaires. Pivot on the underside of the opal lens."""

ANCHORS = {
    'light': (0, 0, 0),
    'left': (-1.44, 0, 0),
    'right': (1.44, 0, 0),
    'mountL': (-.97, .0915, 0),
    'mountR': (.97, .0915, 0),
}
COLLISION = []


def lightstrip(api):
    frame = api.paint('StripFrame', 'c5d0d5', .48, .42)
    clip = api.paint('StripClip', '465871', .29, .51)
    lens = api.paint('StripDiffuser', 'd7edff', 0, .49, 1.32)
    for mat in (frame, clip, lens):
        mat.use_backface_culling = True

    def profile(name, mat, x, length, side):
        # Mirror the half section across the centre of the extrusion.
        api.shell(name, mat, x, length, side + [(y, -z) for y, z in reversed(side)], 0)

    # A continuous milky cover returns into the recess under the aluminium
    # lip. Keep the centre flat and the shoulders soft in raking views.
    profile('Opalwanne', lens, 0, 2.88, [
        (0,.048), (.002,.055), (.007,.061), (.014,.064), (.031,.064)])
    profile('Leuchtenprofil', frame, 0, 2.896, [
        (.026,.069), (.031,.074), (.041,.074), (.046,.062),
        (.055,.062), (.055,.069), (.059,.069), (.064,.062)])
    api.box('Schattennut', clip, (0,.049,0), (2.90,.006,.127))

    for s in (-1, 1):
        # The dark joint separates the snap-on cap from the long channel.
        profile('Dichtung', clip, s*1.445, .010, [
            (.003,.056), (.012,.066), (.03,.071), (.043,.071), (.061,.062)])
        profile('Endkappe', frame, s*1.47, .04, [
            (.003,.055), (.010,.067), (.032,.076), (.046,.076), (.063,.063)])
        api.rod('Verschluss', clip, (s*1.466,.005,0), (s*1.466,.001,0), .010, 8)

        # Two pressed-steel saddles hug the top rail. Both mounting shoes
        # meet the underside of the transverse beam at exactly 6.543 m.
        x = s*.97
        profile('Montageschuh', clip, x, .13, [
            (.079,.073), (.085,.090), (.0915,.090)])
        profile('Federbügel', frame, x, .078, [
            (.043,.071), (.048,.084), (.063,.084), (.082,.054)])
        for side in (-1, 1):
            api.rod('Federstift', clip, (x,.055,side*.078), (x,.055,side*.088), .010, 6)
