import api from '../../../services/api';

/* ───────── Types ───────── */
export interface Candidate {
  id: number;
  full_name: string;
  email: string;
  phone: string;
  current_location: string | null;
  position: string;
  department_id: number | null;
  department_name: string | null;
  years_of_experience: number;
  current_ctc: string | null;
  expected_ctc: string | null;
  notice_period: string | null;
  source: string | null;
  resume_path: string | null;

  screening_status: 'pending' | 'screened' | 'rejected';
  screening_date: string | null;
  screening_by: string | null;
  screening_remarks: string | null;
  comments: string | null;

  l1_status: 'pending' | 'selected' | 'rejected' | 'on_hold';
  l1_date: string | null;
  l1_interviewer: string | null;
  l1_remarks: string | null;

  l2_status: 'pending' | 'selected' | 'rejected' | 'on_hold' | 'na';
  l2_date: string | null;
  l2_interviewer: string | null;
  l2_remarks: string | null;

  l3_status: 'pending' | 'selected' | 'rejected' | 'on_hold' | 'na';
  l3_date: string | null;
  l3_interviewer: string | null;
  l3_remarks: string | null;

  overall_status: 'new' | 'in_progress' | 'selected' | 'rejected' | 'offer_sent' | 'joined' | 'withdrawn';
  offered_ctc: string | null;
  joining_date: string | null;
  joined: number;
  added_by: number | null;
  added_by_first: string | null;
  added_by_last: string | null;
  created_at: string;
  updated_at: string | null;

  documents?: CandidateDocument[];
}

export interface CandidateDocument {
  id: number;
  candidate_id: number;
  doc_type: string;
  doc_name: string;
  file_path: string;
  uploaded_by: number | null;
  created_at: string;
}

export interface RecruitmentStats {
  total: number;
  new: number;
  in_progress: number;
  selected: number;
  rejected: number;
  offer_sent: number;
  joined: number;
  withdrawn: number;
  this_month: number;
  upcoming_joinings: number;
  recent: { id: number; full_name: string; position: string; overall_status: string; created_at: string }[];
}

export interface CandidateListResponse {
  candidates: Candidate[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}

/* ───────── API calls ───────── */
export const recruitmentService = {
  getStats: () =>
    api.get<{ data: { stats: RecruitmentStats } }>('/recruitment/stats').then(r => r.data.data.stats),

  getCandidates: (params?: { page?: number; limit?: number; search?: string; status?: string; position?: string }) =>
    api.get<{ data: CandidateListResponse }>('/recruitment/candidates', { params }).then(r => r.data.data),

  getCandidate: (id: number) =>
    api.get<{ data: { candidate: Candidate } }>(`/recruitment/candidates/${id}`).then(r => r.data.data.candidate),

  createCandidate: (data: Partial<Candidate>) =>
    api.post<{ data: { message: string; id: number } }>('/recruitment/candidates', data).then(r => r.data.data),

  updateCandidate: (id: number, data: Partial<Candidate>) =>
    api.put<{ data: { message: string } }>(`/recruitment/candidates/${id}`, data).then(r => r.data.data),

  deleteCandidate: (id: number) =>
    api.delete<{ data: { message: string } }>(`/recruitment/candidates/${id}`).then(r => r.data.data),

  uploadDocument: (candidateId: number, formData: FormData) =>
    api.post(`/recruitment/candidates/${candidateId}/documents`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then(r => r.data.data),

  deleteDocument: (docId: number) =>
    api.delete(`/recruitment/documents/${docId}`).then(r => r.data.data),

  getEmployees: (params?: { search?: string; department_id?: string; status?: string }) =>
    api.get('/recruitment/employees', { params }).then(r => {
      if (r.data?.data?.employees) {
        return r.data.data.employees;
      } else if (r.data?.employees) {
        return r.data.employees;
      } else if (Array.isArray(r.data?.data)) {
        return r.data.data;
      } else if (Array.isArray(r.data)) {
        return r.data;
      }
      return [];
    }),

  getEmployeeDocuments: (userId: number) =>
    api.get(`/recruitment/employees/${userId}/documents`).then(r => {
      if (r.data?.data?.documents) {
        return r.data.data.documents;
      } else if (r.data?.documents) {
        return r.data.documents;
      } else if (Array.isArray(r.data?.data)) {
        return r.data.data;
      } else if (Array.isArray(r.data)) {
        return r.data;
      }
      return [];
    }),
};

export default recruitmentService;
