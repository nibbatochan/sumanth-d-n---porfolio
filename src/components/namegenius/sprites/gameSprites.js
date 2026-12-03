// Canvas sprite drawing copied from the live NameGenius game (DomainGameEngine.jsx, git commit 130efcc, 2026-09-24).
// Plain ctx calls only. Do not edit the drawing code: it must match the live app.

function roundRect(ctx, x, y, width, height, radius) {
  if (typeof ctx.roundRect === 'function') {
    ctx.beginPath()
    ctx.roundRect(x, y, width, height, radius)
    return
  }
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.lineTo(x + width - radius, y)
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius)
  ctx.lineTo(x + width, y + height - radius)
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height)
  ctx.lineTo(x + radius, y + height)
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius)
  ctx.lineTo(x + radius, y + height)
  ctx.quadraticCurveTo(x, y, x + radius, y)
  ctx.closePath()
}

export function renderCatSprite(ctx, x, y, isGrounded, vy, frameCounter, isDead, accessory = null, hitFlash = 0) {
  ctx.save()
  ctx.translate(Math.round(x), Math.round(y))

  // I-Frames flash effect when damaged
  if (hitFlash > 0 && Math.floor(hitFlash / 3) % 2 === 1) {
    ctx.globalAlpha = 0.4
  }

  const cycle = 32
  const phase = (frameCounter % cycle) / cycle

  const getLegMotion = (legPhaseOffset) => {
    const p = (phase + legPhaseOffset) % 1
    const xOffset = -Math.cos(p * Math.PI * 2) * 4.6
    const lift = p < 0.5 ? Math.sin(p * Math.PI * 2) * 3.4 : 0
    return { xOffset, lift }
  }

  const fr = getLegMotion(0.0)
  const fl = getLegMotion(0.5)
  const hr = getLegMotion(0.75)
  const hl = getLegMotion(0.25)

  const spineBob = isGrounded ? Math.sin(phase * Math.PI * 4) * 1.0 : 0
  const headBob = isGrounded ? -Math.sin(phase * Math.PI * 4) * 0.7 : 0
  const tailSwayAngle = isGrounded
    ? Math.sin(frameCounter * 0.10) * 0.20
    : vy < 0
    ? -0.50
    : 0.12

  const furMain = isDead ? '#94a3b8' : '#ea580c'
  const furLight = isDead ? '#cbd5e1' : '#f97316'
  const furShade = isDead ? '#64748b' : '#c2410c'
  const furDarkShade = isDead ? '#475569' : '#9a3412'
  const whiteSock = '#ffffff'
  const creamSock = '#f1f5f9'

  // Far Hind Leg
  if (isGrounded) {
    ctx.fillStyle = furDarkShade
    ctx.fillRect(5 + hl.xOffset, 18 + spineBob - hl.lift, 3.5, 6)
    ctx.fillStyle = creamSock
    ctx.fillRect(5 + hl.xOffset, 22 + spineBob - hl.lift, 4, 2.8)
  } else if (vy < 0) {
    ctx.fillStyle = furDarkShade
    ctx.fillRect(1, 16, 6, 3.5)
    ctx.fillStyle = creamSock
    ctx.fillRect(-1, 17, 3.5, 2.5)
  } else {
    ctx.fillStyle = furDarkShade
    ctx.fillRect(3, 18, 3.5, 6)
    ctx.fillStyle = creamSock
    ctx.fillRect(3, 22, 4, 2.5)
  }

  // Far Front Leg
  if (isGrounded) {
    ctx.fillStyle = furShade
    ctx.fillRect(18 + fl.xOffset, 18 + spineBob - fl.lift, 3.5, 6)
    ctx.fillStyle = creamSock
    ctx.fillRect(18 + fl.xOffset, 22 + spineBob - fl.lift, 4, 2.8)
  } else if (vy < 0) {
    ctx.fillStyle = furShade
    ctx.fillRect(21, 15, 6, 3.5)
    ctx.fillStyle = creamSock
    ctx.fillRect(25, 16, 3.5, 2.5)
  } else {
    ctx.fillStyle = furShade
    ctx.fillRect(19, 18, 3.5, 6)
    ctx.fillStyle = creamSock
    ctx.fillRect(19, 22, 4, 2.5)
  }

  // Feline Tail
  ctx.save()
  ctx.translate(3, 15 + spineBob)
  ctx.rotate(tailSwayAngle)
  ctx.lineWidth = 3.6
  ctx.lineCap = 'round'
  ctx.strokeStyle = furMain
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.quadraticCurveTo(-8, -7, -13, -13)
  ctx.stroke()

  ctx.strokeStyle = whiteSock
  ctx.lineWidth = 3.2
  ctx.beginPath()
  ctx.moveTo(-10, -10)
  ctx.lineTo(-13, -13)
  ctx.stroke()
  ctx.restore()

  // Torso / Body
  ctx.fillStyle = furLight
  roundRect(ctx, 4, 8 + spineBob, 22, 14, 7)
  ctx.fill()
  ctx.strokeStyle = '#7c2d12'
  ctx.lineWidth = 1.1
  ctx.stroke()

  if (!isDead) {
    ctx.fillStyle = furShade
    ctx.fillRect(9, 8 + spineBob, 2.5, 5)
    ctx.fillRect(14, 8 + spineBob, 2.5, 5)
  }

  ctx.fillStyle = whiteSock
  roundRect(ctx, 14, 12 + spineBob, 10, 8, 3.5)
  ctx.fill()

  // Near Hind Leg
  if (isGrounded) {
    ctx.fillStyle = furShade
    ctx.fillRect(6 + hr.xOffset, 19 + spineBob - hr.lift, 4, 6)
    ctx.fillStyle = whiteSock
    ctx.fillRect(6 + hr.xOffset, 23 + spineBob - hr.lift, 4.5, 2.8)
  } else if (vy < 0) {
    ctx.fillStyle = furShade
    ctx.fillRect(2, 15, 7, 4)
    ctx.fillStyle = whiteSock
    ctx.fillRect(0, 16, 4, 3)
  } else {
    ctx.fillStyle = furShade
    ctx.fillRect(5, 19, 4, 6.5)
    ctx.fillStyle = whiteSock
    ctx.fillRect(5, 23, 4.5, 2.8)
  }

  // Near Front Leg
  if (isGrounded) {
    ctx.fillStyle = furMain
    ctx.fillRect(19 + fr.xOffset, 19 + spineBob - fr.lift, 4, 6)
    ctx.fillStyle = whiteSock
    ctx.fillRect(19 + fr.xOffset, 23 + spineBob - fr.lift, 4.5, 2.8)
  } else if (vy < 0) {
    ctx.fillStyle = furMain
    ctx.fillRect(23, 14, 7, 4)
    ctx.fillStyle = whiteSock
    ctx.fillRect(27, 15, 4.5, 3)
  } else {
    ctx.fillStyle = furMain
    ctx.fillRect(21, 19, 4, 6.5)
    ctx.fillStyle = whiteSock
    ctx.fillRect(21, 23, 4.5, 2.8)
  }

  // Crimson Collar with Golden Bell
  ctx.fillStyle = '#dc2626'
  ctx.fillRect(16, 9 + spineBob, 3.5, 7)
  ctx.fillStyle = '#facc15'
  ctx.beginPath()
  ctx.arc(17.5, 16 + spineBob, 2.6, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#854d0e'
  ctx.lineWidth = 0.8
  ctx.stroke()
  ctx.fillStyle = '#78350f'
  ctx.fillRect(17, 16.5 + spineBob, 1, 1)

  // Cat Head & Facial Features
  const headX = 14
  const headY = 2 + headBob
  ctx.fillStyle = isDead ? '#cbd5e1' : '#fb923c'
  roundRect(ctx, headX, headY, 18, 15, 6)
  ctx.fill()
  ctx.strokeStyle = '#7c2d12'
  ctx.lineWidth = 1.2
  ctx.stroke()

  // Left Ear
  ctx.fillStyle = isDead ? '#94a3b8' : '#ea580c'
  ctx.beginPath()
  ctx.moveTo(headX + 2, headY + 3)
  ctx.lineTo(headX + 5, headY - 5)
  ctx.lineTo(headX + 9, headY + 1)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()
  ctx.fillStyle = '#f472b6'
  ctx.beginPath()
  ctx.moveTo(headX + 3.5, headY + 2)
  ctx.lineTo(headX + 5, headY - 3)
  ctx.lineTo(headX + 7.5, headY + 1)
  ctx.closePath()
  ctx.fill()

  // Right Ear
  ctx.fillStyle = isDead ? '#94a3b8' : '#ea580c'
  ctx.beginPath()
  ctx.moveTo(headX + 11, headY + 1)
  ctx.lineTo(headX + 15, headY - 5)
  ctx.lineTo(headX + 17, headY + 3)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()
  ctx.fillStyle = '#f472b6'
  ctx.beginPath()
  ctx.moveTo(headX + 12, headY + 1)
  ctx.lineTo(headX + 14.5, headY - 3)
  ctx.lineTo(headX + 16, headY + 2)
  ctx.closePath()
  ctx.fill()

  if (!isDead) {
    ctx.fillStyle = '#c2410c'
    ctx.fillRect(headX + 7, headY + 2, 2, 3)
    ctx.fillRect(headX + 10, headY + 2, 2, 3)
    ctx.fillRect(headX + 8, headY + 4, 3, 1.5)
  }

  // Eyes
  if (isDead) {
    ctx.strokeStyle = '#ef4444'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(headX + 5, headY + 6)
    ctx.lineTo(headX + 9, headY + 10)
    ctx.moveTo(headX + 9, headY + 6)
    ctx.lineTo(headX + 5, headY + 10)
    ctx.moveTo(headX + 12, headY + 6)
    ctx.lineTo(headX + 16, headY + 10)
    ctx.moveTo(headX + 16, headY + 6)
    ctx.lineTo(headX + 12, headY + 10)
    ctx.stroke()
  } else {
    // Emerald Eyes
    ctx.fillStyle = '#10b981'
    roundRect(ctx, headX + 5, headY + 5, 4.5, 6, 2)
    ctx.fill()
    ctx.fillStyle = '#0f172a'
    ctx.fillRect(headX + 6, headY + 6, 2.5, 4)
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(headX + 5.5, headY + 5.5, 1.5, 1.5)
    ctx.fillRect(headX + 7.5, headY + 8.5, 1, 1)

    ctx.fillStyle = '#10b981'
    roundRect(ctx, headX + 12, headY + 5, 4.5, 6, 2)
    ctx.fill()
    ctx.fillStyle = '#0f172a'
    ctx.fillRect(headX + 13, headY + 6, 2.5, 4)
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(headX + 12.5, headY + 5.5, 1.5, 1.5)
    ctx.fillRect(headX + 14.5, headY + 8.5, 1, 1)
  }

  // Pink Nose & Mouth
  ctx.fillStyle = '#f472b6'
  ctx.beginPath()
  ctx.moveTo(headX + 9, headY + 10)
  ctx.lineTo(headX + 12, headY + 10)
  ctx.lineTo(headX + 10.5, headY + 11.5)
  ctx.closePath()
  ctx.fill()

  ctx.strokeStyle = '#7c2d12'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(headX + 8.5, headY + 12.5)
  ctx.quadraticCurveTo(headX + 9.5, headY + 13.5, headX + 10.5, headY + 12.5)
  ctx.quadraticCurveTo(headX + 11.5, headY + 13.5, headX + 12.5, headY + 12.5)
  ctx.stroke()

  // Whiskers
  ctx.strokeStyle = isDead ? '#94a3b8' : '#7c2d12'
  ctx.lineWidth = 0.9
  ctx.beginPath()
  ctx.moveTo(headX + 4, headY + 9)
  ctx.lineTo(headX - 3, headY + 8)
  ctx.moveTo(headX + 4, headY + 11)
  ctx.lineTo(headX - 4, headY + 12)
  ctx.moveTo(headX + 4, headY + 13)
  ctx.lineTo(headX - 3, headY + 15)
  ctx.moveTo(headX + 16, headY + 9)
  ctx.lineTo(headX + 23, headY + 8)
  ctx.moveTo(headX + 16, headY + 11)
  ctx.lineTo(headX + 24, headY + 12)
  ctx.moveTo(headX + 16, headY + 13)
  ctx.lineTo(headX + 23, headY + 15)
  ctx.stroke()

  // 12 Equipable Accessories
  if (accessory && !isDead) {
    if (accessory === 'goggles') {
      ctx.fillStyle = '#92400e'
      ctx.fillRect(headX + 1, headY + 3, 16, 2.5)
      ctx.fillStyle = '#ca8a04'
      ctx.fillRect(headX + 4, headY + 1.5, 5, 5.5)
      ctx.fillStyle = '#38bdf8'
      ctx.fillRect(headX + 5, headY + 2.5, 3, 3.5)
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(headX + 5.5, headY + 2.5, 1, 1)
      ctx.fillStyle = '#ca8a04'
      ctx.fillRect(headX + 10, headY + 1.5, 5, 5.5)
      ctx.fillStyle = '#38bdf8'
      ctx.fillRect(headX + 11, headY + 2.5, 3, 3.5)
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(headX + 11.5, headY + 2.5, 1, 1)
    } else if (accessory === 'party_hat') {
      ctx.fillStyle = '#ec4899'
      ctx.beginPath()
      ctx.moveTo(headX + 5, headY - 1)
      ctx.lineTo(headX + 9, headY - 14)
      ctx.lineTo(headX + 13, headY - 1)
      ctx.closePath()
      ctx.fill()
      ctx.fillStyle = '#facc15'
      ctx.beginPath()
      ctx.arc(headX + 9, headY - 14.5, 2, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(headX + 7, headY - 5, 1.5, 1.5)
      ctx.fillRect(headX + 10, headY - 8, 1.5, 1.5)
    } else if (accessory === 'wizard_hat') {
      ctx.fillStyle = '#4338ca'
      roundRect(ctx, headX + 2, headY - 2, 14, 3, 1.5)
      ctx.fill()
      ctx.beginPath()
      ctx.moveTo(headX + 4, headY - 2)
      ctx.lineTo(headX + 8, headY - 15)
      ctx.quadraticCurveTo(headX + 13, headY - 17, headX + 14, headY - 12)
      ctx.lineTo(headX + 12, headY - 2)
      ctx.closePath()
      ctx.fill()
      ctx.fillStyle = '#facc15'
      ctx.fillRect(headX + 4.5, headY - 4, 9, 2)
      ctx.fillRect(headX + 8, headY - 9, 2, 2)
    } else if (accessory === 'crown') {
      ctx.fillStyle = '#facc15'
      ctx.fillRect(headX + 5, headY - 3, 8, 3)
      ctx.fillRect(headX + 5, headY - 7, 2, 4)
      ctx.fillRect(headX + 8, headY - 8, 2, 5)
      ctx.fillRect(headX + 11, headY - 7, 2, 4)
      ctx.fillStyle = '#ef4444'
      ctx.fillRect(headX + 8.5, headY - 4, 1.5, 2)
    } else if (accessory === 'flower') {
      ctx.fillStyle = '#f472b6'
      ctx.beginPath()
      ctx.arc(headX + 15, headY - 1, 3, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#fdf2f8'
      ctx.beginPath()
      ctx.arc(headX + 15, headY - 1, 1.5, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#fbbf24'
      ctx.fillRect(headX + 14.5, headY - 1.5, 1, 1)
    } else if (accessory === 'sunglasses') {
      ctx.fillStyle = '#0f172a'
      ctx.fillRect(headX + 3, headY + 6, 13, 4.5)
      ctx.fillRect(headX + 8, headY + 6.5, 2, 2)
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(headX + 4.5, headY + 7, 2, 1)
      ctx.fillRect(headX + 10.5, headY + 7, 2, 1)
    } else if (accessory === 'pirate_hat') {
      ctx.fillStyle = '#0f172a'
      roundRect(ctx, headX + 1, headY - 3, 16, 4, 1.5)
      ctx.fill()
      ctx.beginPath()
      ctx.moveTo(headX + 2, headY - 3)
      ctx.lineTo(headX + 9, headY - 12)
      ctx.lineTo(headX + 16, headY - 3)
      ctx.closePath()
      ctx.fill()
      ctx.strokeStyle = '#facc15'
      ctx.lineWidth = 1
      ctx.stroke()
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(headX + 8, headY - 7, 2.5, 2.5)
    } else if (accessory === 'chef_hat') {
      ctx.fillStyle = '#ffffff'
      roundRect(ctx, headX + 4, headY - 2, 10, 3, 1)
      ctx.fill()
      roundRect(ctx, headX + 3, headY - 14, 12, 12, 4)
      ctx.fill()
      ctx.strokeStyle = '#cbd5e1'
      ctx.lineWidth = 1
      ctx.stroke()
    } else if (accessory === 'viking_helmet') {
      ctx.fillStyle = '#475569'
      roundRect(ctx, headX + 3, headY - 3, 12, 5, 3)
      ctx.fill()
      ctx.fillStyle = '#fef3c7'
      ctx.beginPath()
      ctx.moveTo(headX + 4, headY - 2)
      ctx.quadraticCurveTo(headX - 1, headY - 7, headX, headY - 10)
      ctx.lineTo(headX + 5, headY - 3)
      ctx.fill()
      ctx.beginPath()
      ctx.moveTo(headX + 14, headY - 2)
      ctx.quadraticCurveTo(headX + 19, headY - 7, headX + 18, headY - 10)
      ctx.lineTo(headX + 13, headY - 3)
      ctx.fill()
    } else if (accessory === 'halo') {
      ctx.save()
      ctx.strokeStyle = '#facc15'
      ctx.lineWidth = 2.2
      ctx.beginPath()
      ctx.ellipse(headX + 9, headY - 7, 7, 2.5, 0, 0, Math.PI * 2)
      ctx.stroke()
      ctx.restore()
    } else if (accessory === 'vr_visor') {
      ctx.fillStyle = '#06b6d4'
      roundRect(ctx, headX + 3, headY + 5, 14, 6, 2)
      ctx.fill()
      ctx.fillStyle = '#a5f3fc'
      ctx.fillRect(headX + 5, headY + 6.5, 10, 2)
    } else if (accessory === 'straw_hat') {
      ctx.fillStyle = '#fef08a'
      roundRect(ctx, headX - 1, headY - 2, 20, 3, 1.5)
      ctx.fill()
      roundRect(ctx, headX + 4, headY - 8, 10, 6, 2)
      ctx.fill()
      ctx.fillStyle = '#16a34a'
      ctx.fillRect(headX + 4, headY - 3, 10, 1.5)
    }
  }

  ctx.restore()
}

export function renderMantisSniper(ctx, mob, customAction = null, customFrame = null) {
  ctx.save()
  const frame = customFrame !== null ? customFrame : (mob.frame || 0)
  const isAttack =
    customAction === 'attack' ||
    (customAction && customAction.startsWith('attack')) ||
    mob.actionState === 'attack' ||
    (mob.laserTimer && mob.laserTimer > 0)

  const cycleFrame = Math.floor(frame / 6) % 4
  const attFrame = isAttack ? (customFrame !== null ? cycleFrame : (mob.attackPhase || mob.laserPhase || 0)) : 0

  const w = mob.w || 36
  const h = mob.h || 32

  let bobY = 0
  if (!isAttack) {
    bobY = cycleFrame === 1 ? -1.5 : cycleFrame === 2 ? 1 : 0
  } else {
    bobY = attFrame === 3 ? 2 : 0
  }

  ctx.translate(Math.round(mob.x || 0), Math.round((mob.y || 0) + bobY))

  if (mob.hitFlash > 0) {
    ctx.fillStyle = '#ffffff'
    roundRect(ctx, 0, 0, w, h, 4)
    ctx.fill()
    ctx.restore()
    return
  }

  // 1. Digitigrade Titanium Legs (Slender Articulated Piston Struts)
  const legOffset = !isAttack
    ? cycleFrame === 0 ? -2 : cycleFrame === 1 ? 2 : cycleFrame === 2 ? 0 : -1
    : attFrame === 3 ? 3 : 0 // recoil slide back

  ctx.strokeStyle = '#334155'
  ctx.lineWidth = 1.6
  // Rear leg
  ctx.beginPath()
  ctx.moveTo(w - 12 + legOffset, h - 14)
  ctx.lineTo(w - 6 + legOffset, h - 6)
  ctx.lineTo(w - 8 + legOffset, h)
  ctx.stroke()
  // Front leg
  ctx.beginPath()
  ctx.moveTo(w - 20 - legOffset, h - 14)
  ctx.lineTo(w - 26 - legOffset, h - 6)
  ctx.lineTo(w - 24 - legOffset, h)
  ctx.stroke()

  ctx.fillStyle = '#059669'
  ctx.fillRect(w - 10 + legOffset, h - 2, 4, 2)
  ctx.fillRect(w - 26 - legOffset, h - 2, 4, 2)

  // 2. Articulated Segmented Carapace & Spine (Emerald Green)
  const spineGrad = ctx.createLinearGradient(0, 0, 0, h)
  spineGrad.addColorStop(0, '#34d399')
  spineGrad.addColorStop(0.3, '#10b981')
  spineGrad.addColorStop(0.8, '#059669')
  spineGrad.addColorStop(1, '#064e3b')
  ctx.fillStyle = spineGrad

  // Thorax
  roundRect(ctx, w - 24, 10, 16, 12, 4)
  ctx.fill()
  ctx.strokeStyle = '#022c22'
  ctx.lineWidth = 1
  ctx.stroke()

  // Abdomen
  roundRect(ctx, w - 16, 16, 12, 12, 5)
  ctx.fill()
  ctx.stroke()

  // Heatsink Vents on Back
  ctx.fillStyle = '#0f172a'
  ctx.fillRect(w - 14, 12, 6, 1.5)
  ctx.fillRect(w - 14, 15, 6, 1.5)

  // 3. Angular Cyber-Head & Red Targeting Optic Flare
  const headX = w - 28
  const headY = 6
  ctx.fillStyle = '#059669'
  ctx.beginPath()
  ctx.moveTo(headX + 8, headY)
  ctx.lineTo(headX, headY + 5)
  ctx.lineTo(headX + 4, headY + 11)
  ctx.lineTo(headX + 10, headY + 7)
  ctx.closePath()
  ctx.fill()
  ctx.strokeStyle = '#022c22'
  ctx.lineWidth = 1
  ctx.stroke()

  // Piercing Red Optic Eye
  ctx.fillStyle = '#ef4444'
  ctx.beginPath()
  ctx.arc(headX + 2, headY + 6, 2.5, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(headX + 1.5, headY + 5, 1, 1)

  // 4. Folding Scythe Arms / Railgun Barrel Assembly
  let scythePitch = 0
  if (!isAttack) {
    // Idle scythe sway
    scythePitch = cycleFrame === 0 ? 0.1 : cycleFrame === 1 ? -0.15 : cycleFrame === 2 ? 0.2 : 0
  } else {
    // Attack barrel alignment
    scythePitch = attFrame === 0 ? -0.1 : attFrame === 1 ? 0 : attFrame === 2 ? 0 : 0.25
  }

  ctx.save()
  ctx.translate(headX + 4, headY + 8)
  ctx.rotate(scythePitch)

  if (!isAttack || attFrame === 0) {
    // Folded Curved Scythes
    ctx.strokeStyle = '#10b981'
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.lineTo(-10, -6)
    ctx.lineTo(-14, 4)
    ctx.stroke()

    ctx.strokeStyle = '#e2e8f0'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(-2, 0)
    ctx.lineTo(-10, -5)
    ctx.lineTo(-14, 4)
    ctx.stroke()
  } else {
    // Locked Horizontal Precision Railgun Rifle Barrel
    ctx.fillStyle = '#1e293b'
    roundRect(ctx, -20, -3, 20, 5, 1.5)
    ctx.fill()
    ctx.fillStyle = '#10b981'
    ctx.fillRect(-18, -2, 16, 1.5)
    ctx.fillStyle = '#00f0ff'
    ctx.fillRect(-22, -1.5, 3, 2)
  }
  ctx.restore()

  // 5. ATTACK: 4-Frame Railgun Blast & Recoil
  if (isAttack) {
    if (attFrame === 0) {
      // F1: Red Optic Sniper Lens Flare Crosshair
      ctx.save()
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.85)'
      ctx.lineWidth = 1.2
      ctx.beginPath()
      ctx.moveTo(headX + 2 - 12, headY + 6)
      ctx.lineTo(headX + 2 + 12, headY + 6)
      ctx.moveTo(headX + 2, headY + 6 - 12)
      ctx.lineTo(headX + 2, headY + 6 + 12)
      ctx.stroke()
      ctx.fillStyle = '#f87171'
      ctx.beginPath()
      ctx.arc(headX + 2, headY + 6, 4, 0, Math.PI * 2)
      ctx.stroke()
      ctx.restore()
    } else if (attFrame === 1) {
      // F2: Barrel Locked + Cyan Vortex Charge Focus
      ctx.fillStyle = '#00f0ff'
      ctx.beginPath()
      ctx.arc(headX - 16, headY + 8, 4, 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeStyle = '#ffffff'
      ctx.lineWidth = 1
      ctx.stroke()
    } else if (attFrame === 2) {
      // F3: Thick Cyan Railgun Beam Discharge + Yellow Star Burst
      const bLen = 160
      ctx.save()
      // Outer Cyan Beam
      ctx.strokeStyle = 'rgba(0, 240, 255, 0.5)'
      ctx.lineWidth = 7
      ctx.beginPath()
      ctx.moveTo(headX - 16, headY + 8)
      ctx.lineTo(headX - 16 - bLen, headY + 8)
      ctx.stroke()

      // Solid Core Beam
      ctx.strokeStyle = '#38bdf8'
      ctx.lineWidth = 3.5
      ctx.beginPath()
      ctx.moveTo(headX - 16, headY + 8)
      ctx.lineTo(headX - 16 - bLen, headY + 8)
      ctx.stroke()

      // Pure White Laser Spine
      ctx.strokeStyle = '#ffffff'
      ctx.lineWidth = 1.6
      ctx.beginPath()
      ctx.moveTo(headX - 16, headY + 8)
      ctx.lineTo(headX - 16 - bLen, headY + 8)
      ctx.stroke()

      // Explosive Yellow 8-Point Star
      const starX = headX - 16
      const starY = headY + 8
      ctx.fillStyle = '#fde047'
      ;[0, 45, 90, 135].forEach((deg) => {
        const rad = (deg * Math.PI) / 180
        ctx.fillRect(starX + Math.cos(rad) * 6 - 1, starY + Math.sin(rad) * 6 - 1, 2.5, 2.5)
        ctx.fillRect(starX - Math.cos(rad) * 6 - 1, starY - Math.sin(rad) * 6 - 1, 2.5, 2.5)
      })
      ctx.restore()
    } else if (attFrame === 3) {
      // F4: Heavy Recoil Slide Back + White Exhaust Plumes
      ctx.fillStyle = 'rgba(241, 245, 249, 0.85)'
      ctx.beginPath()
      ctx.arc(w - 8, 8, 4.5, 0, Math.PI * 2)
      ctx.arc(w - 2, 4, 6, 0, Math.PI * 2)
      ctx.arc(w + 4, 6, 4, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  ctx.restore()
}

