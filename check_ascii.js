const fs = require('fs');
const c = fs.readFileSync('frontend/src/modules/hr-admin/pages/InternPayslip.tsx', 'utf8');
const lines = c.split('\n');
let count = 0;
lines.forEach((l, i) => {
  if ([...l].some(ch => ch.codePointAt(0) > 127)) {
    console.log(i+1, JSON.stringify(l.substring(0, 120)));
    count++;
  }
});
console.log(`\nTotal lines with non-ASCII: ${count}`);
