/** Shared TypeScript types mirroring the Django backend models. */

export type Role = "donor" | "receiver" | "admin";

export interface User {
  id: number;
  email: string;
  full_name: string;
  phone: string;
  role: Role;
  is_staff: boolean;
  is_superuser: boolean;
  is_suspended: boolean;
  date_joined: string;
  last_login?: string;
  access?: string;
  refresh?: string;
}

export interface DonorProfile {
  id: number;
  user: User;
  blood_group: string;
  division: string;
  district: string;
  city: string;
  address: string;
  last_donation_date?: string | null;
  available: boolean;
  consent_contact_sharing: boolean;
  profile_picture?: string | null;
  rating_avg: number;
  rating_count: number;
  days_since_last_donation?: number | null;
  donation_interval_completed?: boolean;
  eligible?: boolean;
  created_at: string;
  updated_at: string;
}

export interface ReceiverProfile {
  id: number;
  user: User;
  address: string;
  created_at: string;
  updated_at: string;
}

export type EmergencyLevel = "normal" | "urgent" | "critical";
export type RequestStatus = "pending" | "fulfilled" | "cancelled";

export interface BloodRequest {
  id: number;
  request_id: string;
  receiver: number;
  receiver_email: string;
  patient_name: string;
  required_blood_group: string;
  hospital_name: string;
  hospital_location: string;
  division: string;
  district: string;
  city: string;
  required_quantity: number;
  emergency_level: EmergencyLevel;
  emergency_label: string;
  additional_instructions: string;
  required_date: string;
  patient_contact_number: string;
  status: RequestStatus;
  is_demo: boolean;
  created_at: string;
  updated_at: string;
}

export interface ScoredDonor {
  donor_id: number;
  name: string;
  blood_group: string;
  division: string;
  district: string;
  city: string;
  location_relation: "same" | "nearby" | "distant";
  available: boolean;
  suitability_score: number;
  score_breakdown: Record<string, number>;
  rating_avg: number;
  rating_count: number;
  consent_contact_sharing: boolean;
  days_since_last_donation?: number | null;
  eligible: boolean;
  contact?: { email: string; phone: string };
}

export interface MatchResult {
  request: {
    request_id: string;
    patient_name: string;
    required_blood_group: string;
    emergency_level: EmergencyLevel;
    hospital_name: string;
    hospital_location: string;
    division: string;
    district: string;
    required_date: string;
    required_quantity: number;
  };
  total_compatible_donors: number;
  eligible_donors_count: number;
  excluded_donors_count: number;
  ranked_donors: ScoredDonor[];
  excluded_donors: { donor_id: number; reason: string }[];
}

export interface DonorMatch {
  match_id: number;
  request_id: string;
  patient_name: string;
  required_blood_group: string;
  hospital_name: string;
  hospital_location: string;
  emergency_level: EmergencyLevel;
  required_date: string;
  suitability_score: number;
  my_response?: {
    id: number;
    status: string;
    responded_at: string;
    note: string;
  } | null;
}

export interface DonorResponse {
  id: number;
  request: number;
  request_id: string;
  donor: number;
  donor_name: string;
  donor_blood_group: string;
  match: number;
  status: "pending" | "accepted" | "rejected" | "completed";
  note: string;
  created_at: string;
  responded_at?: string;
  completed_at?: string;
}

export interface Notification {
  id: number;
  title: string;
  body: string;
  kind: string;
  is_read: boolean;
  related_request?: number;
  created_at: string;
}

export interface Review {
  id: number;
  donor: number;
  donor_name: string;
  request: number;
  request_id: string;
  reviewer: number;
  reviewer_name: string;
  rating: number;
  feedback: string;
  created_at: string;
}

export interface DashboardStats {
  donors_total: number;
  receivers_total: number;
  requests_total: number;
  active_requests: number;
  critical_requests: number;
  fulfilled_requests: number;
  cancelled_requests: number;
  total_donations: number;
  successful_matches: number;
  avg_donor_response_hours: number | null;
  available_donors: number;
  unavailable_donors: number;
  requests_by_blood_group: { required_blood_group: string; count: number }[];
  requests_by_emergency: { emergency_level: string; count: number }[];
  donors_by_blood_group: { blood_group: string; count: number }[];
}

export interface AdminActivityLog {
  id: number;
  actor: string | null;
  action: string;
  detail: string;
  target_user: string | null;
  related_request: string | null;
  created_at: string;
}

export interface DelayedResponse {
  match_id: number;
  request_id: string;
  patient_name: string;
  emergency_level: EmergencyLevel;
  donor_name: string;
  donor_email: string;
  donor_phone: string;
  receiver_email: string;
  receiver_phone: string;
  request_created_at: string;
  match_created_at: string;
}
