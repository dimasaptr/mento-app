const HARI: readonly string[] = [
  'Minggu',
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
];

const HARI_SINGKAT: readonly string[] = [
  'Min',
  'Sen',
  'Sel',
  'Rab',
  'Kam',
  'Jum',
  'Sab',
];

const BULAN: readonly string[] = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

function safeDate(timestamp: number): Date | undefined {
  if (!Number.isFinite(timestamp)) {
    return undefined;
  }
  const date = new Date(timestamp);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

export function formatTanggal(timestamp: number): string {
  const date = safeDate(timestamp);
  if (date === undefined) {
    return '';
  }
  return `${HARI[date.getDay()]}, ${date.getDate()} ${BULAN[date.getMonth()]} ${date.getFullYear()}`;
}

export function formatTanggalSingkat(timestamp: number): string {
  const date = safeDate(timestamp);
  if (date === undefined) {
    return '';
  }
  return `${HARI_SINGKAT[date.getDay()]}, ${date.getDate()} ${BULAN[date.getMonth()]}`;
}

export function formatJam(timestamp: number): string {
  const date = safeDate(timestamp);
  if (date === undefined) {
    return '';
  }
  return `${pad2(date.getHours())}.${pad2(date.getMinutes())}`;
}

export function formatTanggalJam(timestamp: number): string {
  const tanggal = formatTanggalSingkat(timestamp);
  if (tanggal.length === 0) {
    return '';
  }
  return `${tanggal} • ${formatJam(timestamp)}`;
}

export function formatAngka(value: number): string {
  if (!Number.isFinite(value)) {
    return '0';
  }
  const rounded = Math.round(value);
  const sign = rounded < 0 ? '-' : '';
  const digits = Math.abs(rounded).toString();
  let grouped = '';
  for (let index = 0; index < digits.length; index += 1) {
    if (index > 0 && (digits.length - index) % 3 === 0) {
      grouped += '.';
    }
    grouped += digits[index];
  }
  return `${sign}${grouped}`;
}

export function formatMenitDetik(totalSeconds: number): string {
  const safe =
    Number.isFinite(totalSeconds) && totalSeconds > 0
      ? Math.floor(totalSeconds)
      : 0;
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;

  if (hours > 0) {
    return `${hours}:${pad2(minutes)}:${pad2(seconds)}`;
  }
  return `${pad2(minutes)}:${pad2(seconds)}`;
}

export interface TargetProgressSummary {
  completedMinutes: number;
  remainingSeconds: number;
  percent: number;
  reached: boolean;
}

export function calcTargetProgress(
  currentSeconds: number,
  targetSeconds: number,
): TargetProgressSummary {
  const safeCurrent =
    Number.isFinite(currentSeconds) && currentSeconds > 0
      ? Math.floor(currentSeconds)
      : 0;
  const safeTarget =
    Number.isFinite(targetSeconds) && targetSeconds > 0
      ? Math.floor(targetSeconds)
      : 0;
  const completedMinutes = Math.floor(safeCurrent / 60);
  if (safeTarget <= 0) {
    return {
      completedMinutes,
      remainingSeconds: 0,
      percent: 0,
      reached: false,
    };
  }
  const remainingSeconds = Math.max(0, safeTarget - safeCurrent);
  const reached = remainingSeconds === 0;
  const percent = reached
    ? 100
    : Math.min(99, Math.floor((safeCurrent / safeTarget) * 100));
  return {
    completedMinutes,
    remainingSeconds,
    percent,
    reached,
  };
}

export function formatSisaTarget(
  remainingSeconds: number,
  reachedLabel = 'Target tercapai!',
): string {
  const safe =
    Number.isFinite(remainingSeconds) && remainingSeconds > 0
      ? Math.floor(remainingSeconds)
      : 0;
  if (safe === 0) {
    return reachedLabel;
  }
  if (safe < 60) {
    return `Sisa ${formatAngka(safe)} detik`;
  }
  return `Sisa ${formatAngka(Math.ceil(safe / 60))} menit`;
}
