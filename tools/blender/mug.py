"""Thrown stoneware mug. The reader sits at +Z, the handle points to +X."""

from math import cos, sin, tau

from mathutils import Vector


ANCHORS = {
    'tabletop': (0,0,0),
    'rim': (0,.108,.0435),
    'inside': (0,.011,0),
    'handle': (.080,.062,0),
}
COLLISION = []  # Entirely within the existing desktop.


def mug(api):
    glaze = api.paint('MugGlaze','f2ebdd',.015,.26)
    trim = api.paint('MugTrim','295472',.035,.22)
    foot = api.paint('MugFoot','bb9168',0,.86)
    for mat in (glaze,trim,foot):
        mat.use_backface_culling = True

    # The wall returns down to the inside floor. Only the fired-clay
    # foot touches the desk, leaving a small recess under the base.
    api.lathe('Standring',foot,(0,0,0),api.Y,[
        (.005,.029),(.0007,.029),(0,.030),(0,.034),(.005,.035)],20,True)
    cup = api.lathe('Steinzeug',glaze,(0,0,0),api.Y,[
        (.004,.033),(.0045,.0355),(.006,.0375),(.009,.039),
        (.014,.0398),(.025,.0406),(.055,.0424),(.085,.0441),(.104,.045),
        (.104,.041),(.08,.0399),(.048,.038),(.023,.0363),
        (.017,.035),(.013,.032),(.011,.026)],32)
    # The hidden closing face under the rim should not bend the normals
    # of the straight ceramic walls towards the overhead light.
    for face in cup.data.polygons:
        if face.center.z > .1039:
            face.use_smooth = False
    # A glazed rolled lip, tangent to the lightly flared body.
    api.lathe('Glasierter Trinkrand',trim,(0,0,0),api.Y,[
        (.102,.0445),(.103,.04535),(.1055,.046),(.1073,.0453),
        (.108,.0435),(.1073,.0417),(.1055,.0406),(.102,.04125)],32,True)

    # Sweep an oval handle along a D-shaped path in the XY plane. The
    # cross-section broadens into the two thumb-pressed attachment points.
    path = [
        # axis X, axis Y, in-plane radius, depth radius
        (.042,.084,.0092,.010),(.045,.084,.0087,.0095),
        (.049,.0855,.0067,.008),(.053,.0865,.0058,.0077),
        (.057,.087,.0056,.0075),(.061,.087,.0055,.0074),
        (.065,.0862,.0054,.0073),(.0684,.0843,.0054,.0073),
        (.071,.0813,.0054,.0073),(.073,.077,.0054,.0074),
        (.074,.071,.0055,.0076),
        (.0745,.062,.0055,.0076),(.074,.052,.0054,.0075),
        (.072,.043,.0053,.0075),(.068,.036,.0052,.0074),
        (.065,.0327,.0052,.0074),(.061,.0297,.0052,.0074),
        (.055,.026,.0053,.0075),(.048,.0233,.0058,.0075),
        (.044,.022,.0066,.008),(.041,.022,.0079,.009),
        (.0385,.022,.0086,.0095),
    ]
    n = 10
    points = []
    for i,(x,y,r,d) in enumerate(path):
        a,b = path[max(i-1,0)],path[min(i+1,len(path)-1)]
        out = Vector((a[1]-b[1],b[0]-a[0],0)).normalized()
        for j in range(n):
            angle = j*tau/n
            points.append(Vector((x,y,d*sin(angle))) + out*(r*cos(angle)))
    caps = [tuple(range(n)),tuple(range(len(points)-n,len(points)))]
    api.part('Angesetzter Henkel',glaze,points,caps+api.bridge(n,len(path)),smooth=True)
