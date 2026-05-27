const fs = require('fs');
const f = 'd:/Final Project/Final/Zonixtec/Zonixtec_HRMS/frontend/src/modules/hr-admin/pages/PayrollManagement.tsx';
const lines = fs.readFileSync(f, 'utf8').split('\n');
lines.forEach((l,i) => {
  if(l.includes('Page Header') || l.includes('Stats Grid') || l.includes('Payroll Table') || l.includes('View Payslip Modal')) {
    console.log(i+1, JSON.stringify(l.trim()));
  }
});
console.log('Total lines:', lines.length);
