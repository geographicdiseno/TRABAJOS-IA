// Auto-generated exact pixel-locked layer coordinates (v2: dynamic gaze tracking + articulated arms & hands)
export const CAMVER_RIG_LAYOUT = {
  // Escena 3 facial overlays
  MOUTH: { left: 418, top: 894, width: 280, height: 170 },
  BLINK: { left: 326, top: 685, width: 418, height: 180 },
  BROWS: { left: 324, top: 606, width: 422, height: 91 },

  // Escena 1 seguimiento ocular (100% color original de ojos) + cejas tristes + billetera articulada
  S1_EYES_PATCH: { left: 340, top: 650, width: 380, height: 160 },
  S1_EYE_LEFT: { cx: 423, cy: 733, size: 104 },
  S1_EYE_RIGHT: { cx: 644, cy: 730, size: 104 },
  S1_BROWS_SAD: { left: 340, top: 600, width: 380, height: 80 },
  S1_WALLET_ARMS: { left: 160, top: 1170, width: 760, height: 325 },

  // Escena 3 brazos y manos articulados en 2 niveles (hombro -> brazo -> muñeca -> mano)
  S3_ARM_VLEFT: { left: 85, top: 1165, width: 253, height: 337, pivotX: 288, pivotY: 1232 },
  S3_HAND_VLEFT: { left: 72, top: 1135, width: 180, height: 261, pivotX: 156, pivotY: 1365 },
  S3_ARM_VRIGHT: { left: 752, top: 1180, width: 216, height: 368, pivotX: 778, pivotY: 1238 },
  S3_HAND_VRIGHT: { left: 838, top: 1305, width: 160, height: 207, pivotX: 892, pivotY: 1482 },
} as const;
