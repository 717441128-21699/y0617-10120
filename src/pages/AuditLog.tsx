import { useState, useMemo } from 'react';
import { Search, FileText, User, Calendar, Shield, Download, Filter } from 'lucide-react';
import { Button, Table, Input, Select, DatePicker, Space, Card, Tag, Row, Col, Statistic, message } from 'antd';
import type { TableProps } from 'antd';
import dayjs from 'dayjs';
import { useAppStore } from '../store';
import { cn, formatDate } from '../utils';
import type { AuditLog } from '../../shared/types';

const { RangePicker } = DatePicker;
const { Option } = Select;

const moduleColors: Record<string, string> = {
  project: 'blue',
  bid: 'green',
  evaluation: 'purple',
  contract: 'orange',
  user: 'red',
  system: 'gray',
};

const actionLabels: Record<string, string> = {
  create_project: '创建项目',
  update_project: '更新项目',
  delete_project: '删除项目',
  publish_project: '发布项目',
  close_bidding: '截标',
  start_evaluation: '启动评标',
  complete_evaluation: '完成评标',
  publish_result: '发布结果',
  submit_bid: '提交投标',
  view_bid_content: '查看投标',
  submit_score: '提交评分',
  create_contract: '创建合同',
  sign_contract: '签订合同',
  complete_contract: '完成合同',
  add_milestone: '添加里程碑',
  complete_milestone: '完成里程碑',
  add_payment: '添加付款',
  complete_payment: '完成付款',
  login: '登录',
  logout: '登出',
  register: '注册',
};

export default function AuditLogPage() {
  const getAuditLogs = useAppStore((state) => state.getAuditLogs);
  const getUsers = useAppStore((state) => state.getUsers);

  const [searchText, setSearchText] = useState('');
  const [moduleFilter, setModuleFilter] = useState<string>('all');
  const [actionFilter, setActionFilter] = useState<string>('all');
  const [userFilter, setUserFilter] = useState<string>('all');
  const [dateRange, setDateRange] = useState<[dayjs.Dayjs | null, dayjs.Dayjs | null] | null>(null);

  const logs = getAuditLogs();
  const users = getUsers();

  const filteredLogs = useMemo(() => {
    return logs.filter((log) => {
      if (searchText && !log.details.toLowerCase().includes(searchText.toLowerCase())) {
        return false;
      }
      if (moduleFilter !== 'all' && log.module !== moduleFilter) {
        return false;
      }
      if (actionFilter !== 'all' && log.action !== actionFilter) {
        return false;
      }
      if (userFilter !== 'all' && log.userId.toString() !== userFilter) {
        return false;
      }
      if (dateRange && dateRange[0] && dateRange[1]) {
        const logDate = new Date(log.createdAt);
        if (logDate < dateRange[0].toDate() || logDate > dateRange[1].toDate()) {
          return false;
        }
      }
      return true;
    });
  }, [logs, searchText, moduleFilter, actionFilter, userFilter, dateRange]);

  const stats = useMemo(() => {
    const today = new Date();
    const todayLogs = logs.filter((l) => {
      const logDate = new Date(l.createdAt);
      return logDate.toDateString() === today.toDateString();
    });

    return {
      total: logs.length,
      today: todayLogs.length,
      project: logs.filter((l) => l.module === 'project').length,
      bid: logs.filter((l) => l.module === 'bid').length,
      evaluation: logs.filter((l) => l.module === 'evaluation').length,
      contract: logs.filter((l) => l.module === 'contract').length,
    };
  }, [logs]);

  const columns: TableProps<AuditLog>['columns'] = [
    {
      title: '操作时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 180,
      render: (date: string) => (
        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-gray-400" />
          <span>{formatDate(date, 'YYYY-MM-DD HH:mm:ss')}</span>
        </div>
      ),
      sorter: (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
    },
    {
      title: '操作人',
      dataIndex: 'userName',
      key: 'userName',
      width: 120,
      render: (text: string, record) => (
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100">
            <User className="h-4 w-4 text-gray-500" />
          </div>
          <div>
            <p className="text-sm font-medium">{text}</p>
            <p className="text-xs text-gray-400">ID: {record.userId}</p>
          </div>
        </div>
      ),
    },
    {
      title: '模块',
      dataIndex: 'module',
      key: 'module',
      width: 100,
      render: (module: string) => (
        <Tag color={moduleColors[module] || 'default'}>
          {module === 'project' ? '项目' :
           module === 'bid' ? '投标' :
           module === 'evaluation' ? '评标' :
           module === 'contract' ? '合同' :
           module === 'user' ? '用户' :
           module === 'system' ? '系统' : module}
        </Tag>
      ),
    },
    {
      title: '操作',
      dataIndex: 'action',
      key: 'action',
      width: 120,
      render: (action: string) => (
        <span className="font-medium">{actionLabels[action] || action}</span>
      ),
    },
    {
      title: 'IP地址',
      dataIndex: 'ipAddress',
      key: 'ipAddress',
      width: 120,
      render: (ip: string) => <span className="text-gray-500 font-mono text-sm">{ip}</span>,
    },
    {
      title: '操作详情',
      dataIndex: 'details',
      key: 'details',
      render: (details: string) => (
        <div className="max-w-md">
          <p className="text-sm text-gray-700 truncate">{details}</p>
        </div>
      ),
    },
    {
      title: '目标ID',
      dataIndex: 'targetId',
      key: 'targetId',
      width: 100,
      render: (id: string) => <code className="text-xs bg-gray-100 px-2 py-1 rounded">{id}</code>,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">审计日志</h1>
        <p className="mt-1 text-gray-500">
          记录系统所有关键操作，确保招标过程透明可追溯
        </p>
      </div>

      <Row gutter={16}>
        <Col span={4}>
          <Card className="shadow-sm border border-gray-100 rounded-2xl">
            <Statistic
              title="总操作数"
              value={stats.total}
              prefix={<Shield className="h-5 w-5 text-blue-500" />}
            />
          </Card>
        </Col>
        <Col span={4}>
          <Card className="shadow-sm border border-gray-100 rounded-2xl">
            <Statistic
              title="今日操作"
              value={stats.today}
              valueStyle={{ color: '#10B981' }}
            />
          </Card>
        </Col>
        <Col span={4}>
          <Card className="shadow-sm border border-gray-100 rounded-2xl">
            <Statistic
              title="项目相关"
              value={stats.project}
              valueStyle={{ color: '#3B82F6' }}
            />
          </Card>
        </Col>
        <Col span={4}>
          <Card className="shadow-sm border border-gray-100 rounded-2xl">
            <Statistic
              title="投标相关"
              value={stats.bid}
              valueStyle={{ color: '#10B981' }}
            />
          </Card>
        </Col>
        <Col span={4}>
          <Card className="shadow-sm border border-gray-100 rounded-2xl">
            <Statistic
              title="评标相关"
              value={stats.evaluation}
              valueStyle={{ color: '#8B5CF6' }}
            />
          </Card>
        </Col>
        <Col span={4}>
          <Card className="shadow-sm border border-gray-100 rounded-2xl">
            <Statistic
              title="合同相关"
              value={stats.contract}
              valueStyle={{ color: '#F59E0B' }}
            />
          </Card>
        </Col>
      </Row>

      <div className="rounded-2xl bg-white p-6 shadow-sm border border-gray-100">
        <div className="flex flex-wrap items-center gap-4 mb-6">
          <Input
            placeholder="搜索操作详情"
            prefix={<Search className="h-4 w-4 text-gray-400" />}
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            className="!w-64"
            allowClear
          />
          <Select
            placeholder="模块筛选"
            value={moduleFilter}
            onChange={(value) => setModuleFilter(value)}
            className="!w-32"
            allowClear
          >
            <Option value="all">全部模块</Option>
            <Option value="project">项目</Option>
            <Option value="bid">投标</Option>
            <Option value="evaluation">评标</Option>
            <Option value="contract">合同</Option>
            <Option value="user">用户</Option>
            <Option value="system">系统</Option>
          </Select>
          <Select
            placeholder="操作人"
            value={userFilter}
            onChange={(value) => setUserFilter(value)}
            className="!w-40"
            allowClear
          >
            <Option value="all">全部用户</Option>
            {users.map((user) => (
              <Option key={user.id} value={user.id.toString()}>
                {user.name}
              </Option>
            ))}
          </Select>
          <RangePicker
            value={dateRange}
            onChange={(dates) => setDateRange(dates as any)}
            className="!w-64"
          />
          <Button
            onClick={() => {
              setSearchText('');
              setModuleFilter('all');
              setActionFilter('all');
              setUserFilter('all');
              setDateRange(null);
            }}
          >
            重置筛选
          </Button>
          <Button icon={<Download className="h-4 w-4" />} onClick={() => {
            const content = filteredLogs.map((l) =>
              `${formatDate(l.createdAt, 'YYYY-MM-DD HH:mm:ss')},${l.userName},${l.module},${l.action},${l.ipAddress},${l.details},${l.targetId}`
            ).join('\n');
            const blob = new Blob([`时间,操作人,模块,操作,IP,详情,目标ID\n${content}`], { type: 'text/csv' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `audit_log_${formatDate(new Date(), 'YYYYMMDD')}.csv`;
            a.click();
            message.success('导出成功');
          }}>
            导出CSV
          </Button>
        </div>

        <Table
          columns={columns}
          dataSource={filteredLogs}
          rowKey="id"
          pagination={{
            pageSize: 20,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total) => `共 ${total} 条记录`,
          }}
        />
      </div>
    </div>
  );
}
