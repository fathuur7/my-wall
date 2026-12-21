const NBSP = "\u00A0";

const SAME_YEAR_DATE_FORMAT = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
});

const OTHER_YEAR_DATE_FORMAT = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

const FULL_TIMESTAMP_FORMAT = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

export function formatRelativeTime(
  isoTimestamp: string,
  nowMs?: number
): string {
  const timestampMs = Date.parse(isoTimestamp);
  if (!Number.isFinite(timestampMs)) {
    return "";
  }

  const referenceMs =
    nowMs !== undefined && Number.isFinite(nowMs) ? nowMs : Date.now();
  const diffSeconds = Math.floor((referenceMs - timestampMs) / 1000);

  if (diffSeconds < 45) {
    return "now";
  }

  if (diffSeconds < 3600) {
    const minutes = Math.max(1, Math.floor(diffSeconds / 60));
    return `${minutes}m`;
  }

  if (diffSeconds < 86_400) {
    const hours = Math.floor(diffSeconds / 3600);
    return `${hours}h`;
  }

  if (diffSeconds < 7 * 86_400) {
    const days = Math.floor(diffSeconds / 86_400);
    return `${days}d`;
  }

  const targetDate = new Date(timestampMs);
  const referenceDate = new Date(referenceMs);

  if (targetDate.getFullYear() === referenceDate.getFullYear()) {
    return SAME_YEAR_DATE_FORMAT.format(targetDate);
  }

  return OTHER_YEAR_DATE_FORMAT.format(targetDate);
}

export function formatFullTimestamp(isoTimestamp: string): string {
  const timestampMs = Date.parse(isoTimestamp);
  if (!Number.isFinite(timestampMs)) {
    return "";
  }

  return FULL_TIMESTAMP_FORMAT.format(new Date(timestampMs));
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return `0${NBSP}B`;
  }

  if (bytes < 1024) {
    return `${Math.round(bytes)}${NBSP}B`;
  }

  const megabytes = bytes / (1024 * 1024);
  if (bytes >= 1024 * 1024) {
    return `${megabytes.toFixed(1)}${NBSP}MB`;
  }

  const kilobytes = bytes / 1024;
  if (kilobytes >= 10) {
    return `${Math.round(kilobytes)}${NBSP}KB`;
  }

  return `${kilobytes.toFixed(1)}${NBSP}KB`;
}
