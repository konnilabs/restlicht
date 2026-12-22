"""Freestanding office cooler in metres. +Z points into the aisle."""

from math import cos, sin, tau

FEET = {
    'frontL': (-.166,0,.127), 'frontR': (.166,0,.127),
    'rearL': (-.166,0,-.183), 'rearR': (.166,0,-.183),
}
ANCHORS = {
    'floor': (0,0,0), 'bottle': (0,1.205,-.045),
    'waterline': (0,1.121,.097), 'tray': (0,.542,.16),
    'tapL': (-.078,.733,.158), 'tapR': (.078,.733,.158), **FEET,
}


def collision(api):
    return [api.box_collider((0,.7175,0),(.45,1.435,.48))]


def rounded(w, d, r, steps):
    for i, (sx, sz) in enumerate(((1,1),(-1,1),(-1,-1),(1,-1))):
        for j in range(steps+1):
            t = (i+j/steps)*tau/4
            yield sx*(w/2-r)+r*cos(t), sz*(d/2-r)+r*sin(t)


def cooler(api):
    ivory = api.paint('CoolerIvory', 'e4e6df', .018, .41)
    trim = api.paint('CoolerTrim', '586571', .08, .39)
    bottle = api.paint('CoolerBottle', '79bad4', .015, .18)
    for mat in (ivory,trim,bottle):
        mat.use_backface_culling = True

    def loft(name, mat, sections, front=False, hollow=False, steps=2):
        points = []
        for pos,c,w,d,r in sections:
            for x,v in rounded(w,d,r,steps):
                points.append((x,c+v,pos) if front else (x,pos,c+v))
        n = len(points)//len(sections)
        faces = api.bridge(n,len(sections),hollow)
        if not hollow:
            faces += [tuple(range(n)),tuple(range(len(points)-n,len(points)))]
        return api.part(name,mat,points,faces)

    def decal(name, center, width, height, region, side=0):
        x,y,z = center
        a,b,w,h = region
        points,pages = [],[]
        for dx,dy in rounded(width,height,.004,2):
            points.append((x,y+dy,z-side*dx) if side else (x+dx,y+dy,z))
            pages.append(((a+w*(dx/width+.5))/512,1-(b+h*(.5-dy/height))/256))
        api.part(name,trim,points,[tuple(range(len(points)))],uv=pages)

    def swatch(obj, u):
        layer = obj.data.uv_layers.new(name='Screen')
        for loop in layer.data:
            loop.uv = (u/512,1-208/256)

    # Recessed floor pads, a dark toe kick and the rounded compressor housing.
    for x,_,z in FEET.values():
        api.box('Gummifuß',trim,(x,.011,z),(.054,.022,.054))
    loft('Sockel',trim,[
        (.018,-.033,.391,.362,.024),(.046,-.033,.402,.38,.03),(.052,-.033,.427,.401,.03)
    ])
    loft('Rückwand',ivory,[
        (.049,-.079,.417,.311,.025),(.061,-.079,.44,.322,.03),
        (.90,-.079,.44,.322,.03),(.915,-.079,.432,.313,.025)
    ])
    # The outer moulding rolls back into a real 105 mm deep filling bay.
    loft('Formteil mit Ausgabemulde',ivory,[
        (.071,.485,.44,.864,.029),(.152,.485,.45,.864,.038),
        (.174,.485,.442,.86,.036),(.181,.485,.43,.85,.033),
        (.181,.695,.348,.372,.042),(.169,.695,.333,.354,.038),
        (.076,.695,.326,.35,.035),
    ],front=True,hollow=True,steps=3)
    loft('Rückspritzschutz',trim,[
        (.079,.695,.329,.353,.034),(.086,.695,.325,.35,.031)
    ],front=True)
    loft('Wartungsklappe',ivory,[
        (.179,.281,.391,.403,.023),(.19,.281,.389,.4,.022),(.196,.281,.376,.39,.018)
    ],front=True)
    api.box('Griffmulde',trim,(0,.453,.197),(.134,.016,.005),.002)
    api.box('Griffsteg',ivory,(0,.46,.201),(.138,.008,.01),.002)
    decal('Geräteplakette',(0,.381,.1975),.136,.043,(8,144,234,74))
    for sign in (-1,1):
        decal('Seitliche Luftschlitze',(sign*.221,.242,-.07),.228,.123,(8,8,232,124),sign)
    decal('Luftgitter',(0,.168,.1975),.282,.097,(256,8,248,86))
    loft('Deckplatte',ivory,[
        (.909,-.029,.439,.41,.035),(.927,-.029,.446,.416,.037),
        (.94,-.029,.427,.399,.034)
    ])

    # Drip tray and removable grate. Each bar spans the dark well.
    loft('Tropfschale',trim,[
        (.491,.154,.296,.149,.023),(.521,.154,.33,.172,.03),
        (.539,.154,.33,.172,.028),(.539,.154,.297,.148,.019),
        (.522,.154,.292,.143,.016)
    ])
    for i in range(-7,8):
        api.box('Abtropfsteg',ivory,(i*.019,.536,.154),(.010,.012,.149 if abs(i)<7 else .136))
    for i,x in enumerate((-.078,.078)):
        # Inlet collar, valve, outlet ferrule and a folded paddle with a
        # small overhanging lip. The two paddles carry red and blue insets.
        api.rod('Anschlussflansch',ivory,(x,.797,.082),(x,.797,.1),.039,12,.003)
        api.rod('Ventilrohr',ivory,(x,.797,.094),(x,.797,.163),.023,10)
        api.rod('Mischkörper',ivory,(x,.762,.158),(x,.821,.158),.025,12)
        api.rod('Auslauf',trim,(x,.733,.158),(x,.763,.158),.014,10)
        api.lathe('Auslaufhülse',ivory,(x,0,.158),api.Y,[
            (.737,.013),(.739,.017),(.756,.017),(.763,.021),(.763,.013)
        ],10,True)
        api.rod('Stößel',trim,(x,.82,.158),(x,.849,.158),.011,8)
        api.rod('Kippachse',trim,(x-.037,.843,.154),(x+.037,.843,.154),.008,8)
        api.shell('Druckhebel',trim,x,.066,[
            (.829,.131),(.851,.131),(.857,.21),(.854,.218),
            (.823,.218),(.82,.208),(.835,.203),(.84,.156)
        ],0)
        key = api.box('Tastenauflage',trim,(x,.858,.182),(.062,.006,.064),.002)
        swatch(key,300 if i == 0 else 369)
        decal('Temperatursymbol',(x,.838,.219),.058,.026,(258+i*124,112,112,50))

    # Neck receiver, flexible seal and the upside-down blow-moulded bottle.
    p = (0,0,-.045)
    api.lathe('Flaschenaufnahme',ivory,p,api.Y,[
        (.936,.102),(.948,.098),(.967,.076),(.972,.074)
    ],16)
    api.rod('Dichtmanschette',trim,(0,.971,-.045),(0,.99,-.045),.068,16)
    api.lathe('Mehrwegflasche',bottle,p,api.Y,[
        (.987,.052),(1.004,.056),(1.020,.088),(1.044,.123),(1.065,.139),
        (1.076,.144),(1.087,.144),(1.094,.139),(1.102,.142),
        (1.148,.142),(1.156,.136),(1.164,.136),(1.172,.142),
        (1.185,.144),(1.261,.144),(1.271,.142),(1.278,.136),(1.286,.136),
        (1.293,.142),(1.339,.142),(1.346,.136),(1.354,.136),
        (1.361,.143),(1.391,.143),(1.413,.138),(1.425,.127),
        (1.435,.112),(1.435,.092),(1.425,.081),(1.420,.021)
    ],24)
