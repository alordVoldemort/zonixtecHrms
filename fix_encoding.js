const fs = require('fs');
const path = 'd:/Final Project/Final/Zonixtec/Zonixtec_HRMS/frontend/src/modules/hr-admin/pages/InternPayslip.tsx';
let c = fs.readFileSync(path, 'utf8');

// Corrupted rupee sign: bytes E2 82 B9 (UTF-8 for ₹) read as Windows-1252
// Results in chars: U+00E2 (â) + U+201A (‚) + U+00B9 (¹)
const badRupee = '\u00e2\u201a\u00b9';
const badDash3 = '\u00e2\u20ac\u201d';   // corrupted em-dash (—)
const badEllipsis = '\u00e2\u20ac\u00a6'; // corrupted ellipsis (…)

console.log('badRupee found:', c.includes(badRupee));
console.log('badDash3 found:', c.includes(badDash3));
console.log('badEllipsis found:', c.includes(badEllipsis))

// Find the actual dash character
const dashIdx = c.indexOf('\u00e2\u20ac');
if (dashIdx !== -1) {
  const dashChars = [...c.slice(dashIdx, dashIdx+4)].map(ch => 'U+' + ch.codePointAt(0).toString(16).toUpperCase());
  console.log('dash sequence:', dashChars);
}

c = c.split(badRupee).join('Rs. ');
c = c.split(badDash3).join('-');
c = c.split(badEllipsis).join('...');

fs.writeFileSync(path, c, 'utf8');
console.log('Done!');

// Verify
const after = fs.readFileSync(path, 'utf8');
console.log('Still has bad rupee?', after.includes(badRupee));
console.log('Still has bad dash?', after.includes(badDash3));
console.log('Still has bad ellipsis?', after.includes(badEllipsis));
