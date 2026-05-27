import { DashboardLayout } from '../../components/layout';

const TeamLeadHelpPage = () => {
  return (
    <DashboardLayout role="team_lead" title="Help & Support">
      <div className="flex flex-col gap-6">
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-red-600 via-red-700 to-pink-800 p-6 text-white">
          <div className="absolute top-0 right-0 -mt-4 -mr-4 h-24 w-24 rounded-full bg-white/10 blur-2xl"></div>
          <div className="absolute bottom-0 left-0 -mb-4 -ml-4 h-32 w-32 rounded-full bg-white/10 blur-2xl"></div>
          <div className="relative">
            <h1 className="text-2xl font-bold">Help & Support</h1>
            <p className="mt-1 text-red-100">Get help with your questions and issues</p>
          </div>
        </div>
        
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
          <p className="text-gray-500">Help & Support functionality will be displayed here</p>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default TeamLeadHelpPage;
