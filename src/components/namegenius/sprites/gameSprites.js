// Canvas sprite drawing copied from the live NameGenius game (DomainGameEngine.jsx, git commit 130efcc, 2026-09-24).
// Plain ctx calls only. Do not edit the drawing code: it must match the live app.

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

export function renderBeetleInfantry(ctx, mob, customAction = null, customFrame = null) {
  ctx.save()
  const frame = customFrame !== null ? customFrame : (mob.frame || 0)
  const isAttack =
    customAction === 'attack' ||
    (customAction && customAction.startsWith('attack')) ||
    mob.actionState === 'attack' ||
    (mob.laserTimer && mob.laserTimer > 0)

  const cycleFrame = Math.floor(frame / 6) % 4
  const attFrame = isAttack ? (customFrame !== null ? cycleFrame : (mob.attackPhase || mob.laserPhase || 0)) : 0

  const w = mob.w || 34
  const h = mob.h || 24
  const centerX = w / 2

  let bobY = 0
  if (!isAttack) {
    bobY = cycleFrame === 1 ? 1 : cycleFrame === 2 ? -1 : 0
  } else {
    bobY = attFrame === 0 ? 1 : attFrame === 3 ? 2 : 0
  }

  ctx.translate(Math.round(mob.x || 0), Math.round((mob.y || 0) + bobY))

  if (mob.hitFlash > 0) {
    ctx.fillStyle = '#ffffff'
    roundRect(ctx, 0, 0, w, h, 4)
    ctx.fill()
    ctx.restore()
    return
  }

  // 1. Hydraulic Piston Walking Legs (4 articulated legs)
  const legStride = !isAttack
    ? cycleFrame === 0 ? -2 : cycleFrame === 1 ? 0 : cycleFrame === 2 ? 2 : 0
    : attFrame === 3 ? 1 : 0

  // Rear Legs (Dark Iron)
  ctx.fillStyle = '#1e293b'
  ctx.fillRect(4 + legStride, h - 8, 3, 8)
  ctx.fillRect(w - 7 - legStride, h - 8, 3, 8)
  ctx.fillStyle = '#0f172a'
  ctx.fillRect(3 + legStride, h - 2, 5, 2)
  ctx.fillRect(w - 8 - legStride, h - 2, 5, 2)

  // Front Hydraulic Pistons (Silver Piston Rods + Terracotta Foot Sabatons)
  ctx.fillStyle = '#94a3b8'
  ctx.fillRect(8 - legStride, h - 7, 2.5, 7)
  ctx.fillRect(w - 11 + legStride, h - 7, 2.5, 7)
  ctx.fillStyle = '#ea580c'
  roundRect(ctx, 6 - legStride, h - 3, 5, 3, 1)
  ctx.fill()
  roundRect(ctx, w - 13 + legStride, h - 3, 5, 3, 1)
  ctx.fill()

  // 2. Terracotta Armored Shell Body (Rounded Heavy Beetle Carapace)
  const shellGrad = ctx.createLinearGradient(0, 2, 0, h - 4)
  shellGrad.addColorStop(0, '#f97316')
  shellGrad.addColorStop(0.3, '#ea580c')
  shellGrad.addColorStop(0.8, '#c2410c')
  shellGrad.addColorStop(1, '#7c2d12')
  ctx.fillStyle = shellGrad
  roundRect(ctx, 4, 3, w - 8, h - 8, 6)
  ctx.fill()
  ctx.strokeStyle = '#0f172a'
  ctx.lineWidth = 1.2
  ctx.stroke()

  // Shell Dorsal Seamline & Brass Rivets
  ctx.strokeStyle = '#7c2d12'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(centerX, 4)
  ctx.lineTo(centerX, h - 6)
  ctx.stroke()

  ctx.fillStyle = '#fbbf24'
  ctx.fillRect(7, 6, 1.5, 1.5)
  ctx.fillRect(w - 9, 6, 1.5, 1.5)
  ctx.fillRect(7, h - 10, 1.5, 1.5)
  ctx.fillRect(w - 9, h - 10, 1.5, 1.5)

  // Top Carapace Highlight Bevel
  ctx.fillStyle = '#fdba74'
  ctx.fillRect(8, 4.5, w - 16, 1.5)

  // 3. Dark Slate Head Segment with Antenna Sensors
  ctx.fillStyle = '#1e293b'
  roundRect(ctx, 0, 7, 7, 10, 2)
  ctx.fill()
  ctx.strokeStyle = '#0f172a'
  ctx.lineWidth = 0.9
  ctx.stroke()

  // Antennae
  ctx.strokeStyle = '#64748b'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(2, 7)
  ctx.lineTo(-2, 3)
  ctx.moveTo(2, 17)
  ctx.lineTo(-2, 21)
  ctx.stroke()
  ctx.fillStyle = '#fbbf24'
  ctx.fillRect(-3, 2, 2, 2)
  ctx.fillRect(-3, 20, 2, 2)

  // 4. Golden Circular Optical Eye Lens
  const eyeX = 3
  const eyeY = 12
  const eyeR = 3.5

  ctx.fillStyle = '#020617'
  ctx.beginPath()
  ctx.arc(eyeX, eyeY, eyeR + 1, 0, Math.PI * 2)
  ctx.fill()

  ctx.fillStyle = '#fbbf24'
  ctx.beginPath()
  ctx.arc(eyeX, eyeY, eyeR, 0, Math.PI * 2)
  ctx.fill()

  ctx.fillStyle = '#ffffff'
  ctx.fillRect(eyeX - 1, eyeY - 1, 1.5, 1.5)

  // 5. ATTACK: 4-Frame Plasmic Overload Dynamics
  if (isAttack) {
    if (attFrame === 0) {
      // F1: Eye Lens Flare Ignition
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.8)'
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.arc(eyeX, eyeY, eyeR + 3, 0, Math.PI * 2)
      ctx.stroke()
    } else if (attFrame === 1) {
      // F2: Overcharge Plasma Buildup & Cyan Energy Rings
      ctx.strokeStyle = '#00f0ff'
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.arc(eyeX - 4, eyeY, 6, 0, Math.PI * 2)
      ctx.stroke()
      ctx.strokeStyle = '#fbbf24'
      ctx.beginPath()
      ctx.arc(eyeX - 8, eyeY, 9, 0, Math.PI * 2)
      ctx.stroke()
    } else if (attFrame === 2) {
      // F3: Solid Horizontal Cyan/Yellow Plasma Laser Blast
      const bLen = 140
      ctx.save()
      // Outer Cyan Plasma Glow
      ctx.strokeStyle = 'rgba(6, 182, 212, 0.45)'
      ctx.lineWidth = 8
      ctx.beginPath()
      ctx.moveTo(eyeX, eyeY)
      ctx.lineTo(eyeX - bLen, eyeY)
      ctx.stroke()

      // Mid Cyan Beam
      ctx.strokeStyle = '#38bdf8'
      ctx.lineWidth = 4.5
      ctx.beginPath()
      ctx.moveTo(eyeX, eyeY)
      ctx.lineTo(eyeX - bLen, eyeY)
      ctx.stroke()

      // Inner Pure White Core
      ctx.strokeStyle = '#ffffff'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(eyeX, eyeY)
      ctx.lineTo(eyeX - bLen, eyeY)
      ctx.stroke()

      // Radial Golden Muzzle Flash Sparks
      ;[0, 45, 90, 135, 180, 225, 270, 315].forEach((deg) => {
        const rad = (deg * Math.PI) / 180
        ctx.fillStyle = '#fde047'
        ctx.fillRect(eyeX + Math.cos(rad) * 6 - 1, eyeY + Math.sin(rad) * 6 - 1, 2, 2)
      })
      ctx.restore()
    } else if (attFrame === 3) {
      // F4: Head Dip & Dual Grey Exhaust Smoke Clouds
      ctx.fillStyle = 'rgba(148, 163, 184, 0.8)'
      ctx.beginPath()
      ctx.arc(w - 6, 0, 4, 0, Math.PI * 2)
      ctx.arc(w - 2, -4, 5, 0, Math.PI * 2)
      ctx.arc(w - 10, -3, 3.5, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  ctx.restore()
}

export function renderBossMech(ctx, boss, customAction = null, customFrame = null) {
  const frame = customFrame !== null ? customFrame : Date.now() * 0.008
  const isAttack =
    customAction === 'attack' ||
    (customAction && customAction.startsWith('attack')) ||
    boss.actionState === 'attack' ||
    (boss.actionState && boss.actionState.includes('DASH')) ||
    (boss.actionState && boss.actionState.includes('SALVO')) ||
    (boss.actionState && boss.actionState.includes('MORTAR')) ||
    boss.isDashing
  const cycleFrame = Math.floor(frame / 6) % 4
  const attFrame = isAttack ? (customFrame !== null ? cycleFrame : (boss.attackPhase || 0)) : 0

  const w = boss.w || 56
  const h = boss.h || 50
  const centerX = w / 2

  // Body Y and tilt offsets based on 4-frame cycle
  let bodyY = 0
  let bodyTilt = 0
  if (!isAttack) {
    // IDLE: 4-Frame Diesel Combat Walker Cycle (I1, I2, I3, I4)
    bodyY = cycleFrame === 0 ? 0 : cycleFrame === 1 ? 1.5 : cycleFrame === 2 ? -1.5 : 1
  } else {
    // ATTACK: 4-Frame Rocket Drill Dash Cycle (A1, A2, A3, A4)
    bodyY = attFrame === 0 ? 4 : attFrame === 1 ? -2 : attFrame === 2 ? -1 : 2
    bodyTilt = attFrame === 0 ? 0.12 : attFrame === 1 ? 0.35 : attFrame === 2 ? 0.25 : 0
  }

  ctx.save()
  ctx.translate(0, bodyY)
  if (bodyTilt !== 0) {
    ctx.rotate(bodyTilt)
  }

  // 1. REAR BACKPACK TURBINE & THRUSTER FLAMES
  const bpX = w - 12
  const bpY = 12

  // Heavy Cylindrical Jet Backpack Unit
  ctx.fillStyle = '#1e293b'
  roundRect(ctx, bpX, bpY, 10, 22, 3)
  ctx.fill()
  ctx.strokeStyle = '#0f172a'
  ctx.lineWidth = 1.2
  ctx.stroke()
  ctx.fillStyle = '#475569'
  ctx.fillRect(bpX + 2, bpY + 3, 6, 3)
  ctx.fillRect(bpX + 2, bpY + 16, 6, 3)

  // Thruster Flames
  if (!isAttack) {
    // IDLE (I1-I4): Dual Flame Puff + Floating Ember Sparks
    const fLen = 8 + Math.sin(frame * 0.4) * 4 + (cycleFrame === 2 ? 3 : 0)
    ctx.fillStyle = '#f97316'
    ctx.beginPath()
    ctx.moveTo(bpX + 8, bpY + 10)
    ctx.lineTo(bpX + 8 + fLen, bpY + 14)
    ctx.lineTo(bpX + 8, bpY + 18)
    ctx.closePath()
    ctx.fill()

    ctx.fillStyle = '#fde047'
    ctx.beginPath()
    ctx.moveTo(bpX + 8, bpY + 12)
    ctx.lineTo(bpX + 8 + fLen * 0.6, bpY + 14)
    ctx.lineTo(bpX + 8, bpY + 16)
    ctx.closePath()
    ctx.fill()

    // Floating Ember Sparks (I1, I2, I3)
    const sp1 = (frame * 0.3) % 10
    const sp2 = (frame * 0.3 + 5) % 10
    ctx.fillStyle = '#fde047'
    ctx.fillRect(bpX + 10 + sp1, bpY + 11 - (sp1 % 4), 2, 2)
    ctx.fillRect(bpX + 12 + sp2, bpY + 16 + (sp2 % 4), 1.5, 1.5)
  } else {
    // ATTACK: 4-Frame Rocket Thruster Dynamics
    if (attFrame === 0) {
      // A1: Huge Multi-Layered Blue & Yellow Rocket Ignition Plume
      const fLen = 28 + Math.sin(frame * 0.6) * 6
      ctx.fillStyle = 'rgba(6, 182, 212, 0.45)'
      ctx.beginPath()
      ctx.moveTo(bpX + 8, bpY + 6)
      ctx.lineTo(bpX + 8 + fLen + 6, bpY + 14)
      ctx.lineTo(bpX + 8, bpY + 22)
      ctx.closePath()
      ctx.fill()

      ctx.fillStyle = '#38bdf8'
      ctx.beginPath()
      ctx.moveTo(bpX + 8, bpY + 8)
      ctx.lineTo(bpX + 8 + fLen, bpY + 14)
      ctx.lineTo(bpX + 8, bpY + 20)
      ctx.closePath()
      ctx.fill()

      ctx.fillStyle = '#fde047'
      ctx.beginPath()
      ctx.moveTo(bpX + 8, bpY + 10)
      ctx.lineTo(bpX + 8 + fLen * 0.65, bpY + 14)
      ctx.lineTo(bpX + 8, bpY + 18)
      ctx.closePath()
      ctx.fill()

      ctx.fillStyle = '#ffffff'
      ctx.fillRect(bpX + 8, bpY + 12.5, fLen * 0.35, 3)
    } else if (attFrame === 1) {
      // A2: High-Speed Blazing Horizontal Orange/Yellow Speed Thrust & Streaks
      const fLen = 36 + Math.sin(frame * 0.8) * 8
      ctx.fillStyle = '#ea580c'
      ctx.beginPath()
      ctx.moveTo(bpX + 8, bpY + 6)
      ctx.lineTo(bpX + 8 + fLen, bpY + 14)
      ctx.lineTo(bpX + 8, bpY + 22)
      ctx.closePath()
      ctx.fill()

      ctx.fillStyle = '#fde047'
      ctx.beginPath()
      ctx.moveTo(bpX + 8, bpY + 9)
      ctx.lineTo(bpX + 8 + fLen * 0.7, bpY + 14)
      ctx.lineTo(bpX + 8, bpY + 19)
      ctx.closePath()
      ctx.fill()

      // Speed lines rushing behind
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.75)'
      ctx.lineWidth = 1.2
      ;[-6, 0, 6, 12].forEach((sy, idx) => {
        const lx = bpX + 16 + (idx * 6)
        ctx.beginPath()
        ctx.moveTo(lx, bpY + 14 + sy)
        ctx.lineTo(lx + 18, bpY + 14 + sy)
        ctx.stroke()
      })
    } else if (attFrame === 2) {
      // A3: Billowing Grey Exhaust Smoke Cloud + Afterburner Flame
      ctx.fillStyle = 'rgba(100, 116, 139, 0.75)'
      ctx.beginPath()
      ctx.arc(bpX + 16, bpY + 14, 8, 0, Math.PI * 2)
      ctx.arc(bpX + 24, bpY + 10, 9, 0, Math.PI * 2)
      ctx.arc(bpX + 26, bpY + 18, 7.5, 0, Math.PI * 2)
      ctx.fill()

      ctx.fillStyle = '#f97316'
      ctx.beginPath()
      ctx.moveTo(bpX + 8, bpY + 10)
      ctx.lineTo(bpX + 20, bpY + 14)
      ctx.lineTo(bpX + 8, bpY + 18)
      ctx.closePath()
      ctx.fill()
    } else if (attFrame === 3) {
      // A4: Skid Dust & Smoke Clouds at feet
      ctx.fillStyle = 'rgba(148, 163, 184, 0.7)'
      ctx.beginPath()
      ctx.arc(4, h + 2, 7, 0, Math.PI * 2)
      ctx.arc(-4, h - 2, 8, 0, Math.PI * 2)
      ctx.arc(w - 4, h + 2, 6, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  // 2. BIPEDAL MECH LEGS WITH HYDRAULIC PISTONS & RED SABATONS
  if (!isAttack) {
    // IDLE 4-Frame Walking Strides
    let lLegX = 12
    let lLegY = h - 8
    let rLegX = 26
    let rLegY = h - 8

    if (cycleFrame === 0) {
      lLegX = 10
      rLegX = 24
    } else if (cycleFrame === 1) {
      lLegX = 14
      lLegY = h - 11 // raised
      rLegX = 26
    } else if (cycleFrame === 2) {
      lLegX = 26
      rLegX = 8
    } else {
      lLegX = 22
      rLegX = 18
      rLegY = h - 11 // raised
    }

    // Rear Leg (Left)
    ctx.fillStyle = '#1e293b'
    ctx.fillRect(lLegX, lLegY, 6.5, 10)
    ctx.fillStyle = '#dc2626'
    roundRect(ctx, lLegX - 1.5, lLegY + 1, 9, 5.5, 1.5) // Red knee pad
    ctx.fill()
    ctx.fillStyle = '#dc2626'
    roundRect(ctx, lLegX - 2, lLegY + 8, 10, 3.5, 1) // Red ankle armor
    ctx.fill()
    ctx.fillStyle = '#0f172a'
    ctx.fillRect(lLegX - 3, lLegY + 10, 11, 2.5) // Sole

    // Front Leg (Right)
    ctx.fillStyle = '#0f172a'
    ctx.fillRect(rLegX, rLegY, 7, 10)
    ctx.fillStyle = '#b91c1c'
    roundRect(ctx, rLegX - 1.5, rLegY + 1, 9.5, 6, 1.5) // Red knee pad
    ctx.fill()
    ctx.fillStyle = '#b91c1c'
    roundRect(ctx, rLegX - 2, rLegY + 8, 10.5, 4, 1) // Red ankle armor
    ctx.fill()
    ctx.fillStyle = '#020617'
    ctx.fillRect(rLegX - 3, rLegY + 10.5, 12, 2.5) // Sole
  } else {
    // ATTACK Leg Postures
    if (attFrame === 0) {
      // A1: Deep crouch stance
      ctx.fillStyle = '#1e293b'
      ctx.fillRect(10, h - 5, 8, 7)
      ctx.fillRect(24, h - 5, 8, 7)
      ctx.fillStyle = '#dc2626'
      roundRect(ctx, 8, h - 3, 11, 5, 1.5)
      roundRect(ctx, 22, h - 3, 11, 5, 1.5)
      ctx.fill()
    } else if (attFrame === 1 || attFrame === 2) {
      // A2/A3: Horizontal sprint flight trailing behind
      ctx.fillStyle = '#1e293b'
      ctx.fillRect(w - 2, h - 16, 10, 6)
      ctx.fillRect(w + 6, h - 22, 10, 6)
      ctx.fillStyle = '#dc2626'
      roundRect(ctx, w - 1, h - 18, 7, 8, 1.5)
      roundRect(ctx, w + 7, h - 24, 7, 8, 1.5)
      ctx.fill()
    } else {
      // A4: Skid brake stance
      ctx.fillStyle = '#1e293b'
      ctx.fillRect(8, h - 6, 8, 8)
      ctx.fillRect(24, h - 6, 8, 8)
      ctx.fillStyle = '#dc2626'
      roundRect(ctx, 6, h - 4, 11, 6, 1.5)
      roundRect(ctx, 22, h - 4, 11, 6, 1.5)
      ctx.fill()
    }
  }

  // 3. REAR ARM (RIGHT GAUNTLET)
  ctx.fillStyle = '#1e293b'
  roundRect(ctx, w - 14, 16, 6, 12, 2)
  ctx.fill()
  ctx.fillStyle = '#dc2626'
  roundRect(ctx, w - 16, 14, 8, 6, 2) // Shoulder pauldron
  ctx.fill()
  roundRect(ctx, w - 15, 24, 7, 6, 2) // Red fist
  ctx.fill()

  // 4. MAIN HEAVY ARMORED CRIMSON CHASSIS & TORSO
  ctx.fillStyle = boss.hitFlash > 0 ? '#ffffff' : '#b91c1c'
  roundRect(ctx, 6, 4, w - 14, h - 14, 6)
  ctx.fill()
  ctx.strokeStyle = '#020617'
  ctx.lineWidth = 1.6
  ctx.stroke()

  // Red Chest Armor Plate with Top Highlights
  ctx.fillStyle = '#dc2626'
  roundRect(ctx, 8, 12, w - 18, 14, 3)
  ctx.fill()
  ctx.fillStyle = '#f87171'
  ctx.fillRect(10, 13, w - 22, 2) // Highlight bevel

  // Dark Segmented Chest Vent Grilles
  ctx.fillStyle = '#0f172a'
  for (let gy = 20; gy <= 24; gy += 2.5) {
    ctx.fillRect(14, gy, w - 30, 1.2)
  }

  // 5. CRIMSON DOME HELMET & GLOWING CYAN 404 DIGITAL VISOR
  ctx.fillStyle = '#dc2626'
  roundRect(ctx, 12, 0, w - 26, 12, 5)
  ctx.fill()
  ctx.strokeStyle = '#020617'
  ctx.lineWidth = 1.4
  ctx.stroke()

  // Helmet Top Highlight
  ctx.fillStyle = '#f87171'
  ctx.fillRect(16, 1.5, w - 34, 1.5)

  // Shiny Black Visor Housing
  ctx.fillStyle = '#020617'
  roundRect(ctx, 15, 4, w - 30, 8, 2.5)
  ctx.fill()
  ctx.strokeStyle = '#083344'
  ctx.lineWidth = 0.9
  ctx.stroke()

  // Glowing Cyan Digital "404" Matrix Text
  ctx.fillStyle = '#00f0ff'
  ctx.font = 'bold 7px "JetBrains Mono", monospace'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('404', centerX - 1, 8)
  ctx.textBaseline = 'alphabetic'
  ctx.textAlign = 'start'

  // 6. FORWARD LEFT ARM & ROTATING CONICAL DIAMOND DRILL
  let drillX = 2
  let drillY = h / 2 - 2
  let drillRot = !isAttack ? frame * 0.3 : frame * 0.8
  let drillPitch = 0

  if (!isAttack) {
    drillPitch = cycleFrame === 0 ? 0.25 : cycleFrame === 1 ? -0.1 : cycleFrame === 2 ? 0.0 : 0.2
  } else {
    drillPitch = attFrame === 0 ? 0.05 : attFrame === 1 ? 0 : attFrame === 2 ? 0 : 0.4
    drillX = attFrame === 1 ? -4 : attFrame === 2 ? -6 : 2
  }

  // Red Shoulder Pauldron (Left)
  ctx.fillStyle = '#dc2626'
  roundRect(ctx, drillX + 10, drillY - 4, 10, 8, 3)
  ctx.fill()
  ctx.strokeStyle = '#020617'
  ctx.lineWidth = 1
  ctx.stroke()

  // Slate Forearm Mount
  ctx.fillStyle = '#334155'
  roundRect(ctx, drillX + 6, drillY - 2, 7, 6, 2)
  ctx.fill()

  // Diamond Spiral Drill Assembly
  ctx.save()
  ctx.translate(drillX + 6, drillY + 1)
  ctx.rotate(drillPitch)

  // Rotating Drill Cone
  ctx.fillStyle = '#cbd5e1'
  ctx.beginPath()
  ctx.moveTo(0, -7.5)
  ctx.lineTo(-18, 0)
  ctx.lineTo(0, 7.5)
  ctx.closePath()
  ctx.fill()
  ctx.strokeStyle = '#1e293b'
  ctx.lineWidth = 1.2
  ctx.stroke()

  // Steel Drill Spiral Flute Cuts & Diamond Facets
  for (let fl = 0; fl < 4; fl++) {
    const flPhase = (drillRot + fl * (Math.PI / 2)) % (Math.PI * 2)
    const flX = -3 - fl * 3.5
    const flH = 6.5 - fl * 1.2
    ctx.strokeStyle = (fl % 2 === 0) ? '#475569' : '#00f0ff'
    ctx.lineWidth = 1.2
    ctx.beginPath()
    ctx.moveTo(flX, -flH * Math.cos(flPhase))
    ctx.lineTo(flX - 2.5, flH * Math.sin(flPhase))
    ctx.stroke()
  }

  // Sharp Drill Needle Point
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(-19, -1, 3, 2)

  // ATTACK A3: Massive Circular Shower of Radial Impact Sparks from Drill Tip
  if (isAttack && attFrame === 2) {
    ctx.save()
    const sparkColors = ['#fde047', '#f97316', '#ffffff', '#ea580c']
    for (let spk = 0; spk < 10; spk++) {
      const spkAng = (spk * Math.PI) / 5 + frame * 0.4
      const spkDist = 8 + (spk % 3) * 5
      ctx.fillStyle = sparkColors[spk % sparkColors.length]
      ctx.fillRect(-18 + Math.cos(spkAng) * spkDist, Math.sin(spkAng) * spkDist, 2.5, 2.5)
    }
    // High-RPM White Motion Blur Arcs
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)'
    ctx.lineWidth = 1.4
    ctx.beginPath()
    ctx.arc(-8, 0, 9, -Math.PI * 0.4, Math.PI * 0.4)
    ctx.stroke()
    ctx.restore()
  }

  // ATTACK A4: Residual Sparks on Ground
  if (isAttack && attFrame === 3) {
    ctx.fillStyle = '#fde047'
    ;[-14, -18, -22].forEach((sx, idx) => {
      ctx.fillRect(sx, 6 + (idx % 2) * 3, 2, 2)
    })
  }

  ctx.restore()
  ctx.restore()
}

export function renderPhishingHydra(ctx, boss, customAction = null, customFrame = null) {
  const frame = customFrame !== null ? customFrame : Date.now() * 0.006
  const isAttack =
    customAction === 'attack' ||
    boss.actionState === 'attack' ||
    (boss.actionState && boss.actionState.includes('VENOM')) ||
    (boss.actionState && boss.actionState.includes('SLIME')) ||
    (boss.actionState && boss.actionState.includes('ACID'))
  const cycleFrame = Math.floor(frame / 6) % 4
  const attFrame = customAction === 'attack' ? cycleFrame : (boss.attackPhase || 0)

  const w = boss.w || 64
  const h = boss.h || 58
  const centerX = w / 2

  // 1. Heavy Reinforced Bio-Vat Tank with Hydraulic Anchor Feet
  ctx.fillStyle = '#1e293b'
  roundRect(ctx, 4, h - 22, w - 8, 22, 4)
  ctx.fill()
  ctx.strokeStyle = '#020617'
  ctx.lineWidth = 1.4
  ctx.stroke()

  // Base platform footings
  ctx.fillStyle = '#0f172a'
  ctx.fillRect(2, h - 4, 8, 4)
  ctx.fillRect(w - 10, h - 4, 8, 4)
  ctx.fillRect(centerX - 6, h - 3, 12, 3)

  // Vertical Fluid Level Meter Tubes with Glowing Green Acid
  ctx.fillStyle = '#020617'
  roundRect(ctx, 8, h - 18, 5, 12, 1)
  roundRect(ctx, w - 13, h - 18, 5, 12, 1)
  ctx.fill()
  ctx.fillStyle = '#22c55e'
  ctx.fillRect(9, h - 16, 3, 8)
  ctx.fillRect(w - 12, h - 16, 3, 8)

  // Dark Iron Reinforcing Hoops
  ctx.fillStyle = '#334155'
  ctx.fillRect(4, h - 20, w - 8, 2.5)
  ctx.fillRect(4, h - 8, w - 8, 2.5)

  // 2. Bubbling Luminescent Lime-Green Slime Overflowing Rim
  ctx.fillStyle = '#10b981'
  ctx.fillRect(6, h - 23, w - 12, 6)
  // Slime drips
  ctx.fillStyle = '#22c55e'
  ctx.fillRect(10, h - 18, 3, 5)
  ctx.fillRect(w - 18, h - 18, 3.5, 7)
  ctx.fillRect(centerX - 2, h - 18, 4, 4)

  // Animated bubbling slime bubbles
  for (let b = 0; b < 4; b++) {
    const bPhase = (frame * 0.3 + b * 1.5) % 3
    const bx = 12 + b * 11
    const by = h - 22 - bPhase * 3
    ctx.fillStyle = '#86efac'
    ctx.beginPath()
    ctx.arc(bx, by, 2, 0, Math.PI * 2)
    ctx.fill()
  }

  // 3. 3 Cybernetic Serpent Heads (Left, Middle, Right)
  const neckGlow = isAttack && attFrame === 0

  ;[-1, 0, 1].forEach((pos, idx) => {
    // S-curve wave offset
    let headYOffset = 0
    let neckSway = 0

    if (!isAttack) {
      // IDLE 4-Frame Undulation (Staggered Heights)
      if (cycleFrame === 0) {
        headYOffset = pos === -1 ? 2 : pos === 0 ? -6 : 5
      } else if (cycleFrame === 1) {
        headYOffset = pos === -1 ? 6 : pos === 0 ? -4 : 0
      } else if (cycleFrame === 2) {
        headYOffset = pos === -1 ? 1 : pos === 0 ? -8 : -3
      } else {
        headYOffset = pos === -1 ? -5 : pos === 0 ? 0 : 4
      }
      neckSway = Math.sin(frame * 0.2 + idx * 2) * 3
    } else {
      // ATTACK Stances
      if (attFrame === 0) {
        headYOffset = -4
      } else if (attFrame === 1 || attFrame === 2) {
        headYOffset = pos === 0 ? -8 : -4
        neckSway = pos * 3
      } else {
        headYOffset = 6 // recoil back into vat
      }
    }

    const hx = centerX + pos * 18 + neckSway
    const hy = 16 + headYOffset

    // Coiling Serpent Neck
    ctx.save()
    if (neckGlow) {
      ctx.strokeStyle = '#86efac'
      ctx.lineWidth = 11
      ctx.beginPath()
      ctx.moveTo(hx, hy + 6)
      ctx.quadraticCurveTo(centerX + pos * 12, (hy + h - 22) / 2, centerX + pos * 14, h - 20)
      ctx.stroke()
    }

    ctx.strokeStyle = neckGlow ? '#22c55e' : '#064e3b'
    ctx.lineWidth = 8
    ctx.beginPath()
    ctx.moveTo(hx, hy + 6)
    ctx.quadraticCurveTo(centerX + pos * 12, (hy + h - 22) / 2, centerX + pos * 14, h - 20)
    ctx.stroke()

    // Inner neck scale segment
    ctx.strokeStyle = neckGlow ? '#ffffff' : '#047857'
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.moveTo(hx, hy + 6)
    ctx.quadraticCurveTo(centerX + pos * 12, (hy + h - 22) / 2, centerX + pos * 14, h - 20)
    ctx.stroke()
    ctx.restore()

    // Viper Head
    ctx.save()
    ctx.translate(hx, hy)
    ctx.fillStyle = neckGlow ? '#22c55e' : '#0f766e'
    roundRect(ctx, -8, -6, 16, 13, 4)
    ctx.fill()
    ctx.strokeStyle = '#022c22'
    ctx.lineWidth = 1.2
    ctx.stroke()

    // Snout and upper jaw
    ctx.fillStyle = neckGlow ? '#86efac' : '#10b981'
    roundRect(ctx, -6, -4, 12, 7, 2)
    ctx.fill()

    // Glowing Crimson Eyes
    ctx.fillStyle = '#ef4444'
    ctx.fillRect(-5, -2, 3, 2.5)
    ctx.fillRect(2, -2, 3, 2.5)
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(-4, -1.5, 1, 1)
    ctx.fillRect(3, -1.5, 1, 1)

    // Razor Sharp White Fangs
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(-4, 5, 2, 4)
    ctx.fillRect(2, 5, 2, 4)

    // Dripping Neon Acid Droplets
    ctx.fillStyle = '#22c55e'
    ctx.fillRect(-3, 8, 1.5, 3)
    ctx.fillRect(3, 8, 1.5, 3)
    ctx.restore()

    // 4. ATTACK: Venom Lasers & Acid Sprays
    if (isAttack) {
      if (attFrame === 1) {
        // Frame 1: Criss-Crossing Venom Laser Bolts
        ctx.save()
        ctx.strokeStyle = '#86efac'
        ctx.lineWidth = 2.5
        ;[-1, 1].forEach((crossDir) => {
          ctx.beginPath()
          ctx.moveTo(hx + pos * 4, hy + 6)
          ctx.lineTo(hx - 28, hy + 6 + crossDir * 14)
          ctx.stroke()
        })
        ctx.strokeStyle = '#22c55e'
        ctx.lineWidth = 1.2
        ;[-1, 1].forEach((crossDir) => {
          ctx.beginPath()
          ctx.moveTo(hx + pos * 4, hy + 6)
          ctx.lineTo(hx - 28, hy + 6 + crossDir * 14)
          ctx.stroke()
        })
        ctx.restore()
      } else if (attFrame === 2) {
        // Frame 2: Toxic Acid Spray & Corrosive Vapor Clouds
        ctx.save()
        ctx.fillStyle = 'rgba(34, 197, 94, 0.45)'
        ctx.beginPath()
        ctx.arc(hx - 14, hy + 4, 6, 0, Math.PI * 2)
        ctx.arc(hx - 22, hy - 2, 7.5, 0, Math.PI * 2)
        ctx.fill()

        // Sizzling acid droplets
        ctx.fillStyle = '#86efac'
        ;[-10, -18, -26].forEach((dx, dIdx) => {
          ctx.fillRect(hx + dx, hy + 4 + (dIdx % 2) * 5, 2.5, 2.5)
        })
        ctx.restore()
      }
    }
  })
}

export function renderDDoSTitan(ctx, boss, customAction = null, customFrame = null) {
  const frame = customFrame !== null ? customFrame : (Date.now() * 0.005)
  const isAttack =
    customAction === 'attack' ||
    boss.actionState === 'attack' ||
    (boss.actionState && boss.actionState.includes('SWARM')) ||
    (boss.actionState && boss.actionState.includes('DRONE')) ||
    (boss.actionState && boss.actionState.includes('BEAM'))
  const cycleFrame = Math.floor(frame / 6) % 4
  const attFrame = customAction === 'attack' ? cycleFrame : (boss.attackPhase || 0)

  const w = boss.w || 64
  const h = boss.h || 60
  const centerX = w / 2
  const bobY = !isAttack ? (cycleFrame === 1 ? -2 : cycleFrame === 2 ? 2 : 0) : 0

  ctx.save()
  ctx.translate(0, bobY)

  // 1. Orbiting Deployable Sawblade Escort Drones (Left & Right)
  const droneAng1 = frame * 0.4
  const droneAng2 = frame * 0.4 + Math.PI

  const d1X = centerX + Math.cos(droneAng1) * 28 - (isAttack && attFrame === 2 ? 18 : 0)
  const d1Y = h / 2 + Math.sin(droneAng1) * 12
  const d2X = centerX + Math.cos(droneAng2) * 28 - (isAttack && attFrame === 2 ? 18 : 0)
  const d2Y = h / 2 + Math.sin(droneAng2) * 12

  ;[
    { x: d1X, y: d1Y },
    { x: d2X, y: d2Y },
  ].forEach((dr) => {
    ctx.save()
    ctx.translate(dr.x, dr.y)
    ctx.rotate(frame * 0.8)

    // Outer Sawblade Teeth
    ctx.fillStyle = '#64748b'
    for (let t = 0; t < 6; t++) {
      const a = (t * Math.PI) / 3
      ctx.fillRect(Math.cos(a) * 6 - 1.5, Math.sin(a) * 6 - 1.5, 3.5, 3.5)
    }

    // Sawblade Core
    ctx.fillStyle = '#1e1b4b'
    ctx.beginPath()
    ctx.arc(0, 0, 5, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#a855f7'
    ctx.lineWidth = 1
    ctx.stroke()
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(-1, -1, 2, 2)
    ctx.restore()
  })

  // 2. Monolithic Obsidian Obelisk Chassis with Beveled Apex
  const grad = ctx.createLinearGradient(centerX, 0, centerX, h)
  grad.addColorStop(0, '#3b0764')
  grad.addColorStop(0.3, '#1e1b4b')
  grad.addColorStop(0.7, '#0f0d1e')
  grad.addColorStop(1, '#020617')
  ctx.fillStyle = grad

  // Tapered Obelisk Silhouette
  ctx.beginPath()
  ctx.moveTo(centerX - 10, 4)
  ctx.lineTo(centerX, 0)
  ctx.lineTo(centerX + 10, 4)
  ctx.lineTo(centerX + 16, h - 8)
  ctx.lineTo(centerX, h)
  ctx.lineTo(centerX - 16, h - 8)
  ctx.closePath()
  ctx.fill()
  ctx.strokeStyle = '#8b5cf6'
  ctx.lineWidth = 1.6
  ctx.stroke()

  // Heavy Beveled Edge Facets
  ctx.strokeStyle = '#3b0764'
  ctx.lineWidth = 1.2
  ctx.beginPath()
  ctx.moveTo(centerX, 0)
  ctx.lineTo(centerX, h)
  ctx.moveTo(centerX - 10, 4)
  ctx.lineTo(centerX - 14, h - 10)
  ctx.moveTo(centerX + 10, 4)
  ctx.lineTo(centerX + 14, h - 10)
  ctx.stroke()

  // 3. Side Missile Bay Hatches (Open during attack)
  const isBayOpen = isAttack && (attFrame === 0 || attFrame === 1 || attFrame === 2)
  if (isBayOpen) {
    // Left Bay
    ctx.fillStyle = '#020617'
    roundRect(ctx, centerX - 24, 14, 8, 22, 2)
    ctx.fill()
    ctx.strokeStyle = '#ef4444'
    ctx.lineWidth = 1
    ctx.stroke()
    // Red LED Missile Tubes
    ctx.fillStyle = '#ef4444'
    ctx.fillRect(centerX - 22, 17, 4, 3)
    ctx.fillRect(centerX - 22, 23, 4, 3)
    ctx.fillRect(centerX - 22, 29, 4, 3)

    // Right Bay
    ctx.fillStyle = '#020617'
    roundRect(ctx, centerX + 16, 14, 8, 22, 2)
    ctx.fill()
    ctx.strokeStyle = '#ef4444'
    ctx.lineWidth = 1
    ctx.stroke()
    ctx.fillStyle = '#ef4444'
    ctx.fillRect(centerX + 18, 17, 4, 3)
    ctx.fillRect(centerX + 18, 23, 4, 3)
    ctx.fillRect(centerX + 18, 29, 4, 3)
  }

  // 4. Central Pulsating Violet Plasma Reactor Core
  const coreX = centerX
  const coreY = h / 2 - 2
  const isOvercharging = isAttack && attFrame === 0
  const coreR = isOvercharging ? 10 : 7.5

  // Dark Cavity Bezel
  ctx.fillStyle = '#020617'
  ctx.beginPath()
  ctx.arc(coreX, coreY, coreR + 2, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#a855f7'
  ctx.lineWidth = 1.4
  ctx.stroke()

  // Crackling Vertical Lightning Arcs Inside Core Channel
  ctx.strokeStyle = '#c084fc'
  ctx.lineWidth = 1.2
  ctx.beginPath()
  ctx.moveTo(coreX, 6)
  ctx.lineTo(coreX + (Math.sin(frame * 0.5) * 3), coreY - coreR)
  ctx.moveTo(coreX, h - 8)
  ctx.lineTo(coreX - (Math.cos(frame * 0.5) * 3), coreY + coreR)
  ctx.stroke()

  // Radiant Plasma Core
  const pGrad = ctx.createRadialGradient(coreX, coreY, 1, coreX, coreY, coreR)
  pGrad.addColorStop(0, '#ffffff')
  pGrad.addColorStop(0.3, isOvercharging ? '#fde047' : '#c084fc')
  pGrad.addColorStop(0.7, '#8b5cf6')
  pGrad.addColorStop(1, '#3b0764')
  ctx.fillStyle = pGrad
  ctx.beginPath()
  ctx.arc(coreX, coreY, coreR, 0, Math.PI * 2)
  ctx.fill()

  // 5. ATTACK: 5-Way Swarm Salvo Fan Launch
  if (isAttack) {
    if (attFrame === 0) {
      // Core Nova Flare
      ctx.fillStyle = '#ffffff'
      ctx.beginPath()
      ctx.arc(coreX, coreY, 12, 0, Math.PI * 2)
      ctx.fill()
    } else if (attFrame === 1 || attFrame === 2) {
      // 5-Way Spread Fan of Micro Swarm Rockets
      const angles = [-0.55, -0.28, 0, 0.28, 0.55]
      const dist = attFrame === 1 ? 26 : 48

      angles.forEach((ang) => {
        const rx = coreX - Math.cos(ang) * dist
        const ry = coreY + Math.sin(ang) * dist

        ctx.save()
        ctx.translate(rx, ry)
        ctx.rotate(ang + Math.PI)

        // Trailing purple propulsion streak
        ctx.strokeStyle = 'rgba(168, 85, 247, 0.7)'
        ctx.lineWidth = 3
        ctx.beginPath()
        ctx.moveTo(14, 0)
        ctx.lineTo(-4, 0)
        ctx.stroke()

        // Rocket Body
        ctx.fillStyle = '#8b5cf6'
        roundRect(ctx, -5, -2.5, 10, 5, 2)
        ctx.fill()
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(-2, -1, 3, 2)

        // Exhaust smoke puffs (Frame 2)
        if (attFrame === 2) {
          ctx.fillStyle = 'rgba(148, 163, 184, 0.5)'
          ctx.beginPath()
          ctx.arc(10, 0, 3, 0, Math.PI * 2)
          ctx.arc(16, (Math.random() - 0.5) * 4, 3.5, 0, Math.PI * 2)
          ctx.fill()
        }
        ctx.restore()
      })
    }
  }

  ctx.restore()
}

export function renderDNSSaucer(ctx, boss, customAction = null, customFrame = null) {
  const frame = customFrame !== null ? customFrame : (Date.now() * 0.006)
  const isAttack =
    customAction === 'attack' ||
    boss.actionState === 'attack' ||
    (boss.actionState && boss.actionState.includes('RAIL')) ||
    (boss.actionState && boss.actionState.includes('WARP')) ||
    (boss.actionState && boss.actionState.includes('GRAVITY')) ||
    (boss.actionState && boss.actionState.includes('LASER'))
  const cycleFrame = Math.floor(frame / 6) % 4
  const attFrame = customAction === 'attack' ? cycleFrame : (boss.attackPhase || 0)

  const w = boss.w || 64
  const h = boss.h || 48
  const centerX = w / 2

  // 1. Concentric 3D Levitating Orbital Gyro-Rings
  const isRingsLocked = isAttack && (attFrame === 0 || attFrame === 1 || attFrame === 2)
  const ringTilt1 = isRingsLocked ? 0 : Math.sin(frame * 0.25) * 0.6
  const ringTilt2 = isRingsLocked ? 0 : Math.cos(frame * 0.25) * 0.6

  // Outer Gyro-Ring
  ctx.save()
  ctx.translate(centerX, h / 2)
  ctx.rotate(ringTilt1)
  ctx.strokeStyle = '#06b6d4'
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.ellipse(0, 0, w * 0.52, h * 0.38, 0, 0, Math.PI * 2)
  ctx.stroke()
  ctx.strokeStyle = '#a5f3fc'
  ctx.lineWidth = 1.2
  ctx.beginPath()
  ctx.ellipse(0, 0, w * 0.52, h * 0.38, 0, 0, Math.PI * 2)
  ctx.stroke()
  ctx.restore()

  // Inner Gyro-Ring
  ctx.save()
  ctx.translate(centerX, h / 2)
  ctx.rotate(ringTilt2 + Math.PI * 0.3)
  ctx.strokeStyle = '#0891b2'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.ellipse(0, 0, w * 0.44, h * 0.3, 0, 0, Math.PI * 2)
  ctx.stroke()
  ctx.restore()

  // 2. Ventral Ion Engine Thruster & Warp Flames
  ctx.fillStyle = '#0f172a'
  roundRect(ctx, centerX - 7, h / 2 + 6, 14, 8, 3)
  ctx.fill()
  ctx.strokeStyle = '#06b6d4'
  ctx.lineWidth = 1
  ctx.stroke()

  if (!isAttack) {
    const warpLen = 6 + Math.sin(frame * 0.4) * 3
    ctx.fillStyle = '#00f0ff'
    ctx.beginPath()
    ctx.moveTo(centerX - 5, h / 2 + 14)
    ctx.lineTo(centerX, h / 2 + 14 + warpLen)
    ctx.lineTo(centerX + 5, h / 2 + 14)
    ctx.closePath()
    ctx.fill()
  }

  // 3. Metallic Chrome & Cyan Disc Hull
  const sGrad = ctx.createLinearGradient(centerX, 4, centerX, h)
  sGrad.addColorStop(0, '#67e8f9')
  sGrad.addColorStop(0.3, '#0891b2')
  sGrad.addColorStop(0.7, '#0e7490')
  sGrad.addColorStop(1, '#083344')
  ctx.fillStyle = sGrad
  ctx.beginPath()
  ctx.ellipse(centerX, h / 2, w * 0.42, h * 0.22, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#020617'
  ctx.lineWidth = 1.5
  ctx.stroke()

  // Hull Rim Light Trims
  ctx.strokeStyle = '#a5f3fc'
  ctx.lineWidth = 1.2
  ctx.beginPath()
  ctx.ellipse(centerX, h / 2 + 1, w * 0.36, h * 0.16, 0, 0, Math.PI * 2)
  ctx.stroke()

  // 4. Glowing Aqua Cockpit Dome with Specular Glint
  ctx.fillStyle = '#00f0ff'
  ctx.beginPath()
  ctx.arc(centerX, h / 2 - 3, 11, Math.PI, 0)
  ctx.fill()
  ctx.strokeStyle = '#a5f3fc'
  ctx.lineWidth = 1.2
  ctx.stroke()

  ctx.fillStyle = '#ffffff'
  ctx.fillRect(centerX - 6, h / 2 - 11, 5, 3)

  // 5. ATTACK: Ion Rail Beam & Quantum Coordinate Grid
  if (isAttack) {
    if (attFrame === 0) {
      // Frame 0: Charging Ventral Ion Emitter
      ctx.fillStyle = '#ffffff'
      ctx.beginPath()
      ctx.arc(centerX - 18, h / 2, 5, 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeStyle = '#00f0ff'
      ctx.lineWidth = 2
      ctx.stroke()
    } else if (attFrame === 1 || attFrame === 2) {
      // Frame 1/2: Massive Horizontal Cyan Rail Beam + Dispersion Rings
      ctx.save()
      // Concentric Particle Dispersion Rings
      ctx.strokeStyle = 'rgba(0, 240, 255, 0.7)'
      ctx.lineWidth = 1.6
      ;[centerX - 24, centerX - 34].forEach((rx, idx) => {
        ctx.beginPath()
        ctx.ellipse(rx, h / 2, 5 + idx * 3, 11 + idx * 5, 0, 0, Math.PI * 2)
        ctx.stroke()
      })

      // Quantum Coordinate Targeting Grid (Frame 2)
      if (attFrame === 2) {
        ctx.strokeStyle = 'rgba(6, 182, 212, 0.35)'
        ctx.lineWidth = 0.8
        for (let gx = -10; gx < centerX - 20; gx += 8) {
          ctx.beginPath()
          ctx.moveTo(gx, h / 2 - 18)
          ctx.lineTo(gx, h / 2 + 18)
          ctx.stroke()
        }
        for (let gy = h / 2 - 16; gy <= h / 2 + 16; gy += 8) {
          ctx.beginPath()
          ctx.moveTo(-10, gy)
          ctx.lineTo(centerX - 20, gy)
          ctx.stroke()
        }
      }

      // Main Blinding Rail Beam
      ctx.strokeStyle = 'rgba(0, 240, 255, 0.4)'
      ctx.lineWidth = 14
      ctx.beginPath()
      ctx.moveTo(centerX - 18, h / 2)
      ctx.lineTo(-40, h / 2)
      ctx.stroke()

      ctx.strokeStyle = '#00f0ff'
      ctx.lineWidth = 8
      ctx.beginPath()
      ctx.moveTo(centerX - 18, h / 2)
      ctx.lineTo(-40, h / 2)
      ctx.stroke()

      ctx.strokeStyle = '#ffffff'
      ctx.lineWidth = 3.5
      ctx.beginPath()
      ctx.moveTo(centerX - 18, h / 2)
      ctx.lineTo(-40, h / 2)
      ctx.stroke()
      ctx.restore()
    } else {
      // Frame 3: Steam Vapor Clouds from Ring Exhausts
      ctx.fillStyle = 'rgba(165, 243, 252, 0.65)'
      ctx.beginPath()
      ctx.arc(centerX - 20, h / 2 - 8, 4, 0, Math.PI * 2)
      ctx.arc(centerX + 20, h / 2 - 8, 4, 0, Math.PI * 2)
      ctx.fill()
    }
  }
}

export function renderRansomDreadnought(ctx, boss, customAction = null, customFrame = null) {
  const frame = customFrame !== null ? customFrame : (Date.now() * 0.007)
  const isAttack =
    customAction === 'attack' ||
    boss.actionState === 'attack' ||
    (boss.actionState && boss.actionState.includes('FIREWALL')) ||
    (boss.actionState && boss.actionState.includes('SKULL')) ||
    (boss.actionState && boss.actionState.includes('GRINDER'))
  const cycleFrame = Math.floor(frame / 6) % 4
  const attFrame = customAction === 'attack' ? cycleFrame : (boss.attackPhase || 0)

  const w = boss.w || 68
  const h = boss.h || 58
  const centerX = w / 2

  // 1. Four Smoking Industrial Chimney Smokestacks
  ;[10, 20, w - 24, w - 14].forEach((cx, idx) => {
    ctx.fillStyle = '#1e293b'
    ctx.fillRect(cx, 0, 5, 8)
    ctx.strokeStyle = '#0f172a'
    ctx.lineWidth = 1
    ctx.strokeRect(cx, 0, 5, 8)

    // Dark soot smoke puffs
    const sPhase = (frame * 0.2 + idx * 1.2) % 3
    ctx.fillStyle = 'rgba(51, 65, 85, 0.75)'
    ctx.beginPath()
    ctx.arc(cx + 2 - sPhase * 2, -4 - sPhase * 5, 3 + sPhase * 1.5, 0, Math.PI * 2)
    ctx.fill()
  })

  // 2. Heavy Caterpillar Tank Treads & Rolling Bogie Wheels
  ctx.fillStyle = '#0f172a'
  roundRect(ctx, 2, h - 14, w - 4, 14, 5)
  ctx.fill()
  ctx.strokeStyle = '#334155'
  ctx.lineWidth = 1.4
  ctx.stroke()

  // 5 Bogie Wheels
  const treadOffset = Math.sin(frame * 0.3) * 2
  for (let wheel = 0; wheel < 5; wheel++) {
    const wx = 8 + wheel * 13 + treadOffset
    ctx.fillStyle = '#334155'
    ctx.beginPath()
    ctx.arc(wx, h - 7, 4.5, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#64748b'
    ctx.fillRect(wx - 1, h - 8, 2, 2)
  }

  // 3. Black Iron Gothic Castle Fortress with Battlements & Stone Turrets
  ctx.fillStyle = '#1e293b'
  roundRect(ctx, 4, 8, w - 8, h - 22, 4)
  ctx.fill()
  ctx.strokeStyle = '#020617'
  ctx.lineWidth = 1.6
  ctx.stroke()

  // Castle Crenellations (Top Battlements)
  ctx.fillStyle = '#0f172a'
  for (let bx = 6; bx < w - 8; bx += 8) {
    ctx.fillRect(bx, 5, 5, 4)
  }

  // Stone Brick Texture
  ctx.fillStyle = '#78350f'
  ctx.fillRect(6, 18, 12, 14)
  ctx.fillRect(w - 18, 18, 12, 14)

  // 4. Heavy Forward Dual Artillery Cannons
  let cannonAngle = isAttack ? -Math.PI * 0.25 : -Math.PI * 0.15
  ctx.save()
  ctx.translate(14, 26)
  ctx.rotate(cannonAngle)
  ctx.fillStyle = '#334155'
  roundRect(ctx, -14, -4, 18, 8, 2)
  ctx.fill()
  ctx.strokeStyle = '#0f172a'
  ctx.lineWidth = 1
  ctx.stroke()
  ctx.restore()

  ctx.save()
  ctx.translate(w - 14, 26)
  ctx.rotate(-Math.PI + cannonAngle)
  ctx.fillStyle = '#334155'
  roundRect(ctx, -14, -4, 18, 8, 2)
  ctx.fill()
  ctx.strokeStyle = '#0f172a'
  ctx.lineWidth = 1
  ctx.stroke()
  ctx.restore()

  // 5. Central Fortified Gate & Glowing Golden Padlock Core
  const lockGateX = centerX - 8
  const lockGateY = 16
  const isGateGlowing = isAttack && (attFrame === 0 || attFrame === 1)

  ctx.fillStyle = isGateGlowing ? '#78350f' : '#020617'
  roundRect(ctx, lockGateX, lockGateY, 16, 18, 4)
  ctx.fill()
  ctx.strokeStyle = isGateGlowing ? '#f59e0b' : '#334155'
  ctx.lineWidth = 1.4
  ctx.stroke()

  // Padlock Emblem
  ctx.fillStyle = isGateGlowing ? '#fde047' : '#f59e0b'
  roundRect(ctx, lockGateX + 3, lockGateY + 5, 10, 9, 2)
  ctx.fill()
  ctx.strokeStyle = '#78350f'
  ctx.lineWidth = 1
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(centerX, lockGateY + 5, 3.5, Math.PI, 0)
  ctx.stroke()
  ctx.fillStyle = '#020617'
  ctx.fillRect(centerX - 1, lockGateY + 8, 2, 3)

  // 6. ATTACK: Incendiary Firewall Spikes & Pixel Skull Mines
  if (isAttack) {
    if (attFrame === 1 || attFrame === 2) {
      // Massive Incendiary Firewall Spikes from Cannons
      ;[14, w - 14].forEach((cx, idx) => {
        ctx.save()
        ctx.translate(cx, 26)
        ctx.rotate(idx === 0 ? -Math.PI * 0.25 : -Math.PI * 0.75)

        // Blazing Muzzle Flash
        ctx.fillStyle = '#ffffff'
        ctx.beginPath()
        ctx.arc(-18, 0, 5, 0, Math.PI * 2)
        ctx.fill()

        ctx.fillStyle = '#fbbf24'
        ctx.beginPath()
        ctx.moveTo(-16, -6)
        ctx.lineTo(-32, 0)
        ctx.lineTo(-16, 6)
        ctx.closePath()
        ctx.fill()

        ctx.fillStyle = '#ea580c'
        ctx.beginPath()
        ctx.moveTo(-18, -4)
        ctx.lineTo(-40, 0)
        ctx.lineTo(-18, 4)
        ctx.closePath()
        ctx.fill()
        ctx.restore()
      })

      // Frame 2: Floating Pixel Proximity Skull Mines
      if (attFrame === 2) {
        ;[-18, 0, 18].forEach((sx, sIdx) => {
          const skX = centerX + sx
          const skY = -12 - (sIdx % 2) * 8

          ctx.fillStyle = '#e2e8f0'
          roundRect(ctx, skX - 4, skY - 4, 8, 7, 2)
          ctx.fill()
          ctx.fillStyle = '#ef4444'
          ctx.fillRect(skX - 2.5, skY - 2, 1.5, 1.5)
          ctx.fillRect(skX + 1, skY - 2, 1.5, 1.5)
        })
      }
    } else if (attFrame === 3) {
      // Cooldown Barrel Red Heat Glow & Smoke
      ctx.fillStyle = 'rgba(239, 68, 68, 0.75)'
      ctx.fillRect(4, 20, 4, 4)
      ctx.fillRect(w - 8, 20, 4, 4)
    }
  }
}

export function renderZeroDayOverlord(ctx, boss, customAction = null, customFrame = null) {
  const frame = customFrame !== null ? customFrame : (Date.now() * 0.006)
  const isAttack =
    customAction === 'attack' ||
    boss.actionState === 'attack' ||
    (boss.actionState && boss.actionState.includes('STARBURST')) ||
    (boss.actionState && boss.actionState.includes('SMITE')) ||
    (boss.actionState && boss.actionState.includes('VOID'))
  const cycleFrame = Math.floor(frame / 6) % 4
  const attFrame = customAction === 'attack' ? cycleFrame : (boss.attackPhase || 0)

  const w = boss.w || 74
  const h = boss.h || 64
  const centerX = w / 2

  // Wing Span Sweep Motion across 4 frames
  let wingSpan = 0
  if (!isAttack) {
    // IDLE: 0 (Neutral), 1 (Wide Fan), 2 (High Divine Arc), 3 (Downward Protective Guard)
    wingSpan = cycleFrame === 0 ? 0 : cycleFrame === 1 ? 8 : cycleFrame === 2 ? 14 : -12
  } else {
    wingSpan = attFrame === 0 ? 6 : attFrame === 1 ? 16 : attFrame === 2 ? 20 : -14
  }

  // 1. Six Prismatic Crystal Wings with Chromatic Rainbow Gradients
  ;[-1, 1].forEach((dir) => {
    // Upper Pair (Prismatic Magenta / Cyan Gradient)
    const uGrad = ctx.createLinearGradient(centerX, h / 2, centerX + dir * 38, h / 2 - 24 - wingSpan)
    uGrad.addColorStop(0, '#ec4899')
    uGrad.addColorStop(0.5, '#06b6d4')
    uGrad.addColorStop(1, '#fde047')
    ctx.fillStyle = uGrad
    ctx.beginPath()
    ctx.moveTo(centerX + dir * 6, h / 2 - 4)
    ctx.lineTo(centerX + dir * (34 + wingSpan * 0.6), h / 2 - 24 - wingSpan)
    ctx.lineTo(centerX + dir * 18, h / 2 + 2)
    ctx.closePath()
    ctx.fill()
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 1.2
    ctx.stroke()

    // Middle Pair (Cosmic Purple / Electric Cyan)
    const mGrad = ctx.createLinearGradient(centerX, h / 2, centerX + dir * 42, h / 2)
    mGrad.addColorStop(0, '#8b5cf6')
    mGrad.addColorStop(0.6, '#38bdf8')
    mGrad.addColorStop(1, '#ffffff')
    ctx.fillStyle = mGrad
    ctx.beginPath()
    ctx.moveTo(centerX + dir * 6, h / 2)
    ctx.lineTo(centerX + dir * (38 + wingSpan * 0.4), h / 2 + 2 + wingSpan * 0.3)
    ctx.lineTo(centerX + dir * 16, h / 2 + 16)
    ctx.closePath()
    ctx.fill()
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 1
    ctx.stroke()

    // Lower Pair (Prismatic Gold / Magenta)
    const lGrad = ctx.createLinearGradient(centerX, h / 2, centerX + dir * 28, h / 2 + 28)
    lGrad.addColorStop(0, '#facc15')
    lGrad.addColorStop(0.7, '#ec4899')
    lGrad.addColorStop(1, '#3b0764')
    ctx.fillStyle = lGrad
    ctx.beginPath()
    ctx.moveTo(centerX + dir * 4, h / 2 + 6)
    ctx.lineTo(centerX + dir * (26 - wingSpan * 0.4), h / 2 + 26 + wingSpan * 0.5)
    ctx.lineTo(centerX + dir * 10, h / 2 + 18)
    ctx.closePath()
    ctx.fill()
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 1
    ctx.stroke()
  })

  // 2. Levitating Golden Corona Halo Ring with Crown Spikes
  const isCoronaOvercharged = isAttack && (attFrame === 0 || attFrame === 1)
  const haloR = isCoronaOvercharged ? 14 : 10

  ctx.strokeStyle = isCoronaOvercharged ? '#ffffff' : '#fbbf24'
  ctx.lineWidth = isCoronaOvercharged ? 3.5 : 2.2
  ctx.beginPath()
  ctx.ellipse(centerX, 4, haloR, 4, 0, 0, Math.PI * 2)
  ctx.stroke()

  // Crown Spikes
  ctx.fillStyle = '#fde047'
  ;[-6, 0, 6].forEach((sx) => {
    ctx.beginPath()
    ctx.moveTo(centerX + sx - 2, 4)
    ctx.lineTo(centerX + sx, isCoronaOvercharged ? -6 : -2)
    ctx.lineTo(centerX + sx + 2, 4)
    ctx.closePath()
    ctx.fill()
  })

  // 3. Central Obsidian Singularity Core
  ctx.fillStyle = '#020617'
  ctx.beginPath()
  ctx.arc(centerX, h / 2, 8.5, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#ffffff'
  ctx.lineWidth = 1.4
  ctx.stroke()

  // Inner Swirling Black Hole Core Eye
  const cGrad = ctx.createRadialGradient(centerX, h / 2, 1, centerX, h / 2, 7.5)
  cGrad.addColorStop(0, '#ffffff')
  cGrad.addColorStop(0.3, '#38bdf8')
  cGrad.addColorStop(0.7, '#ec4899')
  cGrad.addColorStop(1, '#020617')
  ctx.fillStyle = cGrad
  ctx.beginPath()
  ctx.arc(centerX, h / 2, 6.5, 0, Math.PI * 2)
  ctx.fill()

  // 4. ATTACK: 6-Way Prismatic Starburst, Golden Lightning & Dual Void Vortexes
  if (isAttack) {
    if (attFrame === 1) {
      // Vertical Golden Lightning Smite Pillars
      ctx.save()
      ctx.strokeStyle = '#fde047'
      ctx.lineWidth = 2.5
      ;[-16, 16].forEach((lx) => {
        ctx.beginPath()
        ctx.moveTo(centerX + lx, -20)
        ctx.lineTo(centerX + lx + 3, h / 2 - 10)
        ctx.lineTo(centerX + lx - 2, h / 2 + 10)
        ctx.lineTo(centerX + lx + 4, h + 20)
        ctx.stroke()
      })
      ctx.restore()
    } else if (attFrame === 2) {
      // Full Cosmic Explosion: 6-Way Prismatic Starburst + Dual Swirling Black Holes
      ctx.save()
      const starColors = ['#fde047', '#00f0ff', '#ec4899', '#ffffff', '#a855f7', '#22c55e']

      // 6-Way Starburst Rays
      for (let r = 0; r < 6; r++) {
        const sAng = (r * Math.PI) / 3
        ctx.strokeStyle = starColors[r % starColors.length]
        ctx.lineWidth = 4
        ctx.beginPath()
        ctx.moveTo(centerX, h / 2)
        ctx.lineTo(centerX + Math.cos(sAng) * 65, h / 2 + Math.sin(sAng) * 65)
        ctx.stroke()
      }

      // Dual Swirling Void Vortexes
      ;[-22, 22].forEach((vx) => {
        ctx.fillStyle = '#020617'
        ctx.beginPath()
        ctx.arc(centerX + vx, h / 2, 9, 0, Math.PI * 2)
        ctx.fill()
        ctx.strokeStyle = '#ec4899'
        ctx.lineWidth = 1.8
        ctx.beginPath()
        ctx.arc(centerX + vx, h / 2, 11, 0, Math.PI * 2)
        ctx.stroke()
      })
      ctx.restore()
    } else if (attFrame === 3) {
      // Falling Residual Rainbow Pixel Sparks
      const sparkColors = ['#fde047', '#00f0ff', '#ec4899', '#ffffff']
      ;[-18, -8, 0, 8, 18].forEach((sx, idx) => {
        ctx.fillStyle = sparkColors[idx % sparkColors.length]
        ctx.fillRect(centerX + sx, h / 2 + 22 + (idx % 3) * 6, 2, 3)
      })
    }
  }
}

