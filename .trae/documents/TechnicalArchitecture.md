## 1. 架构设计

```mermaid
graph TD
    subgraph "Frontend (React + TypeScript)"
        A["UI Components (Ant Design + Tailwind)"]
        B["State Management (Zustand)"]
        C["Routing (React Router v6)"]
        D["API Client (Axios + Interceptors)"]
        E["Encryption Utils (CryptoJS)"]
        F["Charts (Recharts)"]
    end

    subgraph "Backend (Node.js + Express)"
        G["Auth Middleware (JWT)"]
        H["Role-based Access Control"]
        I["Controllers Layer"]
        J["Services Layer (Business Logic)"]
        K["Encryption Service"]
        L["Notification Service"]
    end

    subgraph "Data Layer"
        M["MySQL Database"]
        N["File Storage (Local)"]
        O["Mock Data (Development)"]
    end

    C --> D
    D --> G
    G --> I
    I --> J
    J --> M
    J --> N
    E --> J
    A --> B
    B --> C
    F --> A
```

## 2. 技术描述

- **前端**：React@18 + TypeScript + Vite@5
- **样式方案**：TailwindCSS@3 + Ant Design@5
- **状态管理**：Zustand@4
- **路由**：React Router v6
- **图表库**：Recharts@2
- **加密库**：CryptoJS@4
- **后端**：Node.js + Express@4
- **数据库**：MySQL 8.0 + mysql2
- **认证**：JWT (jsonwebtoken@9)
- **文件上传**：multer@1.4
- **初始化工具**：npm create vite@latest
- **数据策略**：使用 Mock 数据实现完整前端交互，后端 API 同步设计

## 3. 路由定义

| 路由 | 页面组件 | 访问角色 | 说明 |
|------|---------|---------|------|
| `/login` | LoginPage | all | 登录页 |
| `/register` | RegisterPage | guest | 注册页 |
| `/` | DashboardPage | buyer, supplier, judge, admin | 首页仪表盘 |
| `/projects` | ProjectListPage | buyer, supplier, judge, admin | 招标项目列表 |
| `/projects/new` | ProjectCreatePage | buyer, admin | 创建招标项目 |
| `/projects/:id` | ProjectDetailPage | all | 招标项目详情 |
| `/projects/:id/edit` | ProjectEditPage | buyer, admin | 编辑招标项目 |
| `/bids` | BidListPage | supplier, buyer, judge, admin | 投标列表 |
| `/projects/:id/bid` | BidSubmitPage | supplier | 提交投标 |
| `/bids/:id` | BidDetailPage | buyer, judge, admin | 投标详情（截标后可见） |
| `/evaluation` | EvaluationListPage | judge, buyer, admin | 评标项目列表 |
| `/evaluation/:projectId` | ScorePage | judge | 评委打分页 |
| `/results` | ResultListPage | all | 结果公示列表 |
| `/results/:projectId` | ResultDetailPage | all | 结果详情页 |
| `/contracts` | ContractListPage | buyer, supplier, admin | 合同列表 |
| `/contracts/:id` | ContractDetailPage | buyer, supplier, admin | 合同执行详情 |
| `/audit` | AuditLogPage | admin | 审计日志 |
| `/config` | ProcessConfigPage | admin | 流程配置 |
| `/users` | UserManagementPage | admin | 用户管理 |

## 4. API 定义

### 4.1 类型定义

```typescript
// 用户类型
interface User {
  id: number;
  username: string;
  email: string;
  role: 'buyer' | 'supplier' | 'judge' | 'admin';
  name: string;
  company?: string;
  status: 'active' | 'inactive' | 'pending';
  createdAt: string;
}

// 招标项目类型
interface Project {
  id: number;
  title: string;
  description: string;
  requirements: string;
  budget: number;
  type: 'public' | 'invited' | 'single_source';
  status: 'draft' | 'published' | 'bidding' | 'closed' | 'evaluating' | 'result' | 'contract' | 'completed';
  scoringCriteria: ScoringCriterion[];
  bidDeadline: string;
  depositRequirement: number;
  publicStartDate: string;
  publicEndDate?: string;
  resultPublicDate?: string;
  winnerId?: number;
  invitedSuppliers?: number[];
  singleSourceReason?: string;
  createdAt: string;
  createdBy: number;
}

// 评分标准类型
interface ScoringCriterion {
  id: string;
  category: 'technical' | 'business' | 'price';
  name: string;
  weight: number;
  maxScore: number;
  description: string;
}

// 投标类型
interface Bid {
  id: number;
  projectId: number;
  supplierId: number;
  supplierName: string;
  price: number;
  depositPaid: boolean;
  files: EncryptedFile[];
  submittedAt: string;
  isUnlocked: boolean;
  unlockedAt?: string;
  totalScore?: number;
  rank?: number;
}

// 加密文件类型
interface EncryptedFile {
  id: string;
  name: string;
  originalName: string;
  encryptedPath: string;
  encryptionKey: string;
  size: number;
  uploadedAt: string;
}

// 评分类型
interface Score {
  id: number;
  bidId: number;
  judgeId: number;
  criterionId: string;
  score: number;
  comment: string;
  createdAt: string;
}

// 合同类型
interface Contract {
  id: number;
  projectId: number;
  supplierId: number;
  amount: number;
  signedAt?: string;
  startDate: string;
  endDate: string;
  milestones: Milestone[];
  payments: Payment[];
  status: 'pending' | 'signed' | 'executing' | 'completed';
}

// 里程碑类型
interface Milestone {
  id: string;
  name: string;
  description: string;
  dueDate: string;
  completedAt?: string;
  status: 'pending' | 'in_progress' | 'completed' | 'delayed';
}

// 付款类型
interface Payment {
  id: string;
  name: string;
  amount: number;
  dueDate: string;
  paidAt?: string;
  status: 'pending' | 'paid' | 'overdue';
}

// 审计日志类型
interface AuditLog {
  id: number;
  userId: number;
  userName: string;
  action: string;
  module: string;
  targetId?: number;
  targetType?: string;
  details: string;
  ipAddress: string;
  userAgent: string;
  createdAt: string;
}
```

### 4.2 API 端点

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/auth/login` | 用户登录 |
| POST | `/api/auth/register` | 用户注册 |
| GET | `/api/projects` | 获取项目列表 |
| POST | `/api/projects` | 创建项目 |
| GET | `/api/projects/:id` | 获取项目详情 |
| PUT | `/api/projects/:id` | 更新项目 |
| GET | `/api/projects/:id/download` | 下载标书 |
| POST | `/api/projects/:id/bid` | 提交投标（加密上传） |
| GET | `/api/bids` | 获取投标列表 |
| GET | `/api/bids/:id` | 获取投标详情（权限控制） |
| POST | `/api/projects/:id/unlock` | 解锁投标文件（系统自动） |
| POST | `/api/scores` | 提交评分 |
| GET | `/api/projects/:id/scores/summary` | 获取评分汇总 |
| POST | `/api/projects/:id/publish-result` | 发布结果 |
| GET | `/api/contracts` | 获取合同列表 |
| POST | `/api/contracts/:id/milestone` | 更新里程碑 |
| POST | `/api/contracts/:id/payment` | 记录付款 |
| GET | `/api/audit-logs` | 获取审计日志 |
| GET | `/api/users` | 获取用户列表（管理员） |
| PUT | `/api/users/:id/role` | 分配角色 |
| GET | `/api/config/processes` | 获取流程配置 |
| PUT | `/api/config/processes` | 更新流程配置 |

## 5. 服务器架构图

```mermaid
graph LR
    A["Client (Browser)"] --> B["Express Server"]
    B --> C["Authentication Middleware (JWT)"]
    C --> D["RBAC Middleware"]
    D --> E["Controller Layer"]
    E --> F["Service Layer"]
    F --> G["Data Access Layer"]
    G --> H[(MySQL Database)]
    F --> I["File System (Uploads)"]
    F --> J["Audit Logger"]
    J --> H
    F --> K["Notification Service"]
    F --> L["Encryption Service"]
    L --> I
```

## 6. 数据模型

### 6.1 ER 图

```mermaid
erDiagram
    USER ||--o{ PROJECT : "creates"
    USER ||--o{ BID : "submits"
    USER ||--o{ SCORE : "evaluates"
    USER ||--o{ AUDIT_LOG : "generates"
    PROJECT ||--o{ BID : "receives"
    PROJECT ||--o| CONTRACT : "has"
    PROJECT ||--o{ SCORING_CRITERION : "defines"
    BID ||--o{ SCORE : "has"
    BID ||--o{ ENCRYPTED_FILE : "contains"
    CONTRACT ||--o{ MILESTONE : "has"
    CONTRACT ||--o{ PAYMENT : "has"
    PROJECT }o--o{ USER : "invited"

    USER {
        int id PK
        string username
        string password_hash
        string email
        string role
        string name
        string company
        string status
        datetime created_at
    }

    PROJECT {
        int id PK
        string title
        text description
        text requirements
        decimal budget
        string type
        string status
        datetime bid_deadline
        decimal deposit_requirement
        datetime public_start_date
        datetime public_end_date
        datetime result_public_date
        int winner_id FK
        text single_source_reason
        int created_by FK
        datetime created_at
    }

    SCORING_CRITERION {
        string id PK
        int project_id FK
        string category
        string name
        float weight
        float max_score
        text description
    }

    BID {
        int id PK
        int project_id FK
        int supplier_id FK
        decimal price
        boolean deposit_paid
        datetime submitted_at
        boolean is_unlocked
        datetime unlocked_at
        decimal total_score
        int rank
    }

    ENCRYPTED_FILE {
        string id PK
        int bid_id FK
        string original_name
        string encrypted_path
        string encryption_key
        bigint size
        datetime uploaded_at
    }

    SCORE {
        int id PK
        int bid_id FK
        int judge_id FK
        string criterion_id FK
        float score
        text comment
        datetime created_at
    }

    CONTRACT {
        int id PK
        int project_id FK
        int supplier_id FK
        decimal amount
        datetime signed_at
        datetime start_date
        datetime end_date
        string status
    }

    MILESTONE {
        string id PK
        int contract_id FK
        string name
        text description
        datetime due_date
        datetime completed_at
        string status
    }

    PAYMENT {
        string id PK
        int contract_id FK
        string name
        decimal amount
        datetime due_date
        datetime paid_at
        string status
    }

    AUDIT_LOG {
        int id PK
        int user_id FK
        string user_name
        string action
        string module
        int target_id
        string target_type
        text details
        string ip_address
        string user_agent
        datetime created_at
    }
```

### 6.2 DDL 语句

```sql
-- 用户表
CREATE TABLE users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    username VARCHAR(50) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    role ENUM('buyer', 'supplier', 'judge', 'admin') NOT NULL,
    name VARCHAR(100) NOT NULL,
    company VARCHAR(200),
    status ENUM('active', 'inactive', 'pending') DEFAULT 'pending',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_role (role),
    INDEX idx_status (status)
);

-- 项目表
CREATE TABLE projects (
    id INT PRIMARY KEY AUTO_INCREMENT,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    requirements TEXT,
    budget DECIMAL(15, 2) NOT NULL,
    type ENUM('public', 'invited', 'single_source') NOT NULL,
    status ENUM('draft', 'published', 'bidding', 'closed', 'evaluating', 'result', 'contract', 'completed') DEFAULT 'draft',
    bid_deadline DATETIME NOT NULL,
    deposit_requirement DECIMAL(15, 2) DEFAULT 0,
    public_start_date DATETIME NOT NULL,
    public_end_date DATETIME,
    result_public_date DATETIME,
    winner_id INT,
    single_source_reason TEXT,
    created_by INT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (created_by) REFERENCES users(id),
    FOREIGN KEY (winner_id) REFERENCES users(id),
    INDEX idx_type (type),
    INDEX idx_status (status),
    INDEX idx_deadline (bid_deadline)
);

-- 评分标准表
CREATE TABLE scoring_criteria (
    id VARCHAR(50) PRIMARY KEY,
    project_id INT NOT NULL,
    category ENUM('technical', 'business', 'price') NOT NULL,
    name VARCHAR(100) NOT NULL,
    weight FLOAT NOT NULL,
    max_score FLOAT NOT NULL,
    description TEXT,
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
    INDEX idx_project (project_id),
    INDEX idx_category (category)
);

-- 受邀供应商表
CREATE TABLE invited_suppliers (
    project_id INT NOT NULL,
    user_id INT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (project_id, user_id),
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 投标表
CREATE TABLE bids (
    id INT PRIMARY KEY AUTO_INCREMENT,
    project_id INT NOT NULL,
    supplier_id INT NOT NULL,
    price DECIMAL(15, 2) NOT NULL,
    deposit_paid BOOLEAN DEFAULT FALSE,
    submitted_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    is_unlocked BOOLEAN DEFAULT FALSE,
    unlocked_at DATETIME,
    total_score DECIMAL(10, 2),
    rank INT,
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
    FOREIGN KEY (supplier_id) REFERENCES users(id),
    UNIQUE KEY unique_project_supplier (project_id, supplier_id),
    INDEX idx_project (project_id),
    INDEX idx_supplier (supplier_id)
);

-- 加密文件表
CREATE TABLE encrypted_files (
    id VARCHAR(50) PRIMARY KEY,
    bid_id INT NOT NULL,
    original_name VARCHAR(255) NOT NULL,
    encrypted_path VARCHAR(500) NOT NULL,
    encryption_key VARCHAR(255) NOT NULL,
    size BIGINT NOT NULL,
    uploaded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (bid_id) REFERENCES bids(id) ON DELETE CASCADE,
    INDEX idx_bid (bid_id)
);

-- 评分表
CREATE TABLE scores (
    id INT PRIMARY KEY AUTO_INCREMENT,
    bid_id INT NOT NULL,
    judge_id INT NOT NULL,
    criterion_id VARCHAR(50) NOT NULL,
    score FLOAT NOT NULL,
    comment TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (bid_id) REFERENCES bids(id) ON DELETE CASCADE,
    FOREIGN KEY (judge_id) REFERENCES users(id),
    FOREIGN KEY (criterion_id) REFERENCES scoring_criteria(id),
    UNIQUE KEY unique_bid_judge_criterion (bid_id, judge_id, criterion_id),
    INDEX idx_bid (bid_id),
    INDEX idx_judge (judge_id)
);

-- 合同表
CREATE TABLE contracts (
    id INT PRIMARY KEY AUTO_INCREMENT,
    project_id INT NOT NULL,
    supplier_id INT NOT NULL,
    amount DECIMAL(15, 2) NOT NULL,
    signed_at DATETIME,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    status ENUM('pending', 'signed', 'executing', 'completed') DEFAULT 'pending',
    FOREIGN KEY (project_id) REFERENCES projects(id),
    FOREIGN KEY (supplier_id) REFERENCES users(id),
    INDEX idx_project (project_id),
    INDEX idx_status (status)
);

-- 里程碑表
CREATE TABLE milestones (
    id VARCHAR(50) PRIMARY KEY,
    contract_id INT NOT NULL,
    name VARCHAR(200) NOT NULL,
    description TEXT,
    due_date DATE NOT NULL,
    completed_at DATETIME,
    status ENUM('pending', 'in_progress', 'completed', 'delayed') DEFAULT 'pending',
    FOREIGN KEY (contract_id) REFERENCES contracts(id) ON DELETE CASCADE,
    INDEX idx_contract (contract_id)
);

-- 付款表
CREATE TABLE payments (
    id VARCHAR(50) PRIMARY KEY,
    contract_id INT NOT NULL,
    name VARCHAR(200) NOT NULL,
    amount DECIMAL(15, 2) NOT NULL,
    due_date DATE NOT NULL,
    paid_at DATETIME,
    status ENUM('pending', 'paid', 'overdue') DEFAULT 'pending',
    FOREIGN KEY (contract_id) REFERENCES contracts(id) ON DELETE CASCADE,
    INDEX idx_contract (contract_id)
);

-- 审计日志表
CREATE TABLE audit_logs (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT,
    user_name VARCHAR(100) NOT NULL,
    action VARCHAR(100) NOT NULL,
    module VARCHAR(50) NOT NULL,
    target_id INT,
    target_type VARCHAR(50),
    details TEXT,
    ip_address VARCHAR(45),
    user_agent TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_user (user_id),
    INDEX idx_module (module),
    INDEX idx_action (action),
    INDEX idx_created_at (created_at)
);

-- 初始管理员用户
INSERT INTO users (username, password_hash, email, role, name, status) VALUES 
('admin', '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'admin@bidding.com', 'admin', '系统管理员', 'active');
-- 密码: admin123
```
