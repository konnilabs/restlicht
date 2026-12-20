import { mount, readyXTend, type Descriptor } from '@engine/xtend'
import type { Control, Hud, Score } from './round'
import './hud.css'

const text = (value: string): Descriptor => ({ type: 'text', text: value })
const button = (action: Control, label: string, shortcut: string): Descriptor => ({
  type: 'element', tag: 'button', attributes: { type: 'button', 'data-act': action, 'aria-keyshortcuts': shortcut },
  children: [text(label)],
})

function panel({ points, paused }: Score): Descriptor {
  return {
    type: 'element', tag: 'div', children: [
      { type: 'element', tag: 'header', children: [
        { type: 'element', tag: 'h1', children: [text('Farbflug')] },
        { type: 'element', tag: 'output', attributes: { 'aria-label': 'Punkte' }, children: [
          text(String(points).padStart(3, '0')),
        ] },
        paused ? button('resume', 'Weiter', 'Escape') : button('pause', 'Pause', 'Escape'),
        button('restart', 'Neustart', 'R'),
      ] },
      { type: 'element', tag: 'footer', children: [
        text(paused ? 'Pausiert' : 'Sammle die Kristalle'),
        { type: 'element', tag: 'small', children: [
          text(paused ? 'Esc für Weiter · R für Neustart' : 'Pfeiltasten · WASD · Aufs Feld tippen'),
        ] },
      ] },
    ],
  }
}

export async function mountHud(root: HTMLElement, dispatch: (control: Control) => void): Promise<Hud> {
  await readyXTend()
  const initial: Score = { points: 0, paused: false }
  const hud = mount(root, initial, panel, { name: 'arcade' })
  hud.listen(action => {
    if (action === 'pause' || action === 'resume' || action === 'restart') dispatch(action)
  })
  return hud
}
