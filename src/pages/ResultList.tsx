import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Award, FileText, Eye, Trophy, Medal, AlertCircle, CheckCircle2 } from 'lucide-react';
import { Button, Table, Tag, Input, Select, Space, Card, Row, Col, Statistic } from 'antd';
import type { TableProps } from 'antd';
import { useAppStore } from '../store';
import { cn, formatCurrency, formatDate, getStatusColor, getStatusText } from '../utils';
import type { Project } from '../../shared/types';

const { Option } = Select;

export default function ResultList() {
  const navigate = useNavigate();
  const currentUser = useAppStore((state) => state.currentUser);
  const getProjects = useAppStore((state) => state.getProjects);
  const getScoreSummary = useAppStore((state) => state.getScoreSummary);

  const [searchText, setSearchText] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('all');

  const allProjects = getProjects();
  const resultProjects = allProjects.filter((p) => ['result', 'contract', 'completed'].includes(p.status));

  const filteredProjects = useMemo(() => {
    return resultProjects.filter((project) => {
      if (searchText && !project.title.toLowerCase().includes(searchText.toLowerCase())) {
        return false;
      }
      if (typeFilter !== 'all' && project.type !== typeFilter) {
        return false;
      }
      return true;
    });
  }, [resultProjects, searchText, typeFilter]);

  const stats = useMemo(() => {
    const total = resultProjects.length;
    const publicCount = resultProjects.filter((p) => p.type === 'public').length;
    const invitedCount = resultProjects.filter((p) => p.type === 'invited').length;
    const singleCount = resultProjects.filter((p) => p.type === 'single_source').length;
    const totalAmount = resultProjects.reduce((sum, p) => {
      const summary = getScoreSummary(p.id);
      const winner = summary[0];
      return sum + (winner?.bidAmount || 0);
    }, 0);

    return { total, publicCount, invitedCount, singleCount, totalAmount };
  }, [resultProjects, getScoreSummary]);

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
            <Trophy className={cn(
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
      render: (type: string) => (
        <Tag color={type === 'public' ? 'blue' : type === 'invited' ? 'purple' : 'gold'}>
          {getStatusText(type as any)}
        </Tag>
      ),
    },
    {
      title: '中标供应商',
      key: 'winner',
      render: (_, record) => {
        const summary = getScoreSummary(record.id);
        const winner = summary[0];
        return winner ? (
          <div className="flex items-center gap-2">
            <Award className="h-4 w-4 text-amber-500" />
            <span className="font-medium">{winner.supplierName}</span>
          </div>
        ) : '-';
      },
    },
    {
      title: '中标金额',
      key: 'amount',
      render: (_, record) => {
        const summary = getScoreSummary(record.id);
        const winner = summary[0];
        return winner ? (
          <span className="font-semibold text-green-600">{formatCurrency(winner.bidAmount)}</span>
        ) : '-';
      },
    },
    {
      title: '节约金额',
      key: 'savings',
      render: (_, record) => {
        const summary = getScoreSummary(record.id);
        const winner = summary[0];
        if (!winner) return '-';
        const savings = record.budget - winner.bidAmount;
        return (
          <span className={cn(
            'font-medium',
            savings > 0 ? 'text-green-600' : 'text-red-500'
          )}>
            {savings > 0 ? '+' : ''}{formatCurrency(savings)}
          </span>
        );
      },
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => (
        <span className={cn('px-2.5 py-1 rounded-full text-xs font-medium',
          getStatusColor(status as any)
        )}>
          {getStatusText(status as any)}
        </span>
      ),
    },
    {
      title: '操作',
      key: 'actions',
      render: (_, record) => (
        <Space>
          <Button
            type="link"
            icon={<Eye className="h-4 w-4" />}
            onClick={() => navigate(`/projects/${record.id}`)}
          >
            详情
          </Button>
        </Space>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">评标结果</h1>
        <p className="mt-1 text-gray-500">
          查看已完成评标项目的中标结果
        </p>
      </div>

      <Row gutter={16}>
        <Col span={6}>
          <Card className="shadow-sm border border-gray-100 rounded-2xl">
            <Statistic
              title="已完成项目"
              value={stats.total}
              prefix={<Trophy className="h-5 w-5 text-amber-500" />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card className="shadow-sm border border-gray-100 rounded-2xl">
            <Statistic
              title="公开招标"
              value={stats.publicCount}
              valueStyle={{ color: '#3B82F6' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card className="shadow-sm border border-gray-100 rounded-2xl">
            <Statistic
              title="邀请招标"
              value={stats.invitedCount}
              valueStyle={{ color: '#8B5CF6' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card className="shadow-sm border border-gray-100 rounded-2xl">
            <Statistic
              title="总中标金额"
              value={stats.totalAmount}
              precision={2}
              formatter={(value) => formatCurrency(value as number)}
              valueStyle={{ color: '#10B981' }}
            />
          </Card>
        </Col>
      </Row>

      <div className="rounded-2xl bg-white p-6 shadow-sm border border-gray-100">
        <div className="flex flex-wrap items-center gap-4 mb-6">
          <Input
            placeholder="搜索项目名称"
            prefix={<FileText className="h-4 w-4 text-gray-400" />}
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            className="!w-64"
            allowClear
          />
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
          <Button
            onClick={() => {
              setSearchText('');
              setTypeFilter('all');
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
    </div>
  );
}
