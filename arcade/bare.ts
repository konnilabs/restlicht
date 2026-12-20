import type { Control, Hud } from './round'

// Alternate build entry selected before the module graph is resolved.
export async function mountHud(_root: HTMLElement, _dispatch: (control: Control) => void): Promise<Hud | undefined> {
  return undefined
}
