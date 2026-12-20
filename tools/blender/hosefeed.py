"""138 mm branch feeding the wall-mounted reel. +Z points into the room."""

from math import cos, sin, tau

ANCHORS = {
    'wall': (0, 0, 0),
    'left': (-.75, 0, 0), 'right': (.75, 0, 0),
    'inlet': (0, 0, .132),
    'clampL': (-.46, 0, .132), 'clampR': (.46, 0, .132),
}
COLLISION = []  # Fits the existing wall margin of 300 mm.


def hosefeed(api):
    red = api.paint('FeedEnamel', 'ab4d37', .24, .47)
    iron = api.paint('FeedFlange', '485462', .39, .44)
    zinc = api.paint('FeedBolt', 'c5d0d5', .47, .32)
    yellow = api.paint('FeedMark', 'deb668', .09, .54)
    # Both the saddle in hosereel and the rubber inserts of pipeclamp have
    # 12 flats of exactly this registration, 132 mm ahead of the back plane.
    points = []
    for side in (-1, 1):
        for j in (range(8, -1, -1) if side < 0 else range(9)):
            a = tau*j/32
            for i in range(12):
                t = tau*i/12
                r = .11 + .069*cos(t)
                points.append((side*(.64+r*sin(a)), .069*sin(t), .022+r*cos(a)))
    api.part('Umlaufrohr', red, points, api.bridge(12, 18), smooth=True)
    for side in (-1, 1):
        x = side*.75
        # The flange and bolts seat directly against the concrete.
        api.lathe('Wandflansch', iron, (x,0,0), api.Z,
                  [(0,.106),(.003,.11),(.018,.11),(.021,.107),(.021,.082),
                   (.027,.078),(.032,.077),(.032,.068)], 24)
        for j in range(8):
            a = tau*(j+.5)/8
            px, py = x+.094*cos(a), .094*sin(a)
            api.rod('Scheibe', zinc, (px,py,.021), (px,py,.024), .012, 10)
            api.rod('Ankerschraube', iron, (px,py,.024), (px,py,.031), .009, 6, .001)
        api.lathe('Rohrkupplung', iron, (side*.61,0,.132), api.X,
                  [(-.03,.068),(-.029,.075),(-.025,.078),(.025,.078),(.029,.075),(.03,.068)], 12)
        for s in (-1, 1):
            api.rod('Spannring', zinc, (side*.61+s*.016,0,.132),
                    (side*.61+s*.021,0,.132), .079, 12)
        for j in (0,1):
            u = side*(.29+j*.046)
            api.rod('Fließkennzeichnung', yellow, (u,0,.132), (u+side*.022,0,.132), .070, 12)
