import { officeLights } from './classicLamps'
import { archiveMount } from './archiveMount'
import { Mesh, MeshBasicMaterial, PlaneGeometry, SpotLight } from 'three'
import type { Level } from './types'
import { random } from './levels'
import { lamp, panelLamps } from './light'
import { windowReflections } from './city'
import { base } from './architecture'
import { paint } from './textures'
import type { Kit } from './kit'
import { deskPartition } from './partition'
import { serviceDoors } from './sidedoor'
import { wallClock } from './wallclock'
import { notepads } from './notepad'
import { mugs } from './mug'
import { filingCard, pocketNames } from './officePrint'

function paperTray(k: Kit) {
  const x = 7.72,
    y = 1.43,
    z = 8.1
  k.model('tray', x, y, z)
  // The wall is lit by baked vertex colours. Add the short shadow of the two pockets.
  const map = paint(480, 300, (g) => {
    g.fillStyle = '#18131a'
    g.shadowColor = '#18131a88'
    g.shadowBlur = 20
    g.shadowOffsetX = -12
    g.shadowOffsetY = 22
    g.fillRect(56, 76, 368, 148)
    g.shadowBlur = 7
    g.shadowOffsetX = 0
    g.shadowOffsetY = 3
    g.fillRect(56, 76, 368, 148)
  })
  const shadow = new Mesh(
    new PlaneGeometry(0.96, 0.6),
    new MeshBasicMaterial({ map, transparent: true, depthWrite: false })
  )
  shadow.position.set(x, y, z + 0.001)
  k.scene.add(shadow)
  for (const side of [-1, 1]) {
    k.label(
      pocketNames[side < 0 ? 0 : 1],
      x + side * 0.178,
      y - 0.101,
      z + 0.168,
      0.163,
      0.042,
      0,
      '#f0e7d0',
      '#263540',
      0.44
    )
  }
}

export function buildOffice(level: Level) {
  const rand = random(level.seed)
  const { panels, lamps: fixtures } = officeLights(level)
  const H = level.ceiling
  const lamps = fixtures.flatMap(({ x, y, z, color, power, range, recessed, switchable }) =>
    recessed ? panelLamps(x, H, z, color, power, range, switchable) : [lamp(x, y, z, color, power, range)]
  )
  const k = base(level, lamps)
  windowReflections(k, panels)
  for (const [x, z] of panels) k.model('panel', x, H, z)
  for (const [x, z] of [
    [5.36, 19.65],
    [12.68, 15.31],
    [9, 20],
    [14.5, 10.6],
    [4, 6],
  ])
    k.model('panel', x, H, z, 0, 'off')
  k.model('panel', 9, H, 11.64, 0, 'warm')
  k.model('panel', 9, H, 14.67, 0, 'auto')
  // The ceiling texture repeats every 1.25 m and contains four 625 mm
  // tiles. Keep the 605 mm cassettes inside the exposed suspension grid.
  for (const [col, row] of [
    [14, 15], // Copy room
    [14, 29], // Main aisle
    [3, 10], // Archive
    [24, 14], // East corridor
    [19, 35], // Open-plan office
  ])
    k.model('ceilingvent', (col + 0.5) * 0.625, H, (row + 0.5) * 0.625)
  let pending = 0
  k.motion.push((x, z, dt) => {
    if (z < 16.3 && z > 12.85 && Math.abs(x - 9) < 1.9) pending += dt
    if (pending > 0.14) k.switch.value = Math.min(1, k.switch.value + dt * 1.7)
  })
  // Recessed trim, door closer, copy room identification and projecting lintel.
  for (const s of [-1, 1]) k.box(9 + s * 0.974, 1.2, 13, 0.078, 2.4, 0.29, 0x2a343b)
  k.box(9, 2.72, 13, 2.12, 0.68, 0.213, 0xaab5b9)
  k.box(9, 2.37, 13, 2.07, 0.072, 0.292, 0x2a343b)
  k.box(9, 0.01, 13, 1.9, 0.015, 0.2, 0x656972)
  k.label('04   /   KOPIE', 10.94, 1.6, 13.114, 1.13, 0.27, 0, '#1c3442', '#e1e9e9', 0.71)
  k.label('04', 7.09, 1.76, 13.114, 1.02, 0.9, 0, '#304151', '#afbcc7', 0.38)
  k.label('DRUCK   +   KOPIE', 9.36, 2, 8.107, 1.86, 0.225, 0, '#62422b', '#fff5dc', 0.95)
  wallClock(k)
  paperTray(k)
  // Outside the copy room, flush against its east wall.
  k.model('pinboard', 12.1, 1.52, 10.5, Math.PI / 2)
  // Door edge catches a thin strip of warm spill.
  for (const s of [-1, 1]) k.box(9 + s * 0.93, 1.17, 12.95, 0.014, 2.31, 0.172, 0xffbd63, 0.82)
  const pads: [number, number][] = []
  const cups: [number, number][] = []
  let deskIndex = 0
  let plantIndex = 0
  for (const a of level.obstacles) {
    const { x, z, kind, yaw } = a
    if (kind === 'chair') k.model('chair', x, 0, z, yaw)
    if (kind === 'desk') {
      k.model('desk', x, 0, z, Math.PI)
      // A shared phone on alternating sides of the two-desk rows.
      const row = Math.floor(deskIndex / 2)
      if (deskIndex % 2 === row % 2) k.model('phone', x, 0.79, z - 0.12, Math.PI)
      // Leave over 7 cm between the weighted foot and the centre partition clamp.
      if (deskIndex === 1 || deskIndex === 2 || deskIndex === 7)
        k.model('tasklamp', x, 0.79, z + 0.215, Math.PI)
      deskIndex++
      for (const s of [-1, 1]) {
        k.model('pedestal', x + s * 1.16, 0, z - 0.06, Math.PI)
        const px = x + s * 0.8
        // Face the keyboard and glass toward the chairs on the −Z side of each desk.
        k.model('workstation', px, 0.79, z, Math.PI)
        if (rand() > 0.44) cups.push([px - 0.43, z - 0.17])
        else pads.push([px - 0.44, z - 0.12])
      }
      deskPartition(k, x, z)
    }
    if (kind === 'cabinet') {
      k.model('cabinet', x, 0, z, yaw)
      const archive = z < 8,
        c = Math.cos(yaw),
        s = Math.sin(yaw)
      // Keep the wall lettering above the archive cabinet unobstructed.
      if (!archive) {
        const mount = archiveMount({ x, z, yaw })
        k.model('archivebox', mount.x, 2, mount.z, yaw)
      }
      // Printed cards sit 2 mm in front of card1…card3, behind the steel lips.
      for (let i = 0; i < 3; i++) {
        const u = 0.181 + (i - 1) * 0.792
        k.picture(
          filingCard(archive, i),
          x + c * u + s * 0.393,
          1.487,
          z - s * u + c * 0.393,
          0.248,
          0.078,
          yaw,
          archive ? 0.6 - i * 0.13 : 0.43 + i * 0.14
        )
      }
    }
    if (kind === 'shredder') k.model(kind, x, 0, z, yaw)
    if (kind === 'copier') {
      k.model('copier', x, 0, z, yaw)
      // The room surfaces already have baked light. Carry the warm panel's
      // left edge onto the recessed trays and keys of the PBR model.
      const light = new SpotLight(0xffecda, 28, 4.85, 0.48, 0.54)
      light.position.set(8.48, 2.58, 11.64)
      light.target.position.set(x, 0.8, z)
      k.scene.add(light, light.target)
    }
    if (kind === 'plant') {
      // Start with the short rosette below 04. Golden-angle turns vary the silhouettes.
      k.model(plantIndex % 2 ? 'plant_b' : 'plant', x, 0, z, plantIndex * 2.39996323)
      plantIndex++
    }
  }
  k.label('03   /   ARCHIV', 1.94, 2.38, 4.112, 1.64, 0.31, 0, '#1c3442', '#e1e9e9', 0.61)
  k.label('02', 9.65, 1.66, 3.888, 1.45, 1.5, Math.PI, '#1b303a', '#a7bcca', 0.52)
  k.label('01   /   KONFERENZ', 14.114, 1.65, 4.45, 1.88, 0.31, Math.PI / 2, '#192f3b', '#f0efdd', 0.56)
  k.label('05', 17.585, 1.55, 17.92, 1.21, 1.2, -Math.PI / 2, '#182c35', '#b3c5ca', 0.41)
  notepads(k, pads)
  mugs(k, cups)
  serviceDoors(k)
  // Same 20 cm trim clearance as the campaign, beside the west service doors.
  k.model('coatrack', 3.925, 0.85, 12.9, Math.PI)
  // The east pair has an unobstructed wall beside the first door at X=16.9.
  k.model('timeclock', 15.82, 1.16, 12.9, Math.PI)
  return k
}
