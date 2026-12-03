import type {
  HoleAxis,
  HoleBlockParams,
  InclinedWedgeParams,
  LBracketParams,
  SteppedBlockParams,
  ValidationIssue,
} from '@/core/types';

export const MIN_DIMENSION_MM = 1;
export const MAX_DIMENSION_MM = 2000;
export const MIN_WALL_CLEARANCE_MM = 1;
export const THIN_WALL_WARNING_MM = 3;

function checkNumberBounds(
  issues: ValidationIssue[],
  field: string,
  label: string,
  value: number,
  options: { min?: number; max?: number } = {},
): boolean {
  const min = options.min ?? MIN_DIMENSION_MM;
  const max = options.max ?? MAX_DIMENSION_MM;

  if (typeof value !== 'number' || !Number.isFinite(value)) {
    issues.push({
      field,
      code: 'NOT_FINITE',
      severity: 'error',
      message: `${label} must be a valid finite number.`,
    });
    return false;
  }

  if (value < min) {
    issues.push({
      field,
      code: 'BELOW_MIN',
      severity: 'error',
      message: `${label} must be at least ${min} mm.`,
    });
    return false;
  }

  if (value > max) {
    issues.push({
      field,
      code: 'ABOVE_MAX',
      severity: 'error',
      message: `${label} cannot exceed ${max} mm.`,
    });
    return false;
  }

  return true;
}

export function validateSteppedBlock(params: SteppedBlockParams): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  const okL = checkNumberBounds(issues, 'length', 'Overall Length', params.length, { min: 2 });
  const okH = checkNumberBounds(issues, 'height', 'Overall Height', params.height, { min: 2 });
  checkNumberBounds(issues, 'depth', 'Overall Depth', params.depth, { min: 1 });
  const okSL = checkNumberBounds(issues, 'stepLength', 'Step Length', params.stepLength, {
    min: 1,
  });
  const okSH = checkNumberBounds(issues, 'stepHeight', 'Step Cut Depth', params.stepHeight, {
    min: 1,
  });

  if (okL && okSL && params.stepLength > params.length - MIN_WALL_CLEARANCE_MM) {
    issues.push({
      field: 'stepLength',
      code: 'STEP_EXCEEDS_LENGTH',
      severity: 'error',
      message: `Step Length must leave at least ${MIN_WALL_CLEARANCE_MM} mm of full-height block (must be ≤ ${(params.length - MIN_WALL_CLEARANCE_MM).toFixed(1)} mm).`,
    });
  }

  if (okH && okSH && params.stepHeight > params.height - MIN_WALL_CLEARANCE_MM) {
    issues.push({
      field: 'stepHeight',
      code: 'STEP_EXCEEDS_HEIGHT',
      severity: 'error',
      message: `Step Cut Depth must leave at least ${MIN_WALL_CLEARANCE_MM} mm of base thickness (must be ≤ ${(params.height - MIN_WALL_CLEARANCE_MM).toFixed(1)} mm).`,
    });
  }

  return issues;
}

const VALID_HOLE_AXES: ReadonlySet<HoleAxis> = new Set([
  'front-back',
  'top-bottom',
  'left-right',
]);

export function getHoleFaceDimensions(params: HoleBlockParams): {
  faceWidth: number;
  faceHeight: number;
  throughSpan: number;
} {
  switch (params.holeAxis) {
    case 'front-back':
      return { faceWidth: params.length, faceHeight: params.height, throughSpan: params.depth };
    case 'top-bottom':
      return { faceWidth: params.length, faceHeight: params.depth, throughSpan: params.height };
    case 'left-right':
      return { faceWidth: params.depth, faceHeight: params.height, throughSpan: params.length };
  }
}

export function validateHoleBlock(params: HoleBlockParams): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  const okL = checkNumberBounds(issues, 'length', 'Block Length', params.length, { min: 3 });
  const okH = checkNumberBounds(issues, 'height', 'Block Height', params.height, { min: 3 });
  const okD = checkNumberBounds(issues, 'depth', 'Block Depth', params.depth, { min: 3 });
  const okDia = checkNumberBounds(issues, 'holeDiameter', 'Hole Diameter', params.holeDiameter, {
    min: 1,
  });

  const okOffX = checkNumberBounds(issues, 'holeOffsetX', 'Hole Offset U', params.holeOffsetX, {
    min: -MAX_DIMENSION_MM,
    max: MAX_DIMENSION_MM,
  });
  const okOffY = checkNumberBounds(issues, 'holeOffsetY', 'Hole Offset V', params.holeOffsetY, {
    min: -MAX_DIMENSION_MM,
    max: MAX_DIMENSION_MM,
  });

  if (!VALID_HOLE_AXES.has(params.holeAxis)) {
    issues.push({
      field: 'holeAxis',
      code: 'INVALID_AXIS',
      severity: 'error',
      message: 'Hole Direction must be front-back, top-bottom, or left-right.',
    });
    return issues;
  }

  if (okL && okH && okD && okDia && okOffX && okOffY) {
    const { faceWidth, faceHeight } = getHoleFaceDimensions(params);
    const radius = params.holeDiameter * 0.5;
    const clearanceU = faceWidth * 0.5 - (Math.abs(params.holeOffsetX) + radius);
    const clearanceV = faceHeight * 0.5 - (Math.abs(params.holeOffsetY) + radius);

    if (clearanceU < MIN_WALL_CLEARANCE_MM) {
      issues.push({
        field: 'holeOffsetX',
        code: 'HOLE_BREACHES_WIDTH',
        severity: 'error',
        message: `Hole edge must stay at least ${MIN_WALL_CLEARANCE_MM} mm inside the ${faceWidth} mm face width.`,
      });
    } else if (clearanceU < THIN_WALL_WARNING_MM) {
      issues.push({
        field: 'holeOffsetX',
        code: 'THIN_WALL_U',
        severity: 'warning',
        message: `Wall thickness along U is thin (${clearanceU.toFixed(1)} mm). Consider >= ${THIN_WALL_WARNING_MM} mm.`,
      });
    }

    if (clearanceV < MIN_WALL_CLEARANCE_MM) {
      issues.push({
        field: 'holeOffsetY',
        code: 'HOLE_BREACHES_HEIGHT',
        severity: 'error',
        message: `Hole edge must stay at least ${MIN_WALL_CLEARANCE_MM} mm inside the ${faceHeight} mm face height.`,
      });
    } else if (clearanceV < THIN_WALL_WARNING_MM) {
      issues.push({
        field: 'holeOffsetY',
        code: 'THIN_WALL_V',
        severity: 'warning',
        message: `Wall thickness along V is thin (${clearanceV.toFixed(1)} mm). Consider >= ${THIN_WALL_WARNING_MM} mm.`,
      });
    }
  }

  return issues;
}

export function validateInclinedWedge(params: InclinedWedgeParams): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  const okBase = checkNumberBounds(issues, 'baseLength', 'Base Length', params.baseLength, {
    min: 2,
  });
  checkNumberBounds(issues, 'height', 'Height', params.height, { min: 1 });
  checkNumberBounds(issues, 'depth', 'Depth', params.depth, { min: 1 });
  const okTop = checkNumberBounds(issues, 'topLength', 'Top Flat Length', params.topLength, {
    min: 0,
  });

  if (okBase && okTop && params.topLength > params.baseLength - MIN_WALL_CLEARANCE_MM) {
    issues.push({
      field: 'topLength',
      code: 'TOP_EXCEEDS_BASE',
      severity: 'error',
      message: `Top Flat Length must be smaller than Base Length by at least ${MIN_WALL_CLEARANCE_MM} mm to form an inclined face.`,
    });
  }

  return issues;
}

export function validateLBracket(params: LBracketParams): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  const okBaseL = checkNumberBounds(issues, 'baseLength', 'Base Length', params.baseLength, {
    min: 3,
  });
  const okBaseT = checkNumberBounds(
    issues,
    'baseThickness',
    'Base Thickness',
    params.baseThickness,
    { min: 1 },
  );
  const okUpH = checkNumberBounds(issues, 'uprightHeight', 'Total Height', params.uprightHeight, {
    min: 3,
  });
  const okUpT = checkNumberBounds(
    issues,
    'uprightThickness',
    'Upright Thickness',
    params.uprightThickness,
    { min: 1 },
  );
  checkNumberBounds(issues, 'depth', 'Depth', params.depth, { min: 1 });

  if (okUpH && okBaseT && params.baseThickness > params.uprightHeight - MIN_WALL_CLEARANCE_MM) {
    issues.push({
      field: 'baseThickness',
      code: 'BASE_THICKNESS_TOO_LARGE',
      severity: 'error',
      message: `Base Thickness must leave at least ${MIN_WALL_CLEARANCE_MM} mm of upright leg above the base.`,
    });
  }

  if (okBaseL && okUpT && params.uprightThickness > params.baseLength - MIN_WALL_CLEARANCE_MM) {
    issues.push({
      field: 'uprightThickness',
      code: 'UPRIGHT_THICKNESS_TOO_LARGE',
      severity: 'error',
      message: `Upright Thickness must leave at least ${MIN_WALL_CLEARANCE_MM} mm of projecting base flange.`,
    });
  }

  return issues;
}

export function hasBlockingErrors(issues: readonly ValidationIssue[]): boolean {
  return issues.some((issue) => issue.severity === 'error');
}
