import { DashboardLayout } from '../../components/layout';

const TeamLeadPayslipPage = () => {
  return (
    <DashboardLayout role="team_lead" title="Pay Slip">
      <div className="flex flex-col gap-6">
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-cyan-600 via-cyan-700 to-green-800 p-6 text-white">
          <div className="absolute top-0 right-0 -mt-4 -mr-4 h-24 w-24 rounded-full bg-white/10 blur-2xl"></div>
          <div className="absolute bottom-0 left-0 -mb-4 -ml-4 h-32 w-32 rounded-full bg-white/10 blur-2xl"></div>
          <div className="relative">
            <h1 className="text-2xl font-bold">Pay Slip</h1>
            <p className="mt-1 text-cyan-100">View and download your pay slips</p>
          </div>
        </div>
        
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
          <p className="text-gray-500">Pay slip functionality will be displayed here</p>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default TeamLeadPayslipPage;
