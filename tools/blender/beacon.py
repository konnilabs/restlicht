"""Shielded, steady amber apron marker. Dimensions measured from the pavement."""

from math import cos, sin, tau

ANCHORS = {
    'floor': (0, 0, 0),
    'apron': (0, 0, 0),
    'lens': (0, 1.89, 0),
    'cap': (0, 2, 0),
}
COLLISION = []


def beacon(api):
    steel = api.paint('BeaconSteel', '8c9daa', .55, .39)
    amber = api.paint('BeaconLens', 'ff9132', .03, .17, 2.4)

    def turning(name, mat, profile, segments):
        # Index the first meridian along X. The four bolts then sit midway
        # along the foot's diagonals and clear the cast shoulder.
        points = [(r*cos(tau*j/segments), y, -r*sin(tau*j/segments))
                  for y, r in profile for j in range(segments)]
        faces = api.bridge(segments, len(profile))
        faces.extend([tuple(reversed(range(segments))),
                      tuple(range(len(points) - segments, len(points)))])
        obj = api.part(name, mat, points, faces, smooth=True)
        # Split normals at steps, but keep the cylindrical surfaces smooth.
        for edge in obj.data.edges:
            i, j = edge.vertices
            edge.use_edge_sharp = i // segments == j // segments

    turning('Druckgussfuß mit Schaft und Kragen', steel, [
        (0, .210), (.038, .210), (.047, .201), (.047, .139),
        (.188, .117), (.215, .105), (.215, .092),
        (1.726, .092), (1.799, .155), (1.823, .155), (1.831, .147),
    ], 16)
    for x in (-.121, .121):
        for z in (-.121, .121):
            api.rod('Sechskantanker', steel, (x, .045, z), (x, .064, z), .017, 6)

    # The lens seats under both lips. Six guard bars leave a clear view
    # through their west-facing gap towards the terminal.
    turning('Prismenlinse', amber, [
        (1.830, .116), (1.84, .123), (1.89, .125),
        (1.94, .123), (1.950, .116),
    ], 20)
    for j in range(6):
        angle = tau*(j + .5)/6
        x, z = .138*cos(angle), .138*sin(angle)
        api.rod('Schutzkorbstab', steel, (x, 1.825, z), (x, 1.955, z), .007, 6)

    turning('Tropfkappe', steel, [
        (1.949, .166), (1.971, .166), (1.996, .095), (2, .04),
    ], 20)
