/**
 * Generates an official printable/downloadable SVG completion certificate for elementary learners.
 */
export function buildCertificateSVG(params: {
  studentName: string;
  lessonTitle: string;
  moduleName: string;
  scorePct: number;
  depedCode: string;
  dateLabel: string;
}): string {
  const esc = (s: string) =>
    s
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1120 790" width="1120" height="790">
  <defs>
    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FFFDF7"/>
      <stop offset="100%" stop-color="#FEF3C7"/>
    </linearGradient>
    <linearGradient id="ribbon" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#2563EB"/>
      <stop offset="50%" stop-color="#059669"/>
      <stop offset="100%" stop-color="#F59E0B"/>
    </linearGradient>
  </defs>
  <rect width="1120" height="790" rx="28" fill="url(#bgGrad)"/>
  <rect x="28" y="28" width="1064" height="734" rx="22" fill="none" stroke="#F59E0B" stroke-width="6"/>
  <rect x="44" y="44" width="1032" height="702" rx="16" fill="none" stroke="#2563EB" stroke-width="2" stroke-dasharray="10 6"/>
  <rect x="210" y="76" width="700" height="10" rx="5" fill="url(#ribbon)"/>
  <text x="560" y="138" text-anchor="middle" font-family="Trebuchet MS, Segoe UI, sans-serif" font-size="24" font-weight="700" fill="#2563EB" letter-spacing="4">LIKHALAB INTERACTIVE CLASSROOM</text>
  <text x="560" y="205" text-anchor="middle" font-family="Georgia, serif" font-size="54" font-weight="700" fill="#1E293B">Certificate of Achievement</text>
  <text x="560" y="265" text-anchor="middle" font-family="Trebuchet MS, sans-serif" font-size="22" fill="#475569">This proudly certifies that</text>
  <text x="560" y="345" text-anchor="middle" font-family="Georgia, serif" font-size="52" font-weight="700" fill="#059669">${esc(params.studentName)}</text>
  <line x1="250" y1="368" x2="870" y2="368" stroke="#CBD5E1" stroke-width="3"/>
  <text x="560" y="425" text-anchor="middle" font-family="Trebuchet MS, sans-serif" font-size="22" fill="#475569">has actively explored and completed the interactive module</text>
  <text x="560" y="482" text-anchor="middle" font-family="Trebuchet MS, sans-serif" font-size="34" font-weight="700" fill="#1E293B">${esc(params.lessonTitle)}</text>
  <text x="560" y="528" text-anchor="middle" font-family="Trebuchet MS, sans-serif" font-size="20" fill="#64748B">Subject: ${esc(params.moduleName)}  •  Competency: ${esc(params.depedCode)}  •  Score: ${params.scorePct}%</text>
  <circle cx="560" cy="618" r="46" fill="#F59E0B" stroke="#B45309" stroke-width="4"/>
  <text x="560" y="628" text-anchor="middle" font-family="Trebuchet MS, sans-serif" font-size="36" fill="#FFFFFF">★</text>
  <text x="240" y="650" text-anchor="middle" font-family="Trebuchet MS, sans-serif" font-size="18" font-weight="700" fill="#1E293B">${esc(params.dateLabel)}</text>
  <line x1="130" y1="665" x2="350" y2="665" stroke="#94A3B8" stroke-width="2"/>
  <text x="240" y="692" text-anchor="middle" font-family="Trebuchet MS, sans-serif" font-size="16" fill="#64748B">Date Earned</text>
  <text x="880" y="650" text-anchor="middle" font-family="Trebuchet MS, sans-serif" font-size="18" font-weight="700" fill="#1E293B">Tala &amp; LikhaLab Educator</text>
  <line x1="750" y1="665" x2="1010" y2="665" stroke="#94A3B8" stroke-width="2"/>
  <text x="880" y="692" text-anchor="middle" font-family="Trebuchet MS, sans-serif" font-size="16" fill="#64748B">Classroom Verification</text>
</svg>`;
}
