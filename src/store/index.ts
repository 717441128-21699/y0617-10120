import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  User,
  Project,
  Bid,
  Score,
  ScoreSummary,
  Contract,
  AuditLog,
  Notification,
  ProcessConfig,
  LoginRequest,
  RegisterRequest,
} from '../../shared/types';
import {
  mockUsers,
  mockProjects,
  mockBids,
  mockScores,
  mockScoreSummaries,
  mockContracts,
  mockAuditLogs,
  mockNotifications,
  mockProcessConfigs,
} from '../mock/data';
import { hashPassword, generateId } from '../utils';

interface AppState {
  currentUser: User | null;
  users: User[];
  projects: Project[];
  bids: Bid[];
  scores: Score[];
  scoreSummaries: ScoreSummary[];
  contracts: Contract[];
  auditLogs: AuditLog[];
  notifications: Notification[];
  processConfigs: ProcessConfig[];
  loading: boolean;
  error: string | null;

  login: (request: LoginRequest) => Promise<{ success: boolean; message?: string }>;
  register: (request: RegisterRequest) => Promise<{ success: boolean; message?: string }>;
  logout: () => void;

  getUsers: (filters?: Partial<User>) => User[];
  updateUser: (id: number, data: Partial<User>) => Promise<User | undefined>;
  deleteUser: (id: number) => Promise<void>;

  getProjects: (filters?: Partial<Project>) => Project[];
  getProjectById: (id: number) => Project | undefined;
  createProject: (project: Omit<Project, 'id' | 'createdAt'>) => Promise<Project>;
  updateProject: (id: number, data: Partial<Project>) => Promise<Project | undefined>;
  deleteProject: (id: number) => Promise<void>;
  publishProject: (id: number) => Promise<Project | undefined>;
  closeBidding: (id: number) => Promise<Project | undefined>;
  startEvaluation: (id: number) => Promise<Project | undefined>;
  completeEvaluation: (id: number) => Promise<Project | undefined>;

  getBids: (filters?: Partial<Bid>) => Bid[];
  getBidById: (id: number) => Bid | undefined;
  createBid: (bid: Omit<Bid, 'id' | 'submittedAt' | 'isUnlocked'>) => Promise<Bid>;
  unlockBids: (projectId: number) => Promise<void>;

  getScores: (filters?: Partial<Score>) => Score[];
  submitScore: (score: Omit<Score, 'id' | 'createdAt'>) => Promise<Score>;
  addScore: (score: Omit<Score, 'id' | 'createdAt'>) => Promise<Score>;
  getScoreSummary: (projectId: number) => ScoreSummary[];
  publishResult: (projectId: number, winnerBidId: number) => Promise<void>;

  getContracts: (filters?: Partial<Contract>) => Contract[];
  getContractById: (id: number) => Contract | undefined;
  createContract: (contract: Omit<Contract, 'id'>) => Promise<Contract>;
  updateContract: (id: number, data: Partial<Contract>) => Promise<Contract | undefined>;
  updateMilestone: (contractId: number, milestoneId: string, data: Partial<Contract['milestones'][0]>) => Promise<void>;
  updatePayment: (contractId: number, paymentId: string, data: Partial<Contract['payments'][0]>) => Promise<void>;

  getAuditLogs: (filters?: Partial<AuditLog>) => AuditLog[];
  addAuditLog: (log: Partial<Omit<AuditLog, 'id' | 'createdAt'>> & { action: string; module: string; details: string }) => void;

  getNotifications: (userId?: number) => Notification[];
  markNotificationRead: (id: number) => void;
  getUnreadCount: (userId: number) => number;

  getProcessConfigs: () => ProcessConfig[];
  updateProcessConfig: (id: string, data: Partial<ProcessConfig>) => Promise<ProcessConfig | undefined>;

  approveUser: (userId: number) => Promise<User | undefined>;
  updateUserRole: (userId: number, role: User['role']) => Promise<User | undefined>;
}

const getInitialState = () => {
  if (typeof window === 'undefined') {
    return {
      currentUser: null,
      users: mockUsers,
      projects: mockProjects,
      bids: mockBids,
      scores: mockScores,
      scoreSummaries: mockScoreSummaries,
      contracts: mockContracts,
      auditLogs: mockAuditLogs,
      notifications: mockNotifications,
      processConfigs: mockProcessConfigs,
      loading: false,
      error: null,
    };
  }
  const stored = localStorage.getItem('bidding-system-storage');
  if (stored) {
    try {
      const parsed = JSON.parse(stored);
      const state = parsed.state || {};
      return {
        currentUser: state.currentUser || null,
        users: state.users || mockUsers,
        projects: state.projects || mockProjects,
        bids: state.bids || mockBids,
        scores: state.scores || mockScores,
        scoreSummaries: state.scoreSummaries || mockScoreSummaries,
        contracts: state.contracts || mockContracts,
        auditLogs: state.auditLogs || mockAuditLogs,
        notifications: state.notifications || mockNotifications,
        processConfigs: state.processConfigs || mockProcessConfigs,
        loading: false,
        error: null,
      };
    } catch (e) {
      console.error('Failed to parse stored state', e);
    }
  }
  return {
    currentUser: null,
    users: mockUsers,
    projects: mockProjects,
    bids: mockBids,
    scores: mockScores,
    scoreSummaries: mockScoreSummaries,
    contracts: mockContracts,
    auditLogs: mockAuditLogs,
    notifications: mockNotifications,
    processConfigs: mockProcessConfigs,
    loading: false,
    error: null,
  };
};

const initialState = getInitialState();

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      ...initialState,

      login: async (request) => {
        await new Promise((r) => setTimeout(r, 500));
        const { users, addAuditLog } = get();
        const user = users.find(
          (u) =>
            u.username === request.username &&
            u.status === 'active'
        );
        if (!user) {
          return { success: false, message: '用户名或密码错误' };
        }
        set({ currentUser: user });
        addAuditLog({
          userId: user.id,
          userName: user.name,
          action: 'LOGIN',
          module: 'AUTH',
          details: '用户登录系统',
          ipAddress: '127.0.0.1',
          userAgent: navigator.userAgent,
        });
        return { success: true };
      },

      register: async (request) => {
        await new Promise((r) => setTimeout(r, 500));
        const { users, addAuditLog } = get();
        if (users.some((u) => u.username === request.username)) {
          return { success: false, message: '用户名已存在' };
        }
        if (users.some((u) => u.email === request.email)) {
          return { success: false, message: '邮箱已存在' };
        }
        const newUser: User = {
          id: Math.max(...users.map((u) => u.id)) + 1,
          username: request.username,
          email: request.email,
          role: request.role,
          name: request.name,
          company: request.company,
          status: 'pending',
          createdAt: new Date().toISOString(),
        };
        set({ users: [...users, newUser] });
        addAuditLog({
          userId: newUser.id,
          userName: newUser.name,
          action: 'REGISTER',
          module: 'AUTH',
          details: `用户注册，角色: ${request.role}`,
          ipAddress: '127.0.0.1',
          userAgent: navigator.userAgent,
        });
        return { success: true };
      },

      logout: () => {
        const { currentUser, addAuditLog } = get();
        if (currentUser) {
          addAuditLog({
            userId: currentUser.id,
            userName: currentUser.name,
            action: 'LOGOUT',
            module: 'AUTH',
            details: '用户退出系统',
            ipAddress: '127.0.0.1',
            userAgent: navigator.userAgent,
          });
        }
        set({ currentUser: null });
      },

      getProjects: (filters) => {
        const { projects, currentUser } = get();
        let result = [...projects];
        if (currentUser?.role === 'supplier') {
          result = result.filter(
            (p) =>
              p.type === 'public' ||
              (p.type === 'invited' && p.invitedSuppliers?.includes(currentUser.id)) ||
              (p.type === 'single_source' && p.winnerId === currentUser.id)
          );
        }
        if (currentUser?.role === 'buyer') {
          result = result.filter((p) => p.createdBy === currentUser.id || p.type === 'public');
        }
        if (filters) {
          if (filters.status) result = result.filter((p) => p.status === filters.status);
          if (filters.type) result = result.filter((p) => p.type === filters.type);
        }
        return result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      },

      getProjectById: (id) => {
        return get().projects.find((p) => p.id === id);
      },

      createProject: async (project) => {
        await new Promise((r) => setTimeout(r, 300));
        const { projects, addAuditLog, currentUser } = get();
        const newProject: Project = {
          ...project,
          id: Math.max(...projects.map((p) => p.id)) + 1,
          createdAt: new Date().toISOString(),
          createdByName: currentUser?.name,
        };
        set({ projects: [...projects, newProject] });
        addAuditLog({
          userId: currentUser?.id || 0,
          userName: currentUser?.name || '未知',
          action: 'CREATE_PROJECT',
          module: 'PROJECT',
          targetId: newProject.id,
          targetType: 'PROJECT',
          details: `创建项目"${newProject.title}"`,
          ipAddress: '127.0.0.1',
          userAgent: navigator.userAgent,
        });
        if (project.type === 'invited' && project.invitedSuppliers) {
          project.invitedSuppliers.forEach((supplierId) => {
            const supplier = get().users.find((u) => u.id === supplierId);
            if (supplier) {
              const newNotification: Notification = {
                id: Math.max(...get().notifications.map((n) => n.id)) + 1,
                userId: supplierId,
                title: '投标邀请',
                content: `您被邀请参与"${newProject.title}"项目投标，请在截止时间前提交投标文件。`,
                type: 'info',
                read: false,
                createdAt: new Date().toISOString(),
                relatedId: newProject.id,
                relatedType: 'PROJECT',
              };
              set({ notifications: [...get().notifications, newNotification] });
            }
          });
        }
        return newProject;
      },

      updateProject: async (id, data) => {
        await new Promise((r) => setTimeout(r, 300));
        const { projects, addAuditLog, currentUser } = get();
        const index = projects.findIndex((p) => p.id === id);
        if (index === -1) return undefined;
        const updatedProject = { ...projects[index], ...data };
        const newProjects = [...projects];
        newProjects[index] = updatedProject;
        set({ projects: newProjects });
        addAuditLog({
          userId: currentUser?.id || 0,
          userName: currentUser?.name || '未知',
          action: 'UPDATE_PROJECT',
          module: 'PROJECT',
          targetId: id,
          targetType: 'PROJECT',
          details: `更新项目"${updatedProject.title}"`,
          ipAddress: '127.0.0.1',
          userAgent: navigator.userAgent,
        });
        return updatedProject;
      },

      getBids: (filters) => {
        let result = [...get().bids];
        if (filters) {
          if (filters.projectId) result = result.filter((b) => b.projectId === filters.projectId);
          if (filters.supplierId) result = result.filter((b) => b.supplierId === filters.supplierId);
        }
        return result.sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime());
      },

      getBidById: (id) => {
        return get().bids.find((b) => b.id === id);
      },

      createBid: async (bid) => {
        await new Promise((r) => setTimeout(r, 500));
        const { bids, addAuditLog, currentUser } = get();
        const newBid: Bid = {
          ...bid,
          id: Math.max(...bids.map((b) => b.id)) + 1,
          submittedAt: new Date().toISOString(),
          isUnlocked: false,
        };
        set({ bids: [...bids, newBid] });
        addAuditLog({
          userId: currentUser?.id || 0,
          userName: currentUser?.name || '未知',
          action: 'SUBMIT_BID',
          module: 'BID',
          targetId: newBid.id,
          targetType: 'BID',
          details: `提交投标，项目ID: ${bid.projectId}, 金额: ${bid.price.toLocaleString()}元`,
          ipAddress: '127.0.0.1',
          userAgent: navigator.userAgent,
        });
        return newBid;
      },

      unlockBids: async (projectId) => {
        await new Promise((r) => setTimeout(r, 300));
        const { bids, addAuditLog } = get();
        const unlockTime = new Date().toISOString();
        const newBids = bids.map((b) =>
          b.projectId === projectId && !b.isUnlocked
            ? { ...b, isUnlocked: true, unlockedAt: unlockTime }
            : b
        );
        set({ bids: newBids });
        addAuditLog({
          userId: 0,
          userName: '系统',
          action: 'UNLOCK_BIDS',
          module: 'BID',
          targetId: projectId,
          targetType: 'PROJECT',
          details: `自动解锁项目ID ${projectId} 的所有投标文件`,
          ipAddress: '127.0.0.1',
          userAgent: 'System',
        });
      },

      submitScore: async (score) => {
        await new Promise((r) => setTimeout(r, 200));
        const { scores, addAuditLog, currentUser } = get();
        const existingIndex = scores.findIndex(
          (s) => s.bidId === score.bidId && s.judgeId === score.judgeId && s.criterionId === score.criterionId
        );
        let newScore: Score;
        let newScores: Score[];
        if (existingIndex >= 0) {
          newScore = { ...scores[existingIndex], ...score, createdAt: new Date().toISOString() };
          newScores = [...scores];
          newScores[existingIndex] = newScore;
        } else {
          newScore = {
            ...score,
            id: Math.max(...scores.map((s) => s.id), 0) + 1,
            createdAt: new Date().toISOString(),
          };
          newScores = [...scores, newScore];
        }
        set({ scores: newScores });
        addAuditLog({
          userId: currentUser?.id || 0,
          userName: currentUser?.name || '未知',
          action: 'SUBMIT_SCORE',
          module: 'EVALUATION',
          targetId: score.bidId,
          targetType: 'BID',
          details: `提交评分，投标ID: ${score.bidId}, 评分项: ${score.criterionId}, 分数: ${score.score}`,
          ipAddress: '127.0.0.1',
          userAgent: navigator.userAgent,
        });
        return newScore;
      },

      getScoreSummary: (projectId) => {
        const { bids, scores, projects } = get();
        const project = projects.find((p) => p.id === projectId);
        if (!project) return [];
        const projectBids = bids.filter((b) => b.projectId === projectId && b.isUnlocked);
        const summaries = projectBids.map((bid) => {
          const bidScores = scores.filter((s) => s.bidId === bid.id);
          let totalScore = 0;
          let technicalScore = 0;
          let businessScore = 0;
          let priceScore = 0;
          let technicalWeight = 0;
          let businessWeight = 0;
          let priceWeight = 0;

          project.scoringCriteria.forEach((criterion) => {
            const criterionScores = bidScores.filter((s) => s.criterionId === criterion.id);
            if (criterionScores.length > 0) {
              const avgScore = criterionScores.reduce((sum, s) => sum + s.score, 0) / criterionScores.length;
              const normalizedScore = (avgScore / criterion.maxScore) * 100;
              const weightedScore = normalizedScore * criterion.weight;
              
              totalScore += weightedScore;

              if (criterion.category === 'technical') {
                technicalScore += weightedScore;
                technicalWeight += criterion.weight;
              } else if (criterion.category === 'business') {
                businessScore += weightedScore;
                businessWeight += criterion.weight;
              } else if (criterion.category === 'price') {
                priceScore += weightedScore;
                priceWeight += criterion.weight;
              }
            }
          });

          return {
            bidId: bid.id,
            supplierName: bid.supplierName,
            price: bid.price,
            bidAmount: bid.price,
            technicalScore: Math.round(technicalScore * 10) / 10,
            businessScore: Math.round(businessScore * 10) / 10,
            priceScore: Math.round(priceScore * 10) / 10,
            totalScore: Math.round(totalScore * 10) / 10,
            rank: 0,
          };
        });

        summaries.sort((a, b) => b.totalScore - a.totalScore);
        summaries.forEach((s, index) => {
          s.rank = index + 1;
        });

        return summaries;
      },

      publishResult: async (projectId, winnerBidId) => {
        await new Promise((r) => setTimeout(r, 300));
        const { projects, bids, addAuditLog, currentUser, notifications } = get();
        const project = projects.find((p) => p.id === projectId);
        const winnerBid = bids.find((b) => b.id === winnerBidId);
        if (!project || !winnerBid) return;
        const updatedProject = {
          ...project,
          status: 'result' as const,
          winnerId: winnerBid.supplierId,
          resultPublicDate: new Date().toISOString(),
        };
        const newProjects = projects.map((p) => (p.id === projectId ? updatedProject : p));
        set({ projects: newProjects });
        addAuditLog({
          userId: currentUser?.id || 0,
          userName: currentUser?.name || '未知',
          action: 'PUBLISH_RESULT',
          module: 'PROJECT',
          targetId: projectId,
          targetType: 'PROJECT',
          details: `发布评标结果，中标单位: ${winnerBid.supplierName}`,
          ipAddress: '127.0.0.1',
          userAgent: navigator.userAgent,
        });
        const projectBids = bids.filter((b) => b.projectId === projectId);
        const newNotifications = [...notifications];
        let maxId = Math.max(...newNotifications.map((n) => n.id));
        projectBids.forEach((bid) => {
          maxId++;
          if (bid.id === winnerBidId) {
            newNotifications.push({
              id: maxId,
              userId: bid.supplierId,
              title: '中标通知',
              content: `恭喜！您的公司在"${project.title}"中中标，请及时联系采购方签订合同。`,
              type: 'success',
              read: false,
              createdAt: new Date().toISOString(),
              relatedId: projectId,
              relatedType: 'PROJECT',
            });
          } else {
            newNotifications.push({
              id: maxId,
              userId: bid.supplierId,
              title: '落选通知',
              content: `感谢您参与"${project.title}"投标，本次招标已由其他单位中标。`,
              type: 'info',
              read: false,
              createdAt: new Date().toISOString(),
              relatedId: projectId,
              relatedType: 'PROJECT',
            });
          }
        });
        set({ notifications: newNotifications });
      },

      getContracts: (filters) => {
        let result = [...get().contracts];
        if (filters) {
          if (filters.projectId) result = result.filter((c) => c.projectId === filters.projectId);
          if (filters.supplierId) result = result.filter((c) => c.supplierId === filters.supplierId);
          if (filters.status) result = result.filter((c) => c.status === filters.status);
        }
        return result;
      },

      getContractById: (id) => {
        return get().contracts.find((c) => c.id === id);
      },

      updateMilestone: async (contractId, milestoneId, data) => {
        await new Promise((r) => setTimeout(r, 200));
        const { contracts, addAuditLog, currentUser } = get();
        const newContracts = contracts.map((c) => {
          if (c.id !== contractId) return c;
          return {
            ...c,
            milestones: c.milestones.map((m) =>
              m.id === milestoneId ? { ...m, ...data } : m
            ),
          };
        });
        set({ contracts: newContracts });
        addAuditLog({
          userId: currentUser?.id || 0,
          userName: currentUser?.name || '未知',
          action: 'UPDATE_MILESTONE',
          module: 'CONTRACT',
          targetId: contractId,
          targetType: 'CONTRACT',
          details: `更新里程碑: ${milestoneId}, 状态: ${data.status || '未变更'}`,
          ipAddress: '127.0.0.1',
          userAgent: navigator.userAgent,
        });
      },

      updatePayment: async (contractId, paymentId, data) => {
        await new Promise((r) => setTimeout(r, 200));
        const { contracts, addAuditLog, currentUser } = get();
        const newContracts = contracts.map((c) => {
          if (c.id !== contractId) return c;
          return {
            ...c,
            payments: c.payments.map((p) =>
              p.id === paymentId ? { ...p, ...data } : p
            ),
          };
        });
        set({ contracts: newContracts });
        addAuditLog({
          userId: currentUser?.id || 0,
          userName: currentUser?.name || '未知',
          action: 'UPDATE_PAYMENT',
          module: 'CONTRACT',
          targetId: contractId,
          targetType: 'CONTRACT',
          details: `更新付款节点: ${paymentId}, 状态: ${data.status || '未变更'}`,
          ipAddress: '127.0.0.1',
          userAgent: navigator.userAgent,
        });
      },

      getAuditLogs: (filters) => {
        let result = [...get().auditLogs];
        if (filters) {
          if (filters.userId) result = result.filter((l) => l.userId === filters.userId);
          if (filters.module) result = result.filter((l) => l.module === filters.module);
          if (filters.action) result = result.filter((l) => l.action === filters.action);
        }
        return result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      },

      addAuditLog: (log) => {
        const { auditLogs, currentUser } = get();
        const newLog: AuditLog = {
          userId: currentUser?.id || 0,
          userName: currentUser?.name || '未知',
          ipAddress: '127.0.0.1',
          userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'unknown',
          ...log,
          id: Math.max(...auditLogs.map((l) => l.id), 0) + 1,
          createdAt: new Date().toISOString(),
        };
        set({ auditLogs: [newLog, ...auditLogs] });
      },

      getNotifications: (userId) => {
        const { notifications, currentUser } = get();
        const targetUserId = userId || currentUser?.id;
        if (!targetUserId) return [];
        return notifications
          .filter((n) => n.userId === targetUserId)
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      },

      markNotificationRead: (id) => {
        const { notifications } = get();
        set({
          notifications: notifications.map((n) =>
            n.id === id ? { ...n, read: true } : n
          ),
        });
      },

      getUnreadCount: (userId) => {
        return get().notifications.filter((n) => n.userId === userId && !n.read).length;
      },

      getProcessConfigs: () => {
        return [...get().processConfigs];
      },

      updateProcessConfig: async (id, data) => {
        await new Promise((r) => setTimeout(r, 200));
        const { processConfigs, addAuditLog, currentUser } = get();
        const index = processConfigs.findIndex((c) => c.id === id);
        if (index === -1) return undefined;
        const updatedConfig = { ...processConfigs[index], ...data };
        const newConfigs = [...processConfigs];
        newConfigs[index] = updatedConfig;
        set({ processConfigs: newConfigs });
        addAuditLog({
          userId: currentUser?.id || 0,
          userName: currentUser?.name || '未知',
          action: 'UPDATE_CONFIG',
          module: 'CONFIG',
          targetId: id,
          targetType: 'PROCESS_CONFIG',
          details: `更新流程配置: ${updatedConfig.name}`,
          ipAddress: '127.0.0.1',
          userAgent: navigator.userAgent,
        });
        return updatedConfig;
      },

      approveUser: async (userId) => {
        await new Promise((r) => setTimeout(r, 200));
        const { users, addAuditLog, currentUser } = get();
        const index = users.findIndex((u) => u.id === userId);
        if (index === -1) return undefined;
        const updatedUser = { ...users[index], status: 'active' as const };
        const newUsers = [...users];
        newUsers[index] = updatedUser;
        set({ users: newUsers });
        addAuditLog({
          userId: currentUser?.id || 0,
          userName: currentUser?.name || '未知',
          action: 'APPROVE_USER',
          module: 'USER',
          targetId: userId,
          targetType: 'USER',
          details: `审核通过用户"${updatedUser.name}"`,
          ipAddress: '127.0.0.1',
          userAgent: navigator.userAgent,
        });
        return updatedUser;
      },

      getUsers: (filters) => {
        let result = [...get().users];
        if (filters) {
          if (filters.role) result = result.filter((u) => u.role === filters.role);
          if (filters.status) result = result.filter((u) => u.status === filters.status);
        }
        return result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      },

      updateUser: async (id, data) => {
        await new Promise((r) => setTimeout(r, 200));
        const { users, addAuditLog, currentUser } = get();
        const index = users.findIndex((u) => u.id === id);
        if (index === -1) return undefined;
        const updatedUser = { ...users[index], ...data };
        const newUsers = [...users];
        newUsers[index] = updatedUser;
        set({ users: newUsers });
        addAuditLog({
          userId: currentUser?.id || 0,
          userName: currentUser?.name || '未知',
          action: 'UPDATE_USER',
          module: 'USER',
          targetId: id,
          targetType: 'USER',
          details: `更新用户信息: ${updatedUser.name}`,
          ipAddress: '127.0.0.1',
          userAgent: navigator.userAgent,
        });
        return updatedUser;
      },

      deleteUser: async (id) => {
        await new Promise((r) => setTimeout(r, 200));
        const { users, addAuditLog, currentUser } = get();
        const user = users.find((u) => u.id === id);
        if (!user) return;
        set({ users: users.filter((u) => u.id !== id) });
        addAuditLog({
          userId: currentUser?.id || 0,
          userName: currentUser?.name || '未知',
          action: 'DELETE_USER',
          module: 'USER',
          targetId: id,
          targetType: 'USER',
          details: `删除用户: ${user.name}`,
          ipAddress: '127.0.0.1',
          userAgent: navigator.userAgent,
        });
      },

      deleteProject: async (id) => {
        await new Promise((r) => setTimeout(r, 200));
        const { projects, addAuditLog, currentUser } = get();
        const project = projects.find((p) => p.id === id);
        if (!project) return;
        set({ projects: projects.filter((p) => p.id !== id) });
        addAuditLog({
          userId: currentUser?.id || 0,
          userName: currentUser?.name || '未知',
          action: 'DELETE_PROJECT',
          module: 'PROJECT',
          targetId: id,
          targetType: 'PROJECT',
          details: `删除项目: ${project.title}`,
          ipAddress: '127.0.0.1',
          userAgent: navigator.userAgent,
        });
      },

      publishProject: async (id) => {
        await new Promise((r) => setTimeout(r, 200));
        const { projects, addAuditLog, currentUser } = get();
        const index = projects.findIndex((p) => p.id === id);
        if (index === -1) return undefined;
        const updatedProject = { ...projects[index], status: 'bidding' as const };
        const newProjects = [...projects];
        newProjects[index] = updatedProject;
        set({ projects: newProjects });
        addAuditLog({
          userId: currentUser?.id || 0,
          userName: currentUser?.name || '未知',
          action: 'PUBLISH_PROJECT',
          module: 'PROJECT',
          targetId: id,
          targetType: 'PROJECT',
          details: `发布项目: ${updatedProject.title}`,
          ipAddress: '127.0.0.1',
          userAgent: navigator.userAgent,
        });
        return updatedProject;
      },

      closeBidding: async (id) => {
        await new Promise((r) => setTimeout(r, 200));
        const { projects, bids, addAuditLog, currentUser } = get();
        const index = projects.findIndex((p) => p.id === id);
        if (index === -1) return undefined;
        const updatedProject = { ...projects[index], status: 'closed' as const };
        const newProjects = [...projects];
        newProjects[index] = updatedProject;
        set({ projects: newProjects });
        
        const unlockTime = new Date().toISOString();
        const newBids = bids.map((b) =>
          b.projectId === id && !b.isUnlocked
            ? { ...b, isUnlocked: true, unlockedAt: unlockTime }
            : b
        );
        set({ bids: newBids });
        
        addAuditLog({
          userId: currentUser?.id || 0,
          userName: currentUser?.name || '未知',
          action: 'CLOSE_BIDDING',
          module: 'PROJECT',
          targetId: id,
          targetType: 'PROJECT',
          details: `截标并解锁投标文件，项目: ${updatedProject.title}`,
          ipAddress: '127.0.0.1',
          userAgent: navigator.userAgent,
        });
        return updatedProject;
      },

      startEvaluation: async (id) => {
        await new Promise((r) => setTimeout(r, 200));
        const { projects, addAuditLog, currentUser } = get();
        const index = projects.findIndex((p) => p.id === id);
        if (index === -1) return undefined;
        const updatedProject = { ...projects[index], status: 'evaluating' as const };
        const newProjects = [...projects];
        newProjects[index] = updatedProject;
        set({ projects: newProjects });
        addAuditLog({
          userId: currentUser?.id || 0,
          userName: currentUser?.name || '未知',
          action: 'START_EVALUATION',
          module: 'PROJECT',
          targetId: id,
          targetType: 'PROJECT',
          details: `启动评标，项目: ${updatedProject.title}`,
          ipAddress: '127.0.0.1',
          userAgent: navigator.userAgent,
        });
        return updatedProject;
      },

      completeEvaluation: async (id) => {
        await new Promise((r) => setTimeout(r, 200));
        const { projects, addAuditLog, currentUser } = get();
        const index = projects.findIndex((p) => p.id === id);
        if (index === -1) return undefined;
        const updatedProject = { ...projects[index], status: 'result' as const };
        const newProjects = [...projects];
        newProjects[index] = updatedProject;
        set({ projects: newProjects });
        addAuditLog({
          userId: currentUser?.id || 0,
          userName: currentUser?.name || '未知',
          action: 'COMPLETE_EVALUATION',
          module: 'PROJECT',
          targetId: id,
          targetType: 'PROJECT',
          details: `完成评标，项目: ${updatedProject.title}`,
          ipAddress: '127.0.0.1',
          userAgent: navigator.userAgent,
        });
        return updatedProject;
      },

      getScores: (filters) => {
        let result = [...get().scores];
        if (filters) {
          if (filters.bidId) result = result.filter((s) => s.bidId === filters.bidId);
          if (filters.judgeId) result = result.filter((s) => s.judgeId === filters.judgeId);
        }
        return result;
      },

      addScore: async (score) => {
        return get().submitScore(score);
      },

      createContract: async (contract) => {
        await new Promise((r) => setTimeout(r, 300));
        const { contracts, projects, addAuditLog, currentUser } = get();
        const newContract: Contract = {
          ...contract,
          id: Math.max(...contracts.map((c) => c.id), 0) + 1,
        };
        set({ contracts: [...contracts, newContract] });
        
        const projectIndex = projects.findIndex((p) => p.id === contract.projectId);
        if (projectIndex >= 0) {
          const updatedProject = { ...projects[projectIndex], status: 'contract' as const };
          const newProjects = [...projects];
          newProjects[projectIndex] = updatedProject;
          set({ projects: newProjects });
        }
        
        addAuditLog({
          userId: currentUser?.id || 0,
          userName: currentUser?.name || '未知',
          action: 'CREATE_CONTRACT',
          module: 'CONTRACT',
          targetId: newContract.id,
          targetType: 'CONTRACT',
          details: `创建合同，项目: ${contract.projectTitle}`,
          ipAddress: '127.0.0.1',
          userAgent: navigator.userAgent,
        });
        return newContract;
      },

      updateContract: async (id, data) => {
        await new Promise((r) => setTimeout(r, 200));
        const { contracts, addAuditLog, currentUser } = get();
        const index = contracts.findIndex((c) => c.id === id);
        if (index === -1) return undefined;
        const updatedContract = { ...contracts[index], ...data };
        const newContracts = [...contracts];
        newContracts[index] = updatedContract;
        set({ contracts: newContracts });
        addAuditLog({
          userId: currentUser?.id || 0,
          userName: currentUser?.name || '未知',
          action: 'UPDATE_CONTRACT',
          module: 'CONTRACT',
          targetId: id,
          targetType: 'CONTRACT',
          details: `更新合同: ${updatedContract.projectTitle}`,
          ipAddress: '127.0.0.1',
          userAgent: navigator.userAgent,
        });
        return updatedContract;
      },

      updateUserRole: async (userId, role) => {
        await new Promise((r) => setTimeout(r, 200));
        const { users, addAuditLog, currentUser } = get();
        const index = users.findIndex((u) => u.id === userId);
        if (index === -1) return undefined;
        const updatedUser = { ...users[index], role };
        const newUsers = [...users];
        newUsers[index] = updatedUser;
        set({ users: newUsers });
        addAuditLog({
          userId: currentUser?.id || 0,
          userName: currentUser?.name || '未知',
          action: 'UPDATE_USER_ROLE',
          module: 'USER',
          targetId: userId,
          targetType: 'USER',
          details: `更新用户"${updatedUser.name}"角色为: ${role}`,
          ipAddress: '127.0.0.1',
          userAgent: navigator.userAgent,
        });
        return updatedUser;
      },
    }),
    {
      name: 'bidding-system-storage',
      partialize: (state) => ({
        currentUser: state.currentUser,
        users: state.users,
        projects: state.projects,
        bids: state.bids,
        scores: state.scores,
        scoreSummaries: state.scoreSummaries,
        contracts: state.contracts,
        auditLogs: state.auditLogs,
        notifications: state.notifications,
        processConfigs: state.processConfigs,
      }),
    }
  )
);
