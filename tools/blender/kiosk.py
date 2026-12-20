"""Recessed airport newsstand. Origin on the wall, passenger side +Z."""

ANCHORS = {
    'wall': (0, 0, 0),
    'print': (0, 1.305, .088),
    'status': (-1.24, .015, .068),
    'lock': (0, -1.486, .099),
}
COLLISION = []  # The entire facade is within the existing wall margin.


def kiosk(api):
    box, rod, shell = api.box, api.rod, api.shell
    frame = api.paint('KioskFrame', '1d3343', .21, .46)
    alloy = api.paint('KioskAlloy', 'a4b3bd', .33, .45)
    ink = api.paint('KioskPrint', 'ffffff', 0, .63)
    for mat in (frame, alloy, ink):
        mat.use_backface_culling = True

    def sign(name, origin, w, h, rect):
        # Pixel coordinates of the shared canvas, with half a gutter on each side.
        x, y, z = origin
        points = [(x+sx*w/2, y+sy*h/2, z) for sx, sy in ((-1,-1), (1,-1), (1,1), (-1,1))]
        l, top, r, bottom = rect
        uv = [(u/2048, 1-v/384) for u, v in ((l,bottom), (r,bottom), (r,top), (l,top))]
        api.part(name, ink, points, [(0,1,2,3)], uv=uv)

    # A continuous back pan fills the shadow gaps between profiled shutter slats.
    box('Schattenblech', frame, (0,-.27,.011), (4.72,2.60,.022))
    for j in range(30):
        y = -1.395 + j*.081
        shell('Rollladenprofil', alloy, 0, 4.528,
              [(y,.020), (y,.034), (y+.005,.040), (y+.019,.041),
               (y+.062,.038), (y+.074,.034), (y+.078,.028), (y+.078,.020)], 0)

    # A dark, rolled edge and two slim inlays wrap around the printed panel.
    box('Schildkasten', frame, (0,1.305,.043), (4.80,.54,.086), .007)
    for s in (-1, 1):
        box('Klemmprofil', frame, (0,1.305+s*.235,.088), (4.798,.068,.020), .004)
        box('Zierkante', alloy, (0,1.305+s*.229,.099), (4.762,.009,.002))
        box('Blendenabschluss', frame, (s*2.365,1.305,.09), (.067,.405,.018), .003)
    sign('Presse und Zeitschriften', ANCHORS['print'], 4.67, .404, (24,20,2024,192))

    # Each guide overlaps the shutter edge. Screws have a dark slotted head.
    for s in (-1, 1):
        x = s*2.322
        box('Führungsschiene', frame, (x,-.27,.033), (.156,2.61,.066), .004)
        box('Edelstahlprofil', alloy, (x,-.27,.066), (.106,2.597,.012), .003)
        box('Bürstendichtung', frame, (s*2.246,-.27,.052), (.023,2.60,.016))
        box('Stoßschutz', frame, (x,-1.45,.073), (.146,.248,.028), .004)
        for y in (-1.226, -.785, -.151, .423, .927):
            rod('Senkschraube', alloy, (x,y,.071), (x,y,.076), .01, 8)
            box('Schlitz', frame, (x,y,.076), (.012,.003,.001))

    # Closed bottom rail, finger pulls and keyed latch.
    box('Abschlussprofil', alloy, (0,-1.477,.038), (4.504,.163,.076), .005)
    box('Bodenlippe', frame, (0,-1.56,.032), (4.50,.03,.064), .004)
    box('Anschlag', frame, (0,-1.408,.076), (4.498,.013,.012))
    for s in (-1, 1):
        x = s*1.14
        box('Griffmulde', frame, (x,-1.474,.079), (.29,.081,.009), .003)
        shell('Zuggriff', alloy, x, .27, [(-1.442,.081), (-1.442,.092), (-1.465,.096),
              (-1.465,.100), (-1.434,.096), (-1.434,.081)], 0)
    x, y, z = ANCHORS['lock']
    box('Schlossplatte', frame, (x,y,.077), (.168,.117,.013), .005)
    rod('Zylinder', alloy, (x,y,.081), (x,y,z), .038, 16, .002)
    box('Schlüsselloch', frame, (x,y,.0995), (.006,.042,.001))

    # Label carrier with two clips, fastened to a single shutter profile.
    x, y, z = ANCHORS['status']
    box('Emailleschild', frame, (x,y,.053), (.616,.168,.028), .005)
    sign('Geschlossen', ANCHORS['status'], .592, .154, (16,220,608,374))
    for s in (-1,1):
        box('Haltelasche', alloy, (x+s*.246,y+.084,.055), (.032,.047,.03), .003)
        rod('Niet', frame, (x+s*.246,y+.089,.069), (x+s*.246,y+.089,.074), .008, 8)

    # The key switch is set into the right-hand guide, just above waist level.
    x, y = 2.322, -.471
    box('Schalterrahmen', frame, (x,y,.077), (.125,.186,.018), .004)
    sign('Schalterstellungen', (x,y,.087), .112,.154, (680,220,792,374))
    rod('Schlüsselschalter', alloy, (x,y-.012,.085), (x,y-.012,.097), .029, 16, .002)
    box('Schlüsselschlitz', frame, (x,y-.012,.097), (.004,.033,.002))
