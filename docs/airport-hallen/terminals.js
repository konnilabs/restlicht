// Gebaute Airport-Karten und Bildpaare aus identischen Kamerapositionen.
const terminals = [
  {
    "m": 265.15,
    "loops": 5,
    "branches": 12,
    "hall": [
      "h65-50",
      "h75-50",
      "v70-55",
      "v70-45"
    ],
    "closed": [
      "v10-15",
      "v50-35"
    ],
    "widths": {
      "v70-5": 8.6,
      "v80-15": 8.6,
      "v40-25": 8.6,
      "v70-45": 10,
      "h65-50": 10,
      "h75-50": 10,
      "v70-55": 10,
      "h85-60": 10,
      "h75-70": 10
    },
    "rooms": 10,
    "objects": 67,
    "shots": [
      {
        "shot": "1-42-NW",
        "title": "Wartehalle am Querflur",
        "text": "Zwischen den vier Sitzgruppen bleibt ein breites Kreuz frei. Die Halle gibt den Blick bis zur verglasten Außenseite frei.",
        "cam": [
          65,
          45,
          -2.356194490192345,
          0.152,
          74
        ],
        "calls": [
          73,
          105
        ]
      },
      {
        "shot": "1-wide",
        "title": "Fensterfront am Tower",
        "text": "Ohne die Zwischenwand bei 53–62 bilden die beiden Fensterfelder eine 20 m lange Front. Gegenüber stehen die Bänke noch an ihren ursprünglichen Plätzen.",
        "cam": [
          84.02,
          66.1,
          -0.127,
          0.163,
          64
        ],
        "calls": [
          125,
          125
        ]
      },
      {
        "shot": "1-extra3",
        "title": "Blick zum Vorfeld",
        "text": "Die Öffnung zwischen den Modulen 16 und 17 wächst von 3,20 auf 8,60 m. Durch den breiteren Rahmen sind die Stütze und das Gate schon aus dem Nachbarraum zu sehen.",
        "cam": [
          74.4,
          14.75,
          -1.5,
          0.1,
          70
        ],
        "calls": [
          71,
          86
        ]
      },
      {
        "shot": "1-42-SW",
        "title": "Blick zum Fenster",
        "text": "Der Durchblick zwischen den Sitzgruppen führt direkt zur Fensterseite. Die Abflugtafel an der Rückwand markiert den Wartebereich.",
        "cam": [
          65,
          55,
          -0.7853981633974483,
          0.152,
          74
        ],
        "calls": [
          68,
          111
        ]
      }
    ]
  },
  {
    "m": 308.83,
    "loops": 7,
    "branches": 16,
    "hall": [
      "h65-70",
      "h75-70",
      "v70-75",
      "v70-65"
    ],
    "closed": [
      "v60-25"
    ],
    "widths": {
      "v50-5": 8.6,
      "v70-5": 8.6,
      "v100-15": 8.6,
      "v10-25": 8.6,
      "h95-30": 8.6,
      "v40-35": 8.6,
      "h15-50": 8.6,
      "v30-45": 8.6,
      "v60-45": 10,
      "v100-45": 10,
      "h105-50": 10,
      "h25-60": 10,
      "v100-55": 10,
      "v70-65": 10,
      "h65-70": 10,
      "h75-70": 10,
      "v70-75": 10,
      "h85-80": 8.6
    },
    "rooms": 26,
    "objects": 178,
    "shots": [
      {
        "shot": "2-72-SE",
        "title": "Halle im zweiten Flügel",
        "text": "Die Halle liegt weiter südlich als im ersten Entwurf. So bleiben die Bänke und Stützen an den grün markierten Übergängen rund um die Module 36, 46 und 47 erhalten.",
        "cam": [
          75,
          75,
          0.7853981633974483,
          0.152,
          74
        ],
        "calls": [
          136,
          169
        ]
      },
      {
        "shot": "2-windowb",
        "title": "Morgensonne am Glas",
        "text": "Die Fensterfelder 54 und 65 bilden einen gemeinsamen Raum. Der Lichteinfall folgt den schrägen Sonnenstrahlen vom Vorfeld.",
        "cam": [
          104.21,
          43.72,
          -3.04,
          0.17,
          69
        ],
        "calls": [
          74,
          96
        ]
      },
      {
        "shot": "2-extra1",
        "title": "Zwischen den Stützen",
        "text": "Die beiden Rundstützen rahmen jetzt den Durchgang 36–37. Das Wandstück über dem 8,60 m breiten Eingang bleibt als Orientierung erhalten.",
        "cam": [
          35,
          34.35,
          -1.6,
          0.1,
          70
        ],
        "calls": [
          101,
          121
        ]
      },
      {
        "shot": "2-angle",
        "title": "Offene Ecke am Vorfeld",
        "text": "Der Weg knickt an der Abflugtafel ab. Die alten Türrahmen entfallen und ein Metallprofil schließt das freie Wandende ab.",
        "cam": [
          104.26,
          55.76,
          0.66,
          0.15,
          84
        ],
        "calls": [
          101,
          113
        ]
      }
    ]
  },
  {
    "m": 379.62,
    "loops": 9,
    "branches": 20,
    "hall": [
      "h105-60",
      "h115-60",
      "v110-65",
      "v110-55"
    ],
    "closed": [],
    "widths": {
      "v20-5": 8.6,
      "v100-5": 10,
      "v80-15": 8.6,
      "v10-25": 8.6,
      "v60-25": 8.6,
      "h15-40": 8.6,
      "v40-35": 8.6,
      "v70-35": 8.6,
      "h35-50": 8.6,
      "v50-45": 8.6,
      "h55-50": 8.6,
      "v110-55": 10,
      "h105-60": 10,
      "h115-60": 10,
      "v40-65": 10,
      "v80-65": 10,
      "h95-70": 8.6,
      "v110-65": 10,
      "v80-75": 10,
      "v40-95": 8.6,
      "v70-95": 10,
      "v110-95": 10
    },
    "rooms": 35,
    "objects": 241,
    "shots": [
      {
        "shot": "3-70-SW",
        "title": "Warten mit Blick zum Tower",
        "text": "Die neue Halle liegt unmittelbar am Vorfeld. Vier bereits verbundene Module bilden einen Wartebereich mit freiem Blick auf die Fensterfront.",
        "cam": [
          105,
          65,
          -0.7853981633974483,
          0.152,
          74
        ],
        "calls": [
          89,
          90
        ]
      },
      {
        "shot": "3-70-NW",
        "title": "Zwei Fensterfelder",
        "text": "Die durchgehende Glasfront verbindet 71 und 83. Stützen und Sitzgruppen gliedern die Fläche, während die Mitte frei bleibt.",
        "cam": [
          105,
          55,
          -2.356194490192345,
          0.152,
          74
        ],
        "calls": [
          73,
          73
        ]
      },
      {
        "shot": "3-main",
        "title": "Knick im Transitsteg",
        "text": "Die Öffnungen 52–53 und 53–65 sind jetzt jeweils 8,60 m breit. Die kurzen Wandstücke machen den Knick weiter erkennbar.",
        "cam": [
          43.99,
          44.09,
          -1.663,
          0.161,
          67
        ],
        "calls": [
          152,
          153
        ]
      },
      {
        "shot": "3-extra1",
        "title": "Am Pressekiosk",
        "text": "Durch die verbreiterte Öffnung zwischen 39 und 40 sieht man den Kiosk schon vor der Abzweigung. Die Ausstattung an beiden Seiten blieb stehen.",
        "cam": [
          34.5,
          37.65,
          -1.6,
          0.1,
          70
        ],
        "calls": [
          151,
          151
        ]
      }
    ]
  }
]
