export const INSTALL_TYPES = ['fresh_install', 'reinstall', 'worker_install'] as const;
export type ShipyardInstallType = (typeof INSTALL_TYPES)[number];

export const METRIC_STATUSES = ['started', 'succeeded', 'failed'] as const;
export type ShipyardMetricStatus = (typeof METRIC_STATUSES)[number];

export interface ShipyardMetricInput {
  install_id: string;
  install_type: ShipyardInstallType;
  status: ShipyardMetricStatus;
  version: string | null;
  os_id: string | null;
  os_version: string | null;
  arch: string | null;
  step: string | null;
  exit_code: number | null;
  error_message: string | null;
}

export interface ShipyardMetricRecord extends ShipyardMetricInput {
  id: string;
  created_at: string;
}

const INSTALL_TYPE_SET = new Set<string>(INSTALL_TYPES);
const METRIC_STATUS_SET = new Set<string>(METRIC_STATUSES);

function normalizeNullableString(value: unknown, maxLen: number): string | null {
  if (value === null || value === undefined) return null;
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return trimmed.slice(0, maxLen);
}

function parseExitCode(
  value: unknown
): { ok: true; value: number | null } | { ok: false; error: string } {
  if (value === null || value === undefined) {
    return { ok: true, value: null };
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return { ok: true, value: null };
    if (!/^-?\d+$/.test(trimmed)) {
      return { ok: false, error: 'exit_code must be an integer' };
    }
    const parsed = Number(trimmed);
    if (!Number.isSafeInteger(parsed)) {
      return { ok: false, error: 'exit_code must be a safe integer' };
    }
    return { ok: true, value: parsed };
  }
  if (typeof value === 'number') {
    if (!Number.isInteger(value) || !Number.isSafeInteger(value)) {
      return { ok: false, error: 'exit_code must be an integer' };
    }
    return { ok: true, value };
  }
  return { ok: false, error: 'exit_code must be an integer' };
}

export function parseShipyardMetricPayload(
  raw: unknown
): { ok: true; data: ShipyardMetricInput } | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, error: 'Request body must be a JSON object' };
  }

  const obj = raw as Record<string, unknown>;

  if (typeof obj.install_id !== 'string' || !obj.install_id.trim()) {
    return { ok: false, error: 'install_id is required' };
  }
  const install_id = obj.install_id.trim().slice(0, 64);

  if (typeof obj.install_type !== 'string' || !INSTALL_TYPE_SET.has(obj.install_type)) {
    return {
      ok: false,
      error: `install_type must be one of: ${INSTALL_TYPES.join(', ')}`
    };
  }
  const install_type = obj.install_type as ShipyardInstallType;

  if (typeof obj.status !== 'string' || !METRIC_STATUS_SET.has(obj.status)) {
    return {
      ok: false,
      error: `status must be one of: ${METRIC_STATUSES.join(', ')}`
    };
  }
  const status = obj.status as ShipyardMetricStatus;

  const exitCodeRes = parseExitCode(obj.exit_code);
  if (!exitCodeRes.ok) {
    return exitCodeRes;
  }

  return {
    ok: true,
    data: {
      install_id,
      install_type,
      status,
      version: normalizeNullableString(obj.version, 64),
      os_id: normalizeNullableString(obj.os_id, 64),
      os_version: normalizeNullableString(obj.os_version, 64),
      arch: normalizeNullableString(obj.arch, 64),
      step: normalizeNullableString(obj.step, 128),
      exit_code: exitCodeRes.value,
      error_message: normalizeNullableString(obj.error_message, 512)
    }
  };
}
