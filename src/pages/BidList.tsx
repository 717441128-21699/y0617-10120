import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileText, Search, Eye, Lock, Unlock, Award, AlertCircle } from 'lucide-react';
import { Button, Table, Tag, Input, Select, Space, Tooltip, Modal, message } from 'antd';
import type { TableProps } from 'antd';
import { useAppStore } from '../store';
import { cn, formatCurrency, formatDate, getStatusColor, getStatusText, decryptData } from '../utils';
import type { Bid } from '../../shared/types';

const { Option } = Select;

export default function BidList() {
  const navigate = useNavigate();
  const currentUser = useAppStore((state) => state.currentUser);
  const getBids = useAppStore((state) => state.getBids);
  const addAuditLog = useAppStore((state) => state.addAuditLog);

  const [searchText, setSearchText] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedBid, setSelectedBid] = useState<Bid | null>(null);
  const [showDecryptedContent, setShowDecryptedContent] = useState<string | null>(null);

  const allBids = getBids();
  const bids = currentUser?.role === 'supplier'
    ? allBids.filter((b) => b.supplierId === currentUser.id)
    : allBids;

  const filteredBids = useMemo(() => {
    return bids.filter((bid) => {
      if (searchText && !bid.projectTitle.toLowerCase().includes(searchText.toLowerCase()) &&
          !bid.supplierName.toLowerCase().includes(searchText.toLowerCase())) {
        return false;
      }
      if (statusFilter !== 'all' && bid.status !== statusFilter) {
        return false;
      }
      return true;
    });
  }, [bids, searchText, statusFilter]);

  const handleViewDecrypted = (bid: Bid) => {
    if (bid.status === 'submitted' && currentUser?.role !== 'admin' && bid.supplierId !== currentUser?.id) {
      message.error('投标截止前无法查看其他供应商的投标文件内容');
      return;
    }
    try {
      const decrypted = decryptData(bid.encryptedContent, bid.projectId.toString());
      setShowDecryptedContent(decrypted);
      setSelectedBid(bid);
      addAuditLog({
        action: 'view_bid_content',
        module: 'bid',
        targetId: bid.id,
        targetType: 'BID',
        details: `查看投标文件：${bid.projectTitle} - ${bid.supplierName}`,
      });
    } catch (e) {
      message.error('解密失败');
    }
  };

  const columns: TableProps<Bid>['columns'] = [
    {
      title: '项目名称',
      dataIndex: 'projectTitle',
      key: 'projectTitle',
      render: (text: string, record) => (
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50">
            <FileText className="h-5 w-5 text-blue-500" />
          </div>
          <div>
            <p className="font-medium text-gray-900">{text}</p>
            <p className="text-xs text-gray-500">投标编号：{record.code}</p>
          </div>
        </div>
      ),
    },
    {
      title: '供应商',
      dataIndex: 'supplierName',
      key: 'supplierName',
      hidden: currentUser?.role === 'supplier',
    },
    {
      title: '投标价格',
      dataIndex: 'price',
      key: 'price',
      render: (price: number) => (
        <span className="font-semibold text-blue-600">{formatCurrency(price)}</span>
      ),
    },
    {
      title: '交货期',
      dataIndex: 'deliveryTime',
      key: 'deliveryTime',
      render: (days: number) => `${days} 天`,
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => (
        <span className={cn('px-2.5 py-1 rounded-full text-xs font-medium',
          status === 'submitted' ? 'bg-blue-100 text-blue-700' :
          status === 'unlocked' ? 'bg-green-100 text-green-700' :
          'bg-gray-100 text-gray-700'
        )}>
          {status === 'submitted' ? '已加密' : status === 'unlocked' ? '已解锁' : status}
        </span>
      ),
    },
    {
      title: '排名',
      dataIndex: 'rank',
      key: 'rank',
      render: (rank: number) => {
        if (!rank) return <Tag color="default">未评定</Tag>;
        if (rank === 1) return (
          <span className="flex items-center gap-1 text-amber-600 font-medium">
            <Award className="h-4 w-4" /> 第1名
          </span>
        );
        return <Tag>第{rank}名</Tag>;
      },
    },
    {
      title: '提交时间',
      dataIndex: 'submittedAt',
      key: 'submittedAt',
      render: (date: string) => formatDate(date, 'YYYY-MM-DD HH:mm'),
    },
    {
      title: '操作',
      key: 'actions',
      render: (_, record) => (
        <Space>
          <Tooltip title="查看项目详情">
            <Button
              type="link"
              icon={<Eye className="h-4 w-4" />}
              onClick={() => navigate(`/projects/${record.projectId}`)}
            />
          </Tooltip>
          <Tooltip title={record.status === 'submitted' && currentUser?.role !== 'admin' && record.supplierId !== currentUser?.id ? '截止后可查看' : '查看标书'}>
            <Button
              type="link"
              icon={record.status === 'submitted' && currentUser?.role !== 'admin' && record.supplierId !== currentUser?.id ? <Lock className="h-4 w-4" /> : <Unlock className="h-4 w-4" />}
              onClick={() => handleViewDecrypted(record)}
            />
          </Tooltip>
        </Space>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">投标管理</h1>
        <p className="mt-1 text-gray-500">
          共 {filteredBids.length} 条投标记录
        </p>
      </div>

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
            <Option value="submitted">已加密</Option>
            <Option value="unlocked">已解锁</Option>
            <Option value="evaluated">已评分</Option>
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
          dataSource={filteredBids}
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
        title={selectedBid ? `投标文件 - ${selectedBid.supplierName}` : '投标文件'}
        open={!!showDecryptedContent}
        onCancel={() => {
          setShowDecryptedContent(null);
          setSelectedBid(null);
        }}
        footer={null}
        width={800}
      >
        <div className="max-h-96 overflow-y-auto">
          <pre className="whitespace-pre-wrap bg-gray-50 p-4 rounded-xl text-sm font-mono">
            {showDecryptedContent}
          </pre>
        </div>
      </Modal>
    </div>
  );
}
