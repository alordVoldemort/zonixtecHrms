import { useState, useEffect } from 'react';
import { Card, Button, Badge, Select, EmptyState } from '../../../components/ui';
import { 
  Users,
  Mail,
  Phone,
  Briefcase,
  Building,
  Search
} from 'lucide-react';

interface Employee {
  id: number;
  employee_id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  designation: string;
  team: string;
  team_lead: string;
  joined_date: string;
  status: 'active' | 'on_leave' | 'inactive';
  role: string;
}

interface Team {
  id: number;
  name: string;
  lead: string;
  members_count: number;
}

export const DepartmentTeams: React.FC = () => {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTeam, setSelectedTeam] = useState('all');
  const [viewMode, setViewMode] = useState<'teams' | 'employees'>('teams');

  useEffect(() => {
    const mockTeams: Team[] = [
      { id: 1, name: 'Frontend Team', lead: 'Arun Mehta', members_count: 12 },
      { id: 2, name: 'Backend Team', lead: 'Vikram Singh', members_count: 10 },
      { id: 3, name: 'QA Team', lead: 'Sneha Reddy', members_count: 8 },
      { id: 4, name: 'DevOps Team', lead: 'Neha Gupta', members_count: 5 },
    ];

    const mockEmployees: Employee[] = [
      {
        id: 1,
        employee_id: 'EMP001',
        first_name: 'Arun',
        last_name: 'Mehta',
        email: 'arun.mehta@company.com',
        phone: '+91 98765 43200',
        designation: 'Team Lead',
        team: 'Frontend Team',
        team_lead: '-',
        joined_date: '2022-01-15',
        status: 'active',
        role: 'team_lead'
      },
      {
        id: 2,
        employee_id: 'EMP002',
        first_name: 'Rahul',
        last_name: 'Kumar',
        email: 'rahul.kumar@company.com',
        phone: '+91 98765 43210',
        designation: 'Senior Developer',
        team: 'Frontend Team',
        team_lead: 'Arun Mehta',
        joined_date: '2023-03-15',
        status: 'active',
        role: 'employee'
      },
      {
        id: 3,
        employee_id: 'EMP003',
        first_name: 'Priya',
        last_name: 'Sharma',
        email: 'priya.sharma@company.com',
        phone: '+91 98765 43211',
        designation: 'Senior Developer',
        team: 'Backend Team',
        team_lead: 'Vikram Singh',
        joined_date: '2023-06-01',
        status: 'active',
        role: 'employee'
      },
      {
        id: 4,
        employee_id: 'EMP004',
        first_name: 'Amit',
        last_name: 'Patel',
        email: 'amit.patel@company.com',
        phone: '+91 98765 43212',
        designation: 'QA Engineer',
        team: 'QA Team',
        team_lead: 'Sneha Reddy',
        joined_date: '2024-01-10',
        status: 'on_leave',
        role: 'employee'
      },
      {
        id: 5,
        employee_id: 'EMP005',
        first_name: 'Sneha',
        last_name: 'Reddy',
        email: 'sneha.reddy@company.com',
        phone: '+91 98765 43213',
        designation: 'Team Lead',
        team: 'QA Team',
        team_lead: '-',
        joined_date: '2022-09-20',
        status: 'active',
        role: 'team_lead'
      },
    ];

    setTeams(mockTeams);
    setEmployees(mockEmployees);
    setIsLoading(false);
  }, []);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-500';
      case 'on_leave': return 'bg-yellow-500';
      case 'inactive': return 'bg-gray-500';
      default: return 'bg-gray-500';
    }
  };

  const getRoleBadge = (role: string) => {
    switch (role) {
      case 'team_lead': return <Badge variant="info">Team Lead</Badge>;
      case 'manager': return <Badge variant="success">Manager</Badge>;
      default: return <Badge variant="warning">Employee</Badge>;
    }
  };

  const filteredEmployees = employees.filter(employee => {
    const matchesSearch = 
      `${employee.first_name} ${employee.last_name}`.toLowerCase().includes(searchQuery.toLowerCase()) ||
      employee.employee_id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      employee.designation.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesTeam = selectedTeam === 'all' || employee.team === selectedTeam;
    
    return matchesSearch && matchesTeam;
  });

  if (isLoading) {
    return <div className="flex items-center justify-center h-64">Loading...</div>;
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Department Teams</h1>
          <p className="text-gray-500 mt-1">Manage teams and employees in your department</p>
        </div>
        <div className="flex items-center space-x-2">
          <Button 
            variant={viewMode === 'teams' ? 'primary' : 'outline'}
            onClick={() => setViewMode('teams')}
          >
            <Building className="w-4 h-4 mr-2" />
            Teams
          </Button>
          <Button 
            variant={viewMode === 'employees' ? 'primary' : 'outline'}
            onClick={() => setViewMode('employees')}
          >
            <Users className="w-4 h-4 mr-2" />
            Employees
          </Button>
        </div>
      </div>

      {viewMode === 'teams' ? (
        /* Teams View */
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {teams.map((team) => (
            <Card key={team.id} className="hover:shadow-lg transition-shadow">
              <div className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">{team.name}</h3>
                    <p className="text-sm text-gray-500">Led by {team.lead}</p>
                  </div>
                  <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                    <Users className="w-6 h-6 text-blue-600" />
                  </div>
                </div>

                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div className="text-center">
                    <p className="text-2xl font-semibold text-gray-900">{team.members_count}</p>
                    <p className="text-xs text-gray-500">Total Members</p>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-semibold text-green-600">
                      {employees.filter(e => e.team === team.name && e.status === 'active').length}
                    </p>
                    <p className="text-xs text-gray-500">Active Today</p>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-semibold text-yellow-600">
                      {employees.filter(e => e.team === team.name && e.status === 'on_leave').length}
                    </p>
                    <p className="text-xs text-gray-500">On Leave</p>
                  </div>
                </div>

                <Button 
                  variant="outline" 
                  className="w-full mt-4"
                  onClick={() => {
                    setSelectedTeam(team.name);
                    setViewMode('employees');
                  }}
                >
                  View Team Members
                </Button>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        /* Employees View */
        <>
          {/* Filters */}
          <Card>
            <div className="p-4">
              <div className="flex items-center space-x-4">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search by name, ID, or designation..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
                <Select
                  value={selectedTeam}
                  onChange={(e) => setSelectedTeam(e.target.value)}
                  options={[
                    { value: 'all', label: 'All Teams' },
                    ...teams.map(t => ({ value: t.name, label: t.name }))
                  ]}
                  className="w-48"
                />
              </div>
            </div>
          </Card>

          {/* Employees List */}
          {filteredEmployees.length === 0 ? (
            <EmptyState
              icon={<Users className="w-12 h-12" />}
              title="No Employees Found"
              description="No employees match your search criteria"
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredEmployees.map((employee) => (
                <Card key={employee.id} className="overflow-hidden hover:shadow-lg transition-shadow">
                  <div className="p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center">
                        <div className="relative">
                          <div className="w-14 h-14 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white font-medium text-lg">
                            {employee.first_name[0]}{employee.last_name[0]}
                          </div>
                          <div className={`absolute bottom-0 right-0 w-4 h-4 ${getStatusColor(employee.status)} rounded-full border-2 border-white`} />
                        </div>
                        <div className="ml-4">
                          <h3 className="text-lg font-medium text-gray-900">
                            {employee.first_name} {employee.last_name}
                          </h3>
                          <p className="text-sm text-gray-500">{employee.employee_id}</p>
                        </div>
                      </div>
                      {getRoleBadge(employee.role)}
                    </div>

                    <div className="space-y-3">
                      <div className="flex items-center text-sm text-gray-600">
                        <Briefcase className="w-4 h-4 mr-3 text-gray-400" />
                        {employee.designation}
                      </div>
                      <div className="flex items-center text-sm text-gray-600">
                        <Building className="w-4 h-4 mr-3 text-gray-400" />
                        {employee.team}
                      </div>
                      <div className="flex items-center text-sm text-gray-600">
                        <Mail className="w-4 h-4 mr-3 text-gray-400" />
                        <a href={`mailto:${employee.email}`} className="hover:text-blue-600 truncate">
                          {employee.email}
                        </a>
                      </div>
                      <div className="flex items-center text-sm text-gray-600">
                        <Phone className="w-4 h-4 mr-3 text-gray-400" />
                        <a href={`tel:${employee.phone}`} className="hover:text-blue-600">
                          {employee.phone}
                        </a>
                      </div>
                    </div>

                    <div className="mt-4 pt-4 border-t border-gray-100">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-500">Status</span>
                        <span className={`font-medium capitalize ${
                          employee.status === 'active' ? 'text-green-600' :
                          employee.status === 'on_leave' ? 'text-yellow-600' :
                          'text-gray-600'
                        }`}>
                          {employee.status.replace('_', ' ')}
                        </span>
                      </div>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default DepartmentTeams;
