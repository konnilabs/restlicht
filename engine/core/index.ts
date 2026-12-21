/** Werte je Eingabeachse. Unbelegte Schlüssel liefern undefined. */
export type Axes<K extends string> = Readonly<Partial<Record<K, number>>>
/** Einmalige Aktionen in Reihenfolge, gehaltene Werte und aufsummierte Änderungen für einen Tick. */
export interface Inputs<A, H extends string, D extends string> {
  readonly actions: readonly A[]
  readonly held: Axes<H>
  readonly deltas: Axes<D>
}
export interface Tick<A, H extends string, D extends string> extends Inputs<A, H, D> {
  /** Fortlaufende Nummer ab null, auch über reset() hinweg. */
  readonly tick: number
  /** Feste Dauer eines Simulationsschritts in Sekunden. */
  readonly dt: number
}
export interface Frame {
  /** Zeitstempel des Hosts in Millisekunden. Rücksprünge werden bis zum nächsten reset() abgefangen. */
  readonly now: number
  /** Anteil eines weiteren Ticks, den die Darstellung zur Interpolation nutzen kann. */
  readonly alpha: number
  /** Tatsächlich ausgeführte Simulationsschritte in diesem Bild. */
  readonly steps: number
  /** Wegen der Nachholgrenze verworfene Simulationszeit dieses Bildes in Millisekunden. */
  readonly droppedMs: number
}
/**
 * Systeme laufen synchron in Registrierungsreihenfolge. Jede ID aus dependsOn
 * muss vorher registriert sein. sample läuft einmal pro Bild, beforeTick vor
 * der Eingabeübernahme und tick danach. dispose gibt eigene Ressourcen frei.
 */
export interface System<A = never, H extends string = never, D extends string = never, C = never> {
  readonly id: string
  readonly dependsOn?: readonly string[]
  start?(): void
  control?(control: C): void
  sample?(now: number): void
  beforeTick?(tick: number): void
  tick?(step: Tick<A, H, D>): void
  render?(frame: Frame): void
  dispose?(): void
}

/**
 * Feste Simulationsuhr für eine Spielsitzung. A beschreibt Aktionen, H gehaltene
 * Achsen, D relative Änderungen und C die auch in Pause erlaubten Steuerbefehle.
 * Der Host liefert die Zeit über frame(). Für eine neue Sitzung nach dispose()
 * eine neue Instanz erstellen.
 */
export class Runtime<A = never, H extends string = never, D extends string = never, C = never> {
  private readonly systems: System<A, H, D, C>[] = []
  private owned: System<A, H, D, C>[] = []
  private state: 'new' | 'starting' | 'running' | 'disposed' = 'new'
  private stopped = false

  private readonly hz: number
  private readonly maxSteps: number
  private previous?: number
  private fraction = 0
  private count = 0

  /**
   * hz legt die Schritte je Sekunde fest (Standard 60), maxSteps begrenzt
   * die Nachholschritte pro Bild (Standard 5).
   * @throws RangeError bei nicht positiver oder nicht endlicher Frequenz
   * oder wenn maxSteps keine sichere positive Ganzzahl ist.
   */
  constructor({ hz = 60, maxSteps = 5 }: { hz?: number; maxSteps?: number } = {}) {
    if (!Number.isFinite(hz) || hz <= 0 || !Number.isSafeInteger(maxSteps) || maxSteps < 1)
      throw new RangeError('Invalid simulation rate or catch-up limit')
    this.hz = hz
    this.maxSteps = maxSteps
  }

  /**
   * Verarbeitet ein Bild und liefert dieselben Messwerte, die render erhält.
   * Der erste Aufruf nach dem Start oder reset() setzt den Zeitbezug. Auch in
   * Pause und ohne Tick werden Eingabequellen abgefragt und Bilder gezeichnet.
   * @param time Monotoner Zeitstempel in Millisekunden.
   * @throws Bei inaktiver Laufzeit oder nicht endlichem Zeitstempel.
   */
  frame(time: number): Frame {
    if (!this.running || !Number.isFinite(time)) throw new Error('Invalid frame')
    const now = Math.max(this.previous ?? time, time)
    const elapsed = now - (this.previous ?? now)
    this.previous = now
    for (const system of this.systems) system.sample?.(now)
    if (!this.stopped && this.previous !== undefined) this.fraction += (elapsed * this.hz) / 1000
    const whole = Math.floor(this.fraction + 1e-9)
    this.fraction = Math.max(0, this.fraction - whole)
    const budget = Math.min(whole, this.maxSteps)
    let steps = 0
    while (steps < budget && this.previous !== undefined && !this.stopped) {
      for (const system of this.systems) system.beforeTick?.(this.count)
      if (this.previous === undefined || this.stopped) break
      const step = { ...this.consume(), tick: this.count++, dt: 1 / this.hz }
      steps++
      for (const system of this.systems) system.tick?.(step)
    }
    const result = { now, steps, alpha: this.fraction, droppedMs: ((whole - budget) * 1000) / this.hz }
    for (const system of this.systems) system.render?.(result)
    return result
  }

  /** Wahr zwischen erfolgreichem Start und Abbau, auch während einer Pause. */
  get running() {
    return this.state === 'running'
  }
  get paused() {
    return this.stopped
  }

  /** Registriert vor dem Start ein System und gibt diese Laufzeit zum Verketten zurück. */
  add(system: System<A, H, D, C>) {
    if (this.state !== 'new') throw new Error('Registration closed')
    this.systems.push(system)
    return this
  }

  /**
   * Prüft IDs und Abhängigkeiten und startet die Systeme einmal synchron.
   * Scheitert ein Start-Hook, werden auch seine teilweise angelegten Ressourcen
   * über dispose() freigegeben. Bei zusätzlichem Abbaufehler folgt ein AggregateError.
   */
  start() {
    if (this.state !== 'new') throw new Error('Cannot start twice')
    const seen = new Set<string>()
    for (const { id, dependsOn } of this.systems) {
      if (!id || seen.has(id)) throw new Error('Invalid system ID: ' + id)
      for (const dependency of dependsOn ?? [])
        if (!seen.has(dependency)) throw new Error(id + ' requires earlier system ' + dependency)
      seen.add(id)
    }
    this.state = 'starting'
    try {
      for (const system of this.systems) {
        this.owned.push(system) // also release partially acquired resources on failure
        system.start?.()
        if (this.state !== 'starting') return
      }
      this.state = 'running'
    } catch (error) {
      try {
        this.dispose()
      } catch (cleanup) {
        throw new AggregateError([error, cleanup], 'Startup failed')
      }
      throw error
    }
  }

  private actions: A[] = []
  private held: Partial<Record<H, number>> = {}
  private deltas: Partial<Record<D, number>> = {}
  private controls: C[] = []
  private draining = false

  /**
   * Verteilt Steuerbefehle synchron, auch in Pause. Verschachtelte Befehle
   * folgen erst nach dem aktuellen Durchlauf. Vor Start und nach Abbau wirkungslos.
   */
  control(command: C) {
    if (!this.running) return
    this.controls.push(command)
    if (this.draining) return
    this.draining = true
    try {
      while (this.controls.length) {
        const next = this.controls.shift()!
        for (const system of this.systems) system.control?.(next)
      }
    } finally {
      this.controls.length = 0
      this.draining = false
    }
  }

  /** Puffert eine einmalige Aktion für den nächsten aktiven Tick. Eingaben in Pause verfallen. */
  action(command: A) {
    if (this.running && !this.paused) this.actions.push(command)
  }
  /** Ersetzt den gehaltenen Wert bis zum nächsten hold() oder reset(). Zum Loslassen 0 übergeben. */
  hold(key: H, value: number) {
    if (this.running && !this.paused) this.held[key] = value
  }
  /** Addiert eine relative Änderung für den nächsten aktiven Tick. */
  delta(key: D, amount: number) {
    if (this.running && !this.paused) this.deltas[key] = (this.deltas[key] ?? 0) + amount
  }
  /**
   * Liefert den aktuellen Eingabestand und leert Aktionen und relative Änderungen.
   * frame() ruft dies bereits pro Tick auf. Ein manueller Aufruf entnimmt die Eingaben vorzeitig.
   */
  consume(): Inputs<A, H, D> {
    const input = { actions: this.actions, held: { ...this.held }, deltas: this.deltas }
    this.actions = []
    this.deltas = {}
    return input
  }
  /** Löscht Zeitrest, Zeitbezug und Spieleingaben. Ticknummer und Pausenstatus bleiben erhalten. */
  reset() {
    this.previous = undefined
    this.fraction = 0
    this.actions = []
    this.held = {}
    this.deltas = {}
  }
  /** Stoppt die Simulation und verwirft offene Spieleingaben samt Zeitrest. */
  pause() {
    this.stopped = true
    this.reset()
  }
  /** Beendet die Pause. Das erste folgende Bild setzt den neuen Zeitbezug. */
  resume() {
    if (this.stopped) this.reset()
    this.stopped = false
  }

  /**
   * Beendet die Sitzung und gibt gestartete Systeme in umgekehrter Reihenfolge
   * frei. Wiederholte Aufrufe bleiben wirkungslos.
   * @throws AggregateError nach allen Freigabeversuchen, falls ein System fehlschlug.
   */
  dispose() {
    if (this.state === 'disposed') return
    this.state = 'disposed'
    this.controls.length = 0
    this.reset()
    const errors = []
    for (const system of this.owned.reverse()) {
      try {
        system.dispose?.()
      } catch (error) {
        errors.push(error)
      }
    }
    this.owned = []
    this.systems.length = 0
    if (errors.length) throw new AggregateError(errors, 'System cleanup failed')
  }
}
