import { useState, useEffect } from 'react';
import { Card, EmptyState } from '../../components/ui';
import { 
  Users,
  Mail,
  Phone,
  Briefcase,
  Search
} from 'lucide-react';
import { getProfilePhotoUrl } from '../../services/profileService';

interface TeamMember {
  id: number;
  employee_id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  designation: string;
  profile_photo: string | null;
  joined_date: string;
  status: 'active' | 'on_leave' | 'inactive';
}

export const TeamMembers: React.FC = () => {
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    // Simulated data
    const mockMembers: TeamMember[] = [
      {
        id: 2,
        employee_id: 'EMP002',
        first_name: 'Rahul',
        last_name: 'Kumar',
        email: 'rahul.kumar@company.com',
        phone: '+91 98765 43210',
        designation: 'Senior Developer',
        profile_photo: null,
        joined_date: '2023-03-15',
        status: 'active'
      },
      {
        id: 3,
        employee_id: 'EMP003',
        first_name: 'Priya',
        last_name: 'Sharma',
        email: 'priya.sharma@company.com',
        phone: '+91 98765 43211',
        designation: 'UI/UX Designer',
        profile_photo: null,
        joined_date: '2023-06-01',
        status: 'active'
      },
      {
        id: 4,
        employee_id: 'EMP004',
        first_name: 'Amit',
        last_name: 'Patel',
        email: 'amit.patel@company.com',
        phone: '+91 98765 43212',
        designation: 'Junior Developer',
        profile_photo: null,
        joined_date: '2024-01-10',
        status: 'on_leave'
      },
      {
        id: 5,
        employee_id: 'EMP005',
        first_name: 'Sneha',
        last_name: 'Reddy',
        email: 'sneha.reddy@company.com',
        phone: '+91 98765 43213',
        designation: 'QA Engineer',
        profile_photo: null,
        joined_date: '2023-09-20',
        status: 'active'
      },
      {
        id: 6,
        employee_id: 'EMP006',
        first_name: 'Vikram',
        last_name: 'Singh',
        email: 'vikram.singh@company.com',
        phone: '+91 98765 43214',
        designation: 'DevOps Engineer',
        profile_photo: null,
        joined_date: '2024-02-01',
        status: 'active'
      },
    ];

    setMembers(mockMembers);
    setIsLoading(false);
  }, []);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-500';
      case 'on_leave':
        return 'bg-yellow-500';
      case 'inactive':
        return 'bg-gray-500';
      default:
        return 'bg-gray-500';
    }
  };

  const filteredMembers = members.filter(member => {
    const fullName = `${member.first_name} ${member.last_name}`.toLowerCase();
    return fullName.includes(searchQuery.toLowerCase()) ||
           member.employee_id.toLowerCase().includes(searchQuery.toLowerCase()) ||
           member.designation.toLowerCase().includes(searchQuery.toLowerCase());
  });

  if (isLoading) {
    return <div className="flex items-center justify-center h-64">Loading...</div>;
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Team Members</h1>
          <p className="text-gray-500 mt-1">View and manage your team directory</p>
        </div>
        <div className="flex items-center space-x-2 bg-blue-50 px-4 py-2 rounded-lg">
          <Users className="w-5 h-5 text-blue-600" />
          <span className="text-blue-600 font-medium">{members.length} Members</span>
        </div>
      </div>

      {/* Search */}
      <Card>
        <div className="p-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search by name, ID, or designation..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
        </div>
      </Card>

      {/* Team Members Grid */}
      {filteredMembers.length === 0 ? (
        <EmptyState
          icon={<Users className="w-12 h-12" />}
          title="No Team Members Found"
          description="No team members match your search criteria"
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredMembers.map((member) => (
            <Card key={member.id} className="overflow-hidden hover:shadow-lg transition-shadow">
              <div className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center">
                    <div className="relative">
                      {member.profile_photo ? (
                        <img 
                          src={getProfilePhotoUrl(member.profile_photo)!} 
                          alt={`${member.first_name} ${member.last_name}`}
                          className="w-14 h-14 rounded-full object-cover"
                        />
                      ) : (
                        <div className="w-14 h-14 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white font-medium text-lg">
                          {member.first_name[0]}{member.last_name[0]}
                        </div>
                      )}
                      <div className={`absolute bottom-0 right-0 w-4 h-4 ${getStatusColor(member.status)} rounded-full border-2 border-white`} />
                    </div>
                    <div className="ml-4">
                      <h3 className="text-lg font-medium text-gray-900">
                        {member.first_name} {member.last_name}
                      </h3>
                      <p className="text-sm text-gray-500">{member.employee_id}</p>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center text-sm text-gray-600">
                    <Briefcase className="w-4 h-4 mr-3 text-gray-400" />
                    {member.designation}
                  </div>
                  <div className="flex items-center text-sm text-gray-600">
                    <Mail className="w-4 h-4 mr-3 text-gray-400" />
                    <a href={`mailto:${member.email}`} className="hover:text-blue-600 truncate">
                      {member.email}
                    </a>
                  </div>
                  <div className="flex items-center text-sm text-gray-600">
                    <Phone className="w-4 h-4 mr-3 text-gray-400" />
                    <a href={`tel:${member.phone}`} className="hover:text-blue-600">
                      {member.phone}
                    </a>
                  </div>
                </div>

                <div className="mt-4 pt-4 border-t border-gray-100">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-500">Status</span>
                    <span className={`font-medium capitalize ${
                      member.status === 'active' ? 'text-green-600' :
                      member.status === 'on_leave' ? 'text-yellow-600' :
                      'text-gray-600'
                    }`}>
                      {member.status.replace('_', ' ')}
                    </span>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default TeamMembers;
