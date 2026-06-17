import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { ConfigProvider, App as AntdApp } from "antd";
import zhCN from "antd/locale/zh_CN";
import "dayjs/locale/zh-cn";
import { MainLayout } from "./components/layout/MainLayout";
import { ProtectedRoute } from "./components/ProtectedRoute";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import ProjectList from "./pages/ProjectList";
import ProjectDetail from "./pages/ProjectDetail";
import ProjectCreate from "./pages/ProjectCreate";
import BidList from "./pages/BidList";
import BidSubmit from "./pages/BidSubmit";
import JudgeEvaluation from "./pages/JudgeEvaluation";
import ResultList from "./pages/ResultList";
import ContractList from "./pages/ContractList";
import ContractDetail from "./pages/ContractDetail";
import AuditLog from "./pages/AuditLog";
import UserManagement from "./pages/UserManagement";
import ProcessConfig from "./pages/ProcessConfig";
import type { UserRole } from "../shared/types";

const roleRoutes: Record<UserRole, string> = {
  admin: "/dashboard",
  buyer: "/dashboard",
  supplier: "/dashboard",
  judge: "/dashboard",
};

export default function App() {
  return (
    <ConfigProvider
      locale={zhCN}
      theme={{
        token: {
          colorPrimary: "#1677ff",
          borderRadius: 6,
        },
      }}
    >
      <AntdApp>
        <Router>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            
            <Route path="/" element={
              <ProtectedRoute>
                <MainLayout>
                  <Routes>
                    <Route index element={<Navigate to="/dashboard" replace />} />
                    
                    <Route path="dashboard" element={<Dashboard />} />
                    
                    <Route path="projects" element={
                      <ProtectedRoute allowedRoles={["admin", "buyer", "supplier", "judge"]}>
                        <ProjectList />
                      </ProtectedRoute>
                    } />
                    
                    <Route path="projects/:id" element={
                      <ProtectedRoute allowedRoles={["admin", "buyer", "supplier", "judge"]}>
                        <ProjectDetail />
                      </ProtectedRoute>
                    } />
                    
                    <Route path="projects/create" element={
                      <ProtectedRoute allowedRoles={["admin", "buyer"]}>
                        <ProjectCreate />
                      </ProtectedRoute>
                    } />
                    
                    <Route path="projects/:id/edit" element={
                      <ProtectedRoute allowedRoles={["admin", "buyer"]}>
                        <ProjectCreate />
                      </ProtectedRoute>
                    } />
                    
                    <Route path="projects/:id/bid" element={
                      <ProtectedRoute allowedRoles={["supplier"]}>
                        <BidSubmit />
                      </ProtectedRoute>
                    } />
                    
                    <Route path="bids" element={
                      <ProtectedRoute allowedRoles={["admin", "buyer", "supplier"]}>
                        <BidList />
                      </ProtectedRoute>
                    } />
                    
                    <Route path="evaluation" element={
                      <ProtectedRoute allowedRoles={["admin", "buyer", "judge"]}>
                        <JudgeEvaluation />
                      </ProtectedRoute>
                    } />

                    <Route path="evaluation/:projectId" element={
                      <ProtectedRoute allowedRoles={["admin", "buyer", "judge"]}>
                        <JudgeEvaluation />
                      </ProtectedRoute>
                    } />

                    <Route path="evaluation/:projectId/bid/:bidId" element={
                      <ProtectedRoute allowedRoles={["admin", "judge"]}>
                        <JudgeEvaluation />
                      </ProtectedRoute>
                    } />
                    
                    <Route path="results" element={
                      <ProtectedRoute allowedRoles={["admin", "buyer", "supplier", "judge"]}>
                        <ResultList />
                      </ProtectedRoute>
                    } />
                    
                    <Route path="contracts" element={
                      <ProtectedRoute allowedRoles={["admin", "buyer", "supplier"]}>
                        <ContractList />
                      </ProtectedRoute>
                    } />
                    
                    <Route path="contracts/:id" element={
                      <ProtectedRoute allowedRoles={["admin", "buyer", "supplier"]}>
                        <ContractDetail />
                      </ProtectedRoute>
                    } />
                    
                    <Route path="audit-log" element={
                      <ProtectedRoute allowedRoles={["admin"]}>
                        <AuditLog />
                      </ProtectedRoute>
                    } />
                    
                    <Route path="users" element={
                      <ProtectedRoute allowedRoles={["admin"]}>
                        <UserManagement />
                      </ProtectedRoute>
                    } />
                    
                    <Route path="process-config" element={
                      <ProtectedRoute allowedRoles={["admin"]}>
                        <ProcessConfig />
                      </ProtectedRoute>
                    } />
                    
                    <Route path="*" element={<Navigate to="/dashboard" replace />} />
                  </Routes>
                </MainLayout>
              </ProtectedRoute>
            } />
          </Routes>
        </Router>
      </AntdApp>
    </ConfigProvider>
  );
}
