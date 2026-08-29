export type UserRole = 'CUSTOMER' | 'BUSINESS_OWNER' | 'EMPLOYEE' | 'SUPER_ADMIN';

export interface User {
  id: string;
  name: string;
  phone: string;
  email: string;
  role: UserRole;
  businessId?: string;
  avatar?: string;
  createdAt: string;
}

export interface Service {
  id: string;
  name: string;
  durationMinutes: number;
  price: number;
  description: string;
  category: 'HAIRCUT' | 'BEARD' | 'CARE' | 'COMBO' | 'OTHER';
}

export interface Employee {
  id: string;
  userId?: string;
  name: string;
  title: string;
  phone: string;
  avatar: string;
  servicesOffered: string[];
  workingDays: string[];
}

export interface WorkingDaySchedule {
  dayName: string;
  dayKey: 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday';
  open: string;
  close: string;
  isOpen: boolean;
}

export interface QuickReply {
  id: string;
  triggerQuestion: string;
  answerText: string;
  shortcutKeyword: string;
}

export interface Business {
  id: string;
  ownerId: string;
  name: string;
  category: string;
  description: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  district: string;
  coordinates: {
    lat: number;
    lng: number;
  };
  logo: string;
  coverImage: string;
  gallery: string[];
  services: Service[];
  employees: Employee[];
  workingHours: WorkingDaySchedule[];
  quickReplies: QuickReply[];
  isPublished: boolean;
  isOnboarded: boolean;
  onboardingStep: number;
  rating: number;
  reviewCount: number;
  createdAt: string;
}

export type AppointmentStatus = 'PENDING' | 'CONFIRMED' | 'COMPLETED' | 'CANCELLED';

export interface Appointment {
  id: string;
  businessId: string;
  businessName: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  employeeId: string;
  employeeName: string;
  serviceId: string;
  serviceName: string;
  servicePrice: number;
  serviceDuration: number;
  date: string; // YYYY-MM-DD
  timeSlot: string; // HH:mm
  status: AppointmentStatus;
  notes?: string;
  createdAt: string;
}

export interface Message {
  id: string;
  businessId: string;
  customerId: string;
  customerName: string;
  senderRole: 'CUSTOMER' | 'BUSINESS' | 'SYSTEM';
  senderName: string;
  text: string;
  timestamp: string;
  isQuickReply?: boolean;
}

export interface Review {
  id: string;
  businessId: string;
  businessName: string;
  customerId: string;
  customerName: string;
  customerAvatar?: string;
  appointmentId?: string;
  rating: number; // 1 to 5
  comment: string;
  serviceName?: string;
  createdAt: string;
}

export type AppTheme = 'dark-luxury' | 'light-stone' | 'amber-gold' | 'midnight-blue';

export interface AuthSession {
  token: string;
  user: User;
  business?: Business | null;
  redirectUrl: string;
}

export interface AdminStats {
  totalUsers: number;
  totalBusinesses: number;
  totalAppointments: number;
  totalRevenue: number;
  activeCustomers: number;
  pendingApprovals: number;
}
