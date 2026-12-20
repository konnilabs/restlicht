import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'
const doc = 'docs/kampagne/',
  work = '.tmp/levels/'
const read = (f) => JSON.parse(readFileSync(f, 'utf8'))
const { levels, roles } = read(doc + 'kampagne.json'),
  results = read(work + 'shortlist.json')
const total = (field) => levels.reduce((n, x) => n + x[field], 0)
const sum = (field) => results.reduce((n, x) => n + x[field], 0)
const percent = (v) => Math.round(v * 100) + ' %'
const num = (v) => v.toFixed(1).replace('.', ',')
const presentation = {
  office: ['Office', '21:17', 8],
  airport: ['Airport', '05:42', 8],
  tunnels: ['Tunnels', '02:08', 7],
}
const referenceSeeds = {
  'office-01': 387349,
  'office-02': 387296,
  'office-03': 387341,
  'airport-01': 387332,
  'airport-02': 387297,
  'airport-03': 387340,
  'tunnels-01': 387354,
  'tunnels-02': 387339,
  'tunnels-03': 387295,
}
const rationale = {
  'office-01':
    'Der Kopierraum und der frühe Blick auf die Fensterfront geben dem kurzen Umlauf zwei Orientierungspunkte.',
  'office-02': 'Zwei versetzte Flügel mit besonders vielen Alternativen. 71 % der Routenkanten lassen sich umgehen.',
  'office-03':
    'Die innere Schleife und Glasflächen trennen Sicht und Zugang. Neun Entscheidungen bleiben innerhalb des geplanten Distanzbereichs.',
  'airport-01':
    'Die breite Galerie am Vorfeld verbindet mehrere Gates. Zwölf Entscheidungen markieren den Einstieg ins Terminal.',
  'airport-02':
    'Die Zugänge zu den ähnlichen Hallen sind versetzt. Der hohe Anteil ersetzbarer Verbindungen unterstützt den zweiten Versuch.',
  'airport-03':
    'Die beiden Verbindungen am Steg und zwanzig Abzweige machen das längste Terminal zum Abschluss des Themas.',
  'tunnels-01':
    'Der lange Knick und klar erkennbare Pumpengruppen leiten in die unterirdische Anlage. Die Strecke überschreitet die angestrebten 400 Meter.',
  'tunnels-02':
    'Der Versorgungskern verbindet mehrere Rückwege. Distanz und Abzweige liegen nahe der Mitte des Suchbereichs.',
  'tunnels-03': 'Zwei gekoppelte Ringe und sechzehn unabhängige Zyklen. Die längste Strecke bleibt unter 650 Metern.',
}
const esc = (s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
mkdirSync(doc + 'auswahl', { recursive: true })
const section = Object.entries(presentation)
  .map(([theme, [name, time, index]]) => {
    const id = theme + '-01'
    for (const q of ['Hoch', 'Sparsam'])
      copyFileSync(work + 'frames/' + id + '-' + q + '-0' + index + '.jpg', doc + id + '-' + q + '.jpg')
    const entries = levels.filter((m) => m.id.startsWith(theme))
    const rows = entries
      .map((m) => {
        const found = results.find((r) => r.id === m.id)
        if (!found || found.selected !== m.seed) throw Error('Zuerst levels:generate -- --approved ausführen')
        const base = work + m.id + '/'
        copyFileSync(base + 'search.json', doc + 'auswahl/' + m.id + '.json')
        const { report, play } = read(doc + m.id + '.json')
        const cards = found.finalists
          .map((f) => {
            const selected = f.seed === m.seed
            const plan = selected ? m.id + '.svg' : 'auswahl/' + m.id + '-' + f.seed + '.svg'
            if (!selected) copyFileSync(base + f.seed + '.svg', doc + plan)
            return (
              '<a class="candidate ' +
              (selected ? 'active' : '') +
              '" href="' +
              plan +
              '"><img loading="lazy" src="' +
              plan +
              '" alt="Grundriss für Seed ' +
              f.seed +
              '"><strong>' +
              f.seed +
              (selected ? ' · Freigegeben' : '') +
              '</strong><span>' +
              num(f.length) +
              ' m · ' +
              f.branches +
              ' Abzweige · ' +
              f.cycles +
              ' Zyklen</span></a>'
            )
          })
          .join('')
        const bots = report.simulations
          .map(
            (s) =>
              '<li>' +
              s.strategy +
              ' · ' +
              (s.excess
                ? num(s.excess.median) +
                  ' m Mehrweg im Median, mittlere 50 % zwischen ' +
                  num(s.excess.p25) +
                  ' und ' +
                  num(s.excess.p75) +
                  ' m, ' +
                  num(s.revisits.median) +
                  ' Wiederbesuche'
                : 'kein Abschluss') +
              ' · ' +
              percent(s.abortedShare) +
              ' abgebrochen</li>'
          )
          .join('')
        return (
          '<details><summary><b>' +
          m.id.slice(-2) +
          ' &nbsp; ' +
          esc(found.title) +
          '</b><strong>' +
          num(m.length) +
          ' m</strong><span>' +
          m.branches +
          ' Abzweige</span><span>' +
          m.cycles +
          ' Zyklen</span><span>' +
          m.deadEnds +
          ' Sackgassen</span><span>' +
          m.instances +
          ' GLBs</span></summary><div class="detail"><p>' +
          esc(m.seed === referenceSeeds[m.id] ? rationale[m.id] : 'Freigegebener Entwurf mit Seed ' + m.seed + '.') +
          '</p><p class="meta">' +
          m.rooms +
          ' Räume · ' +
          m.turns +
          ' erzwungene Richtungswechsel · ' +
          percent(m.replaceable) +
          ' austauschbare Kanten · ' +
          play.frames +
          ' getestete Bewegungsschritte</p><p>Beste Kandidaten aus ' +
          found.valid +
          ' gültigen von ' +
          found.budget +
          ' Grundrissen</p><div class="candidates">' +
          cards +
          '</div><p>Geschätzte Umwege in je 24 Suchläufen</p><ul>' +
          bots +
          '</ul><p><a href="' +
          m.id +
          '.svg">Interaktiver Grundriss</a> &nbsp;·&nbsp; <a href="' +
          m.id +
          '.json">Analyse</a> &nbsp;·&nbsp; <a href="auswahl/' +
          m.id +
          '.json">Suchprotokoll</a></p></div></details>'
        )
      })
      .join('')
    return (
      '<section id="' +
      theme +
      '"><h2>' +
      name +
      ' <small>' +
      time +
      '</small></h2><div class="pair"><a href="' +
      id +
      '-Hoch.jpg"><img src="' +
      id +
      '-Hoch.jpg" alt="Spielaufnahme aus ' +
      name +
      ' 01"></a><a href="' +
      id +
      '.svg"><img src="' +
      id +
      '.svg" alt="Lösung von ' +
      name +
      ' 01"></a></div><div class="links"><a href="' +
      id +
      '-Sparsam.jpg">Gleiche Ansicht in Sparsam</a><a href="' +
      id +
      '.svg">Plan mit schaltbaren Ebenen ↗</a></div>' +
      rows +
      '</section>'
    )
  })
  .join('')
const html =
  '<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>RESTLICHT · Kartenvergleich</title><style>' +
  'html{background:#0b1115;color:#edf2ee;font:16px/1.5 system-ui,sans-serif;scroll-behavior:smooth}body{max-width:1180px;margin:auto;padding:3vw}a{color:#82e6d9;text-decoration:none}a:hover{text-decoration:underline}h1,h2{margin:0;line-height:1.15;letter-spacing:-.04em}h1{font-size:clamp(36px,6vw,76px)}h2{font-size:42px}small,nav,summary span,.meta,.links,.candidate span{font:13px/1.5 ui-monospace,Menlo,monospace;letter-spacing:0;color:#a8b6bf}nav,small,strong,summary::before{color:#ffbf53}header{border-top:3px solid #ffbf53;padding-top:18px}nav,.links{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}nav{margin-bottom:30px}nav a{margin-left:20px}section{margin:52px 0}img{width:100%;display:block}section h2{margin-bottom:18px}.pair,.candidates{display:grid;grid-template-columns:4fr 3fr;gap:10px;align-items:center}.pair img,.candidate{border:1px solid #29363d;box-sizing:border-box}.links{margin:12px 0 22px}.candidates{grid-template-columns:repeat(3,1fr)}.candidate{padding:10px;background:#0b1115}.candidate span,.candidate strong{display:block;margin-top:8px}.active{border-color:#ffbf53}details{border-top:1px solid #354148}summary{cursor:pointer;list-style:none;padding:17px 0;display:grid;grid-template-columns:24px 2fr repeat(5,1fr);align-items:center;gap:6px}summary::-webkit-details-marker{display:none}summary::before{content:"＋"}details[open] summary::before{content:"−"}details[open]{background:#141e24}summary:hover{background:#19262e}.detail{padding:0 24px 16px}li{color:#b4c6ce}footer{margin:44px 0}@media(max-width:850px){.pair,.candidates{grid-template-columns:1fr}summary{grid-template-columns:20px 2fr 1fr}summary span{display:none}.links{font-size:12px}body{padding:18px}.detail{padding:6px}nav a{margin:0 12px 0 0}}</style></head><body>' +
  '<header><nav>RESTLICHT &nbsp; / &nbsp; KAMPAGNE <span><a href="#office">Office</a><a href="#airport">Airport</a><a href="#tunnels">Tunnels</a></span></nav><h1>Die ' +
  levels.length +
  ' Grundrisse</h1><p>' +
  sum('budget') +
  ' Entwürfe · ' +
  sum('valid') +
  ' gültige Karten · ' +
  total('instances') +
  ' Blender-Instanzen · ' +
  roles.length +
  ' Objektrollen</p><p>Öffne eine Levelzeile für Alternativen und Laufwerte. Die Pläne zeigen den Lösungsweg.</p><p><a href="details/index.html">Fenster, Leuchten und Zielportal im Bildvergleich →</a></p></header>' +
  section +
  '<footer>Die kürzesten Wege sind Näherungen auf einem Portalnetz mit höchstens 55 cm Abstand zwischen Messpunkten einer Öffnung. Die simulierten Sucher kennen die Lösung nicht.<p><a href="inventar.json">Inventar</a> · <a href="kampagne.json">Kennzahlen</a> · <a href="bildpruefung.json">Sichtprüfung</a> · <a href="lod.json">Modellvergleich</a></p></footer></body></html>'
writeFileSync(doc + 'index.html', html)
const browser = await chromium.launch()
try {
  const page = await browser.newPage({ viewport: { width: 1500, height: 2100 } })
  await page.goto(pathToFileURL(resolve(doc + 'index.html')).href)
  await page.locator('summary').first().click()
  if ((await page.locator('details[open] a.candidate').count()) < 2) throw Error('Auswahl fehlt')
  await page.locator('summary').first().click()
  await page.addStyleTag({
    content:
      'header,footer,.links,details{display:none}body{max-width:none;padding:20px 34px 32px}h2{font-size:32px}section{margin:0 0 24px}section:last-of-type{margin:0}section h2{margin:0 0 13px}h2 small{font-size:18px} .pair{gap:20px}',
  })
  await page.evaluate(async () => {
    for (const image of document.querySelectorAll('.pair img')) await image.decode()
  })
  await page.locator('body').screenshot({ path: doc + 'Einblicke.jpg', quality: 94 })
} finally {
  await browser.close()
}
