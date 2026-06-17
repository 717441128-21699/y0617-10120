export type UserRole = 'buyer' | 'supplier' | 'judge' | 'admin';
export type UserStatus = 'active' | 'inactive' | 'pending' | 'rejected';
export type ProjectType = 'public' | 'invited' | 'single_source';
export type ProjectStatus = 'draft' | 'published' | 'bidding' | 'closed' | 'evaluating' | 'result' | 'contract' | 'completed';
export type ScoreCategory = 'technical' | 'business' | 'price';
export type ContractStatus = 'pending' | 'signed' | 'executing' | 'completed';
export type MilestoneStatus = 'pending' | 'in_progress' | 'completed' | 'delayed';
export type PaymentStatus = 'pending' | 'paid' | 'overdue' | 'completed';
export type EvaluationMethod = 'comprehensive' | 'lowest_price';
export type BidOpeningMethod = 'public' | 'private';

export interface User {
  id: number;
  username: string;
  email: string;
  phone?: string;
  role: UserRole;
  name: string;
  company?: string;
  status: UserStatus;
  createdAt: string;
}

export type Judge = User;

export interface ScoringCriterion {
  id: string;
  category: ScoreCategory;
  name: string;
  weight: number;
  maxScore: number;
  description: string;
}

export interface Project {
  id: number;
  code?: string;
  title: string;
  description: string;
  requirements: string;
  budget: number;
  type: ProjectType;
  status: ProjectStatus;
  scoringCriteria: ScoringCriterion[];
  bidDeadline: string;
  depositRequirement: number;
  publicStartDate: string;
  publicEndDate?: string;
  resultPublicDate?: string;
  winnerId?: number;
  invitedSuppliers?: number[];
  singleSourceReason?: string;
  judges?: number[];
  createdAt: string;
  createdBy: number;
  createdByName?: string;
}

export interface EncryptedFile {
  id: string;
  name: string;
  originalName: string;
  encryptedPath: string;
  encryptionKey: string;
  size: number;
  uploadedAt: string;
}

export type BidStatus = 'submitted' | 'unlocked' | 'evaluated' | 'awarded' | 'rejected';

export interface Bid {
  id: number;
  code?: string;
  projectId: number;
  projectTitle?: string;
  supplierId: number;
  supplierName: string;
  price: number;
  deliveryTime?: number;
  qualityGuarantee?: string;
  encryptedContent?: string;
  attachments?: Array<{ name: string; size: number }>;
  depositPaid: boolean;
  files: EncryptedFile[];
  status: BidStatus;
  submittedAt: string;
  isUnlocked: boolean;
  unlockedAt?: string;
  totalScore?: number;
  rank?: number;
}

export interface Score {
  id: number;
  bidId: number;
  judgeId: number;
  criterionId: string;
  category?: ScoreCategory;
  score: number;
  comment: string;
  createdAt: string;
}

export interface ScoreSummary {
  bidId: number;
  supplierName: string;
  price: number;
  bidAmount?: number;
  technicalScore: number;
  businessScore: number;
  priceScore: number;
  totalScore: number;
  rank: number;
}

export interface Milestone {
  id: string;
  name: string;
  description: string;
  dueDate: string;
  completedAt?: string;
  status: MilestoneStatus;
}

export interface Payment {
  id: string;
  name: string;
  amount: number;
  dueDate: string;
  paidAt?: string;
  status: PaymentStatus;
}

export interface Contract {
  id: number;
  code?: string;
  projectId: number;
  projectTitle?: string;
  supplierId: number;
  supplierName?: string;
  amount: number;
  signedAt?: string;
  completedAt?: string;
  startDate: string;
  endDate: string;
  milestones: Milestone[];
  payments: Payment[];
  status: ContractStatus;
}

export interface AuditLog {
  id: number;
  userId: number;
  userName: string;
  action: string;
  module: string;
  targetId?: number | string;
  targetType?: string;
  details: string;
  ipAddress: string;
  userAgent: string;
  createdAt: string;
}

export interface Notification {
  id: number;
  userId: number;
  title: string;
  content: string;
  type: 'info' | 'success' | 'warning' | 'error';
  read: boolean;
  createdAt: string;
  relatedId?: number;
  relatedType?: string;
}

export interface ProcessConfigSettings {
  publicPeriod: number;
  evaluationPeriod: number;
  resultPublicityPeriod: number;
  requireDeposit: boolean;
  requireGuarantee: boolean;
  allowBidModification: boolean;
  requireJudgeSignature: boolean;
  evaluationMethod: EvaluationMethod;
  bidOpeningMethod: BidOpeningMethod;
}

export interface ProcessConfig {
  id: string;
  code?: string;
  name: string;
  type: ProjectType;
  description: string;
  enabled: boolean;
  settings: ProcessConfigSettings;
  config: {
    requireApproval: boolean;
    autoUnlock: boolean;
    publicPeriod: number;
    resultPeriod: number;
  };
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: User;
}

export interface RegisterRequest {
  username: string;
  password: string;
  email: string;
  role: UserRole;
  name: string;
  company?: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}
