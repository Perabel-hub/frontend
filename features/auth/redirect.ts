export const defaultDestination = "/perabel/lobby";

// Only known app pages are accepted. Reject external URLs, backslashes and encoded path separators.
export function safeDestination(value: string | null | undefined): string {
  if (!value || value.length > 2048 || /[\\\x00-\x20%?#]/.test(value)) return defaultDestination;
  if (value === "/" || value === "/admin" || /^\/perabel(?:\/(?:lobby|robby))?$/.test(value) ||
      /^\/(?:perabel\/)?rooms\/(?:[1-9]\d{0,18}|[A-Za-z0-9]{6})(?:\/game)?$/.test(value) ||
      /^\/perabel\/(?:[1-9]\d{0,18}|[A-Za-z0-9]{6})$/.test(value)) return value;
  return defaultDestination;
}
