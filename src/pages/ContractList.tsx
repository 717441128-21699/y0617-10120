import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileCheck, Search, Eye, Plus, AlertCircle, CheckCircle2, Clock, DollarSign } from 'lucide-react';
import { Button, Table, Tag, Input, Select, Space, Card, Row, Col, Statistic, Modal, message } from 'antd';
import type { TableProps } from 'antd';
import { useAppStore } from '../store';
import { cn, formatCurrency, formatDate, getStatusColor, getStatusText } from '../utils';
import type { Contract } from '../../shared/types';

const { Option } = Select;

export default function ContractList() {
  const navigate = useNavigate();
  const currentUser = useAppStore((state) => state.currentUser);
  const contracts = useAppStore((state) => state.contracts);
  const updateContract = useAppStore((state) => state.updateContract);
  const addAuditLog = useAppStore((state) => state.addAuditLog);

  const [searchText, setSearchText] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const allContracts = contracts;
  const filteredByUser = currentUser?.role === 'supplier'
    ? allContracts.filter((c) => c.supplierId === currentUser.id)
    : allContracts;

  const filteredContracts = useMemo(() => {
    return filteredByUser.filter((contract) => {
      if (searchText && !contract.projectTitle.toLowerCase().includes(searchText.toLowerCase()) &&
          !contract.supplierName.toLowerCase().includes(searchText.toLowerCase())) {
        return false;
      }
      if (statusFilter !== 'all' && contract.status !== statusFilter) {
        return false;
      }
      return true;
    });
  }, [filteredByUser, searchText, statusFilter]);

  const stats = useMemo(() => {
    const total = filteredByUser.length;
    const executing = filteredByUser.filter((c) => c.status === 'executing').length;
    const pending = filteredByUser.filter((c) => c.status === 'pending').length;
    const completed = filteredByUser.filter((c) => c.status === 'completed').length;
    const totalAmount = filteredByUser.reduce((sum, c) => sum + c.amount, 0);
    const paidAmount = filteredByUser.reduce((sum, c) => {
      return sum + c.payments.filter((p) => p.status === 'paid').reduce((s, p) => s + p.amount, 0);
    }, 0);

    return { total, executing, pending, completed, totalAmount, paidAmount };
  }, [filteredByUser]);

  const handleSignContract = (contract: Contract) => {
    Modal.confirm({
      title: '确认签订合同',
      content: `确定签订与"${contract.supplierName}"关于"${contract.projectTitle}"的合同吗？`,
      onOk: async () => {
        await updateContract(contract.id, { status: 'executing', signedAt: new Date().toISOString() });
        addAuditLog({
          action: 'sign_contract',
          module: 'contract',
          targetId: contract.id,
          targetType: 'CONTRACT',
          details: `签订合同：${contract.projectTitle} - ${contract.supplierName}，金额 ${formatCurrency(contract.amount)}`,
        });
        message.success('合同签订成功，已进入执行阶段');
      },
    });
  };

  const handleCompleteContract = (contract: Contract) => {
    Modal.confirm({
      title: '确认完成合同',
      content: `确定完成与"${contract.supplierName}"关于"${contract.projectTitle}"的合同吗？`,
      onOk: async () => {
        await updateContract(contract.id, { status: 'completed', completedAt: new Date().toISOString() });
        addAuditLog({
          action: 'complete_contract',
          module: 'contract',
          targetId: contract.id,
          targetType: 'CONTRACT',
          details: `完成合同：${contract.projectTitle} - ${contract.supplierName}`,
        });
        message.success('合同已完成');
      },
    });
  };

  const columns: TableProps<Contract>['columns'] = [
    {
      title: '项目名称',
      dataIndex: 'projectTitle',
      key: 'projectTitle',
      render: (text: string, record) => (
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-50">
            <FileCheck className="h-5 w-5 text-purple-500" />
          </div>
          <div>
            <p className="font-medium text-gray-900">{text}</p>
            <p className="text-xs text-gray-500">合同编号：{record.code}</p>
          </div>
        </div>
      ),
    },
    {
      title: '供应商',
      dataIndex: 'supplierName',
      key: 'supplierName',
    },
    {
      title: '合同金额',
      dataIndex: 'amount',
      key: 'amount',
      render: (amount: number) => (
        <span className="font-semibold text-blue-600">{formatCurrency(amount)}</span>
      ),
    },
    {
      title: '已支付',
      key: 'paid',
      render: (_, record) => {
        const paid = record.payments.filter((p) => p.status === 'paid').reduce((s, p) => s + p.amount, 0);
        const percentage = record.amount > 0 ? Math.round((paid / record.amount) * 100) : 0;
        return (
          <div>
            <p className="font-medium text-green-600">{formatCurrency(paid)}</p>
            <div className="w-full bg-gray-200 rounded-full h-1.5 mt-1">
              <div
                className="bg-green-500 h-1.5 rounded-full transition-all"
                style={{ width: `${percentage}%` }}
              />
            </div>
          </div>
        );
      },
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => (
        <span className={cn('px-2.5 py-1 rounded-full text-xs font-medium',
          status === 'pending' ? 'bg-orange-100 text-orange-700' :
          status === 'executing' ? 'bg-blue-100 text-blue-700' :
          status === 'completed' ? 'bg-green-100 text-green-700' :
          'bg-gray-100 text-gray-700'
        )}>
          {status === 'pending' ? '待签订' :
           status === 'executing' ? '执行中' :
           status === 'completed' ? '已完成' : status}
        </span>
      ),
    },
    {
      title: '签订时间',
      dataIndex: 'signedAt',
      key: 'signedAt',
      render: (date: string) => date ? formatDate(date, 'YYYY-MM-DD') : '-',
    },
    {
      title: '操作',
      key: 'actions',
      render: (_, record) => (
        <Space>
          <Button
            type="link"
            icon={<Eye className="h-4 w-4" />}
            onClick={() => navigate(`/contracts/${record.id}`)}
          >
            详情
          </Button>
          {record.status === 'pending' && (currentUser?.role === 'buyer' || currentUser?.role === 'admin') && (
            <Button
              type="primary"
              size="small"
              onClick={() => handleSignContract(record)}
            >
              签订
            </Button>
          )}
          {record.status === 'executing' && (currentUser?.role === 'buyer' || currentUser?.role === 'admin') && (
            <Button
              type="primary"
              size="small"
              onClick={() => handleCompleteContract(record)}
            >
              完成
            </Button>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">合同管理</h1>
        <p className="mt-1 text-gray-500">
          查看和管理所有合同
        </p>
      </div>

      <Row gutter={16}>
        <Col span={6}>
          <Card className="shadow-sm border border-gray-100 rounded-2xl">
            <Statistic
              title="合同总数"
              value={stats.total}
              prefix={<FileCheck className="h-5 w-5 text-purple-500" />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card className="shadow-sm border border-gray-100 rounded-2xl">
            <Statistic
              title="执行中"
              value={stats.executing}
              valueStyle={{ color: '#3B82F6' }}
              prefix={<Clock className="h-5 w-5" />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card className="shadow-sm border border-gray-100 rounded-2xl">
            <Statistic
              title="已完成"
              value={stats.completed}
              valueStyle={{ color: '#10B981' }}
              prefix={<CheckCircle2 className="h-5 w-5" />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card className="shadow-sm border border-gray-100 rounded-2xl">
            <Statistic
              title="已支付金额"
              value={stats.paidAmount}
              precision={2}
              formatter={(value) => formatCurrency(value as number)}
              valueStyle={{ color: '#10B981' }}
              prefix={<DollarSign className="h-5 w-5" />}
            />
          </Card>
        </Col>
      </Row>

      <div className="rounded-2xl bg-white p-6 shadow-sm border border-gray-100">
        <div className="flex flex-wrap items-center gap-4 mb-6">
          <Input
            placeholder="搜索项目名称或供应商"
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
            <Option value="pending">待签订</Option>
            <Option value="executing">执行中</Option>
            <Option value="completed">已完成</Option>
          </Select>
          <Button
            onClick={() => {
              setSearchText('');
              setStatusFilter('all');
            }}
          >
            重置筛选
          </Button>
        </div>

        <Table
          columns={columns}
          dataSource={filteredContracts}
          rowKey="id"
          pagination={{
            pageSize: 10,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total) => `共 ${total} 条`,
          }}
        />
      </div>
    </div>
  );
}
