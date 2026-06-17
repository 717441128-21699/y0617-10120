import { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  FileText,
  Plus,
  Search,
  Filter,
  Calendar,
  ArrowUpDown,
  Download,
  Eye,
  Edit2,
  MoreHorizontal,
  Lock,
  Unlock,
  Users,
} from 'lucide-react';
import { Button, Dropdown, Tag, Modal, message, Table, Input, Select, DatePicker, Space, Tooltip } from 'antd';
import type { TableProps } from 'antd';
import dayjs from 'dayjs';
import { useAppStore } from '../store';
import { cn, formatCurrency, formatDate, getStatusColor, getStatusText, calculateCountdown } from '../utils';
import type { Project, ProjectStatus, ProjectType } from '../../shared/types';

const { RangePicker } = DatePicker;
const { Option } = Select;

export default function ProjectList() {
  const navigate = useNavigate();
  const currentUser = useAppStore((state) => state.currentUser);
  const getProjects = useAppStore((state) => state.getProjects);
  const updateProject = useAppStore((state) => state.updateProject);
  const deleteProject = useAppStore((state) => state.deleteProject);
  const addAuditLog = useAppStore((state) => state.addAuditLog);
  const closeBidding = useAppStore((state) => state.closeBidding);

  const [searchText, setSearchText] = useState('');
  const [statusFilter, setStatusFilter] = useState<ProjectStatus | 'all'>('all');
  const [typeFilter, setTypeFilter] = useState<ProjectType | 'all'>('all');
  const [dateRange, setDateRange] = useState<[dayjs.Dayjs | null, dayjs.Dayjs | null] | null>(null);
  const [deleteModal, setDeleteModal] = useState<{ open: boolean; project: Project | null }>({ open: false, project: null });

  const projects = getProjects();

  const filteredProjects = useMemo(() => {
    return projects.filter((project) => {
      if (searchText && !project.title.toLowerCase().includes(searchText.toLowerCase()) &&
          !project.description.toLowerCase().includes(searchText.toLowerCase())) {
        return false;
      }
      if (statusFilter !== 'all' && project.status !== statusFilter) {
        return false;
      }
      if (typeFilter !== 'all' && project.type !== typeFilter) {
        return false;
      }
      if (dateRange && dateRange[0] && dateRange[1]) {
        const projectDate = new Date(project.createdAt);
        if (projectDate < dateRange[0].toDate() || projectDate > dateRange[1].toDate()) {
          return false;
        }
      }
      return true;
    });
  }, [projects, searchText, statusFilter, typeFilter, dateRange]);

  const columns: TableProps<Project>['columns'] = [
    {
      title: '项目信息',
      dataIndex: 'title',
      key: 'title',
      render: (text: string, record) => (
        <div className="flex items-center gap-3">
          <div className={cn(
            'flex h-10 w-10 items-center justify-center rounded-xl',
            record.type === 'public' ? 'bg-blue-50' :
            record.type === 'invited' ? 'bg-purple-50' : 'bg-amber-50'
          )}>
            <FileText className={cn(
              'h-5 w-5',
              record.type === 'public' ? 'text-blue-500' :
              record.type === 'invited' ? 'text-purple-500' : 'text-amber-500'
            )} />
          </div>
          <div>
            <p className="font-medium text-gray-900">{text}</p>
            <p className="text-xs text-gray-500">{record.code}</p>
          </div>
        </div>
      ),
    },
    {
      title: '采购方式',
      dataIndex: 'type',
      key: 'type',
      width: 120,
      render: (type: ProjectType) => (
          <Tag color={type === 'public' ? 'blue' : type === 'invited' ? 'purple' : 'gold'}>
            {getStatusText(type)}
          </Tag>
        ),
    },
    {
      title: '项目预算',
      dataIndex: 'budget',
      key: 'budget',
      width: 140,
      render: (budget: number) => (
        <span className="font-semibold text-gray-900">
          {formatCurrency(budget)}
        </span>
      ),
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 120,
      render: (status: ProjectStatus) => (
        <span className={cn('px-2.5 py-1 rounded-full text-xs font-medium',
          getStatusColor(status)
        )}>
          {getStatusText(status)}
        </span>
      ),
    },
    {
      title: '投标截止',
      dataIndex: 'bidDeadline',
      key: 'bidDeadline',
      width: 180,
      render: (deadline: string, record) => (
        <div>
          <p className="text-sm text-gray-900">{formatDate(deadline, 'YYYY-MM-DD')}</p>
          {record.status === 'bidding' && (
            <p className="text-xs text-orange-600">
              还剩 {calculateCountdown(deadline)}
            </p>
          )}
        </div>
      ),
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 160,
      render: (date: string) => formatDate(date, 'YYYY-MM-DD HH:mm'),
    },
    {
      title: '操作',
      key: 'actions',
      width: 180,
      render: (_, record) => (
        <Space size="small">
          <Tooltip title="查看详情">
            <Button
              type="link"
              icon={<Eye className="h-4 w-4" />}
              onClick={() => navigate(`/projects/${record.id}`)}
            />
          </Tooltip>
          {currentUser?.role === 'buyer' && record.createdBy === currentUser.id && (
            <>
              <Tooltip title="编辑">
                <Button
                  type="link"
                  icon={<Edit2 className="h-4 w-4" />}
                  onClick={() => navigate(`/projects/${record.id}/edit`)}
                />
              </Tooltip>
              {record.status === 'bidding' && (
                <Tooltip title="截标解锁">
                  <Button
                    type="link"
                    danger
                    icon={<Unlock className="h-4 w-4" />}
                    onClick={() => handleCloseBidding(record)}
                  />
                </Tooltip>
              )}
            </>
          )}
          {currentUser?.role === 'admin' && (
            <Dropdown
              menu={{
                items: [
                  {
                    key: 'edit',
                    label: '编辑',
                    icon: <Edit2 className="h-4 w-4" />,
                    onClick: () => navigate(`/projects/${record.id}/edit`),
                  },
                  {
                    key: 'delete',
                    label: '删除',
                    danger: true,
                    icon: <MoreHorizontal className="h-4 w-4" />,
                    onClick: () => setDeleteModal({ open: true, project: record }),
                  },
                ],
              }}
            >
              <Button type="text" icon={<MoreHorizontal className="h-4 w-4" />} />
            </Dropdown>
          )}
        </Space>
      ),
    },
  ];

  const handleCloseBidding = (project: Project) => {
    Modal.confirm({
      title: '确认截标',
      content: `确定要对项目"${project.title}"进行截标吗？截标后将解锁所有投标文件，进入评标阶段。`,
      okText: '确认截标',
      okType: 'danger',
      onOk: () => {
        closeBidding(project.id);
        addAuditLog({
          action: 'close_bidding',
          module: 'project',
          targetId: project.id,
          targetType: 'PROJECT',
          details: `对项目"${project.title}"进行截标，解锁所有投标文件`,
        });
        message.success('截标成功，已进入评标阶段');
      },
    });
  };

  const handleDelete = () => {
    if (deleteModal.project) {
      deleteProject(deleteModal.project.id);
      addAuditLog({
        action: 'delete_project',
        module: 'project',
        targetId: deleteModal.project.id,
        targetType: 'PROJECT',
        details: `删除项目"${deleteModal.project.title}"`,
      });
      message.success('删除成功');
      setDeleteModal({ open: false, project: null });
    }
  };

  const canCreate = currentUser?.role === 'buyer' || currentUser?.role === 'admin';

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">招标项目</h1>
          <p className="mt-1 text-gray-500">
            共 {filteredProjects.length} 个项目
          </p>
        </div>
        {canCreate && (
          <Button
            type="primary"
            size="large"
            icon={<Plus className="h-5 w-5" />}
            onClick={() => navigate('/projects/create')}
            className="!h-10 !rounded-xl"
          >
            新建项目
          </Button>
        )}
      </div>

      <div className="rounded-2xl bg-white p-6 shadow-sm border border-gray-100">
        <div className="flex flex-wrap items-center gap-4 mb-6">
          <Input
            placeholder="搜索项目名称或描述"
            prefix={<Search className="h-4 w-4 text-gray-400" />}
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            className="!w-64"
            allowClear
          />
          <Select
            placeholder="状态筛选"
            value={statusFilter}
            onChange={(value) => setStatusFilter(value)}
            className="!w-40"
            allowClear
          >
            <Option value="all">全部状态</Option>
            <Option value="draft">草稿</Option>
            <Option value="published">已发布</Option>
            <Option value="bidding">投标中</Option>
            <Option value="closed">已截标</Option>
            <Option value="evaluating">评标中</Option>
            <Option value="result">结果公示</Option>
            <Option value="contract">合同签订</Option>
            <Option value="completed">已完成</Option>
          </Select>
          <Select
            placeholder="采购方式"
            value={typeFilter}
            onChange={(value) => setTypeFilter(value)}
            className="!w-40"
            allowClear
          >
            <Option value="all">全部方式</Option>
            <Option value="public">公开招标</Option>
            <Option value="invited">邀请招标</Option>
            <Option value="single_source">单一来源</Option>
          </Select>
          <RangePicker
            value={dateRange}
            onChange={(dates) => setDateRange(dates as any)}
            className="!w-64"
          />
          <Button
            onClick={() => {
              setSearchText('');
              setStatusFilter('all');
              setTypeFilter('all');
              setDateRange(null);
            }}
          >
            重置筛选
          </Button>
        </div>

        <Table
          columns={columns}
          dataSource={filteredProjects}
          rowKey="id"
          pagination={{
            pageSize: 10,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total) => `共 ${total} 条`,
          }}
        />
      </div>

      <Modal
        title="确认删除"
        open={deleteModal.open}
        onOk={handleDelete}
        onCancel={() => setDeleteModal({ open: false, project: null })}
        okText="删除"
        okType="danger"
      >
        <p>确定要删除项目"{deleteModal.project?.title}"吗？此操作不可撤销。</p>
      </Modal>
    </div>
  );
}
