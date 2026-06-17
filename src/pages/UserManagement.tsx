import { useState, useMemo } from 'react';
import { Search, UserPlus, Edit2, Trash2, Shield, CheckCircle, XCircle, Eye } from 'lucide-react';
import { Button, Table, Input, Select, Space, Card, Tag, Row, Col, Statistic, Modal, Form, message, Switch } from 'antd';
import type { TableProps } from 'antd';
import { useAppStore } from '../store';
import { cn, formatDate, getStatusText } from '../utils';
import type { User, UserRole } from '../../shared/types';

const { Option } = Select;

export default function UserManagement() {
  const getUsers = useAppStore((state) => state.getUsers);
  const updateUser = useAppStore((state) => state.updateUser);
  const deleteUser = useAppStore((state) => state.deleteUser);
  const addAuditLog = useAppStore((state) => state.addAuditLog);

  const [searchText, setSearchText] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [editModal, setEditModal] = useState<{ open: boolean; user: User | null }>({ open: false, user: null });
  const [deleteModal, setDeleteModal] = useState<{ open: boolean; user: User | null }>({ open: false, user: null });
  const [form] = Form.useForm();

  const users = getUsers();

  const filteredUsers = useMemo(() => {
    return users.filter((user) => {
      if (searchText && !user.name.toLowerCase().includes(searchText.toLowerCase()) &&
          !user.username.toLowerCase().includes(searchText.toLowerCase()) &&
          !user.email.toLowerCase().includes(searchText.toLowerCase())) {
        return false;
      }
      if (roleFilter !== 'all' && user.role !== roleFilter) {
        return false;
      }
      if (statusFilter !== 'all' && user.status !== statusFilter) {
        return false;
      }
      return true;
    });
  }, [users, searchText, roleFilter, statusFilter]);

  const stats = useMemo(() => {
    return {
      total: users.length,
      buyer: users.filter((u) => u.role === 'buyer').length,
      supplier: users.filter((u) => u.role === 'supplier').length,
      judge: users.filter((u) => u.role === 'judge').length,
      admin: users.filter((u) => u.role === 'admin').length,
      active: users.filter((u) => u.status === 'active').length,
      pending: users.filter((u) => u.status === 'pending').length,
    };
  }, [users]);

  const handleEdit = (user: User) => {
    setEditModal({ open: true, user });
    form.setFieldsValue({
      name: user.name,
      email: user.email,
      phone: user.phone,
      company: user.company,
      role: user.role,
      status: user.status,
    });
  };

  const handleEditSubmit = (values: any) => {
    if (!editModal.user) return;

    updateUser(editModal.user.id, values);
    addAuditLog({
      action: 'update_user',
      module: 'user',
      targetId: editModal.user.id,
      targetType: 'USER',
      details: `更新用户信息：${editModal.user.name}，角色：${values.role}，状态：${values.status}`,
    });

    message.success('用户信息更新成功');
    setEditModal({ open: false, user: null });
  };

  const handleDelete = () => {
    if (!deleteModal.user) return;

    deleteUser(deleteModal.user.id);
    addAuditLog({
      action: 'delete_user',
      module: 'user',
      targetId: deleteModal.user.id,
      targetType: 'USER',
      details: `删除用户：${deleteModal.user.name}`,
    });

    message.success('用户删除成功');
    setDeleteModal({ open: false, user: null });
  };

  const handleToggleStatus = (user: User, checked: boolean) => {
    const newStatus = checked ? 'active' : 'inactive';
    updateUser(user.id, { status: newStatus });
    addAuditLog({
      action: 'update_user_status',
      module: 'user',
      targetId: user.id,
      targetType: 'USER',
      details: `${checked ? '启用' : '禁用'}用户：${user.name}`,
    });
    message.success(`用户已${checked ? '启用' : '禁用'}`);
  };

  const handleApprove = (user: User) => {
    Modal.confirm({
      title: '确认审核通过',
      content: `确定审核通过用户"${user.name}"的注册申请吗？`,
      onOk: () => {
        updateUser(user.id, { status: 'active' });
        addAuditLog({
          action: 'approve_user',
          module: 'user',
          targetId: user.id,
          targetType: 'USER',
          details: `审核通过用户注册：${user.name}，角色：${getStatusText(user.role)}`,
        });
        message.success('审核通过');
      },
    });
  };

  const handleReject = (user: User) => {
    Modal.confirm({
      title: '确认驳回',
      content: `确定驳回用户"${user.name}"的注册申请吗？`,
      okType: 'danger',
      onOk: () => {
        updateUser(user.id, { status: 'rejected' });
        addAuditLog({
          action: 'reject_user',
          module: 'user',
          targetId: user.id,
          targetType: 'USER',
          details: `驳回用户注册：${user.name}`,
        });
        message.success('已驳回');
      },
    });
  };

  const roleColors: Record<string, string> = {
    admin: 'red',
    buyer: 'blue',
    supplier: 'green',
    judge: 'purple',
  };

  const columns: TableProps<User>['columns'] = [
    {
      title: '用户信息',
      dataIndex: 'name',
      key: 'name',
      render: (text: string, record) => (
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-blue-400 to-purple-500 text-white font-medium">
            {text.charAt(0)}
          </div>
          <div>
            <p className="font-medium text-gray-900">{text}</p>
            <p className="text-xs text-gray-500">@{record.username}</p>
          </div>
        </div>
      ),
    },
    {
      title: '角色',
      dataIndex: 'role',
      key: 'role',
      width: 120,
      render: (role: UserRole) => (
        <Tag color={roleColors[role]}>
          {getStatusText(role)}
        </Tag>
      ),
    },
    {
      title: '公司',
      dataIndex: 'company',
      key: 'company',
      render: (text: string) => text || '-',
    },
    {
      title: '邮箱',
      dataIndex: 'email',
      key: 'email',
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 120,
      render: (status: string) => (
        <span className={cn('px-2.5 py-1 rounded-full text-xs font-medium',
          status === 'active' ? 'bg-green-100 text-green-700' :
          status === 'pending' ? 'bg-orange-100 text-orange-700' :
          status === 'rejected' ? 'bg-red-100 text-red-700' :
          'bg-gray-100 text-gray-700'
        )}>
          {status === 'active' ? '正常' :
           status === 'pending' ? '待审核' :
           status === 'rejected' ? '已驳回' :
           status === 'inactive' ? '已禁用' : status}
        </span>
      ),
    },
    {
      title: '注册时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 160,
      render: (date: string) => formatDate(date, 'YYYY-MM-DD'),
    },
    {
      title: '操作',
      key: 'actions',
      width: 200,
      render: (_, record) => (
        <Space size="small">
          {record.status === 'pending' && (
            <>
              <Button
                type="primary"
                size="small"
                icon={<CheckCircle className="h-4 w-4" />}
                onClick={() => handleApprove(record)}
              >
                通过
              </Button>
              <Button
                type="default"
                size="small"
                danger
                icon={<XCircle className="h-4 w-4" />}
                onClick={() => handleReject(record)}
              >
                驳回
              </Button>
            </>
          )}
          {record.status !== 'pending' && (
            <Switch
              checked={record.status === 'active'}
              onChange={(checked) => handleToggleStatus(record, checked)}
              size="small"
            />
          )}
          <Button
            type="link"
            icon={<Edit2 className="h-4 w-4" />}
            onClick={() => handleEdit(record)}
          />
          <Button
            type="link"
            danger
            icon={<Trash2 className="h-4 w-4" />}
            onClick={() => setDeleteModal({ open: true, user: record })}
          />
        </Space>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">用户管理</h1>
        <p className="mt-1 text-gray-500">
          管理系统所有用户，包括审核注册、分配角色等
        </p>
      </div>

      <Row gutter={16}>
        <Col span={4}>
          <Card className="shadow-sm border border-gray-100 rounded-2xl">
            <Statistic
              title="用户总数"
              value={stats.total}
              prefix={<Shield className="h-5 w-5 text-blue-500" />}
            />
          </Card>
        </Col>
        <Col span={4}>
          <Card className="shadow-sm border border-gray-100 rounded-2xl">
            <Statistic
              title="采购方"
              value={stats.buyer}
              valueStyle={{ color: '#3B82F6' }}
            />
          </Card>
        </Col>
        <Col span={4}>
          <Card className="shadow-sm border border-gray-100 rounded-2xl">
            <Statistic
              title="供应商"
              value={stats.supplier}
              valueStyle={{ color: '#10B981' }}
            />
          </Card>
        </Col>
        <Col span={4}>
          <Card className="shadow-sm border border-gray-100 rounded-2xl">
            <Statistic
              title="评委"
              value={stats.judge}
              valueStyle={{ color: '#8B5CF6' }}
            />
          </Card>
        </Col>
        <Col span={4}>
          <Card className="shadow-sm border border-gray-100 rounded-2xl">
            <Statistic
              title="管理员"
              value={stats.admin}
              valueStyle={{ color: '#EF4444' }}
            />
          </Card>
        </Col>
        <Col span={4}>
          <Card className="shadow-sm border border-gray-100 rounded-2xl">
            <Statistic
              title="待审核"
              value={stats.pending}
              valueStyle={{ color: '#F59E0B' }}
            />
          </Card>
        </Col>
      </Row>

      <div className="rounded-2xl bg-white p-6 shadow-sm border border-gray-100">
        <div className="flex flex-wrap items-center gap-4 mb-6">
          <Input
            placeholder="搜索用户名、姓名或邮箱"
            prefix={<Search className="h-4 w-4 text-gray-400" />}
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            className="!w-64"
            allowClear
          />
          <Select
            placeholder="角色筛选"
            value={roleFilter}
            onChange={(value) => setRoleFilter(value)}
            className="!w-32"
            allowClear
          >
            <Option value="all">全部角色</Option>
            <Option value="admin">管理员</Option>
            <Option value="buyer">采购方</Option>
            <Option value="supplier">供应商</Option>
            <Option value="judge">评委</Option>
          </Select>
          <Select
            placeholder="状态筛选"
            value={statusFilter}
            onChange={(value) => setStatusFilter(value)}
            className="!w-32"
            allowClear
          >
            <Option value="all">全部状态</Option>
            <Option value="active">正常</Option>
            <Option value="pending">待审核</Option>
            <Option value="inactive">已禁用</Option>
            <Option value="rejected">已驳回</Option>
          </Select>
          <Button
            onClick={() => {
              setSearchText('');
              setRoleFilter('all');
              setStatusFilter('all');
            }}
          >
            重置筛选
          </Button>
        </div>

        <Table
          columns={columns}
          dataSource={filteredUsers}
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
        title="编辑用户"
        open={editModal.open}
        onCancel={() => setEditModal({ open: false, user: null })}
        footer={null}
      >
        <Form form={form} layout="vertical" onFinish={handleEditSubmit}>
          <Form.Item
            name="name"
            label="真实姓名"
            rules={[{ required: true, message: '请输入真实姓名' }]}
          >
            <Input />
          </Form.Item>
          <Form.Item
            name="email"
            label="邮箱"
            rules={[{ required: true, message: '请输入邮箱' }, { type: 'email', message: '请输入有效的邮箱地址' }]}
          >
            <Input />
          </Form.Item>
          <Form.Item
            name="phone"
            label="手机号"
          >
            <Input />
          </Form.Item>
          <Form.Item
            name="company"
            label="公司名称"
          >
            <Input />
          </Form.Item>
          <Form.Item
            name="role"
            label="角色"
            rules={[{ required: true, message: '请选择角色' }]}
          >
            <Select>
              <Option value="admin">管理员</Option>
              <Option value="buyer">采购方</Option>
              <Option value="supplier">供应商</Option>
              <Option value="judge">评委</Option>
            </Select>
          </Form.Item>
          <Form.Item
            name="status"
            label="状态"
            rules={[{ required: true, message: '请选择状态' }]}
          >
            <Select>
              <Option value="active">正常</Option>
              <Option value="inactive">已禁用</Option>
            </Select>
          </Form.Item>
          <div className="flex justify-end gap-3">
            <Button onClick={() => setEditModal({ open: false, user: null })}>取消</Button>
            <Button type="primary" htmlType="submit">保存</Button>
          </div>
        </Form>
      </Modal>

      <Modal
        title="确认删除"
        open={deleteModal.open}
        onOk={handleDelete}
        onCancel={() => setDeleteModal({ open: false, user: null })}
        okText="删除"
        okType="danger"
      >
        <p>确定要删除用户"{deleteModal.user?.name}"吗？此操作不可撤销。</p>
      </Modal>
    </div>
  );
}
