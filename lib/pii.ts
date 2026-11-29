const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
// 10+ digits, optionally with +, spaces, dots, dashes or parentheses between them.
const PHONE = /(?:\+?\d[\s().-]?){9,}\d/g;

export function redactPII(text: string): string {
  return text.replace(EMAIL, "[email redacted]").replace(PHONE, (m) => {
    const digits = m.replace(/\D/g, "");
    // Leave years, ISO dates and long plain numbers that are unlikely to be phones.
    if (digits.length < 10 || digits.length > 15) return m;
    if (/^\d{4}-\d{2}-\d{2}/.test(m.trim())) return m;
    return "[phone redacted]";
  });
}

export function containsPII(text: string): boolean {
  return redactPII(text) !== text;
}
