import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  FileText,
  Calendar,
  DollarSign,
  Clock,
  Users,
  Lock,
  Unlock,
  Download,
  Edit2,
  Send,
  Eye,
  Shield,
  CheckCircle2,
  AlertCircle,
  Award,
  FileCheck,
  Plus,
  MoreVertical,
} from 'lucide-react';
import { Button, Tag, Descriptions, Tabs, Table, Modal, message, Space, Tooltip, Divider } from 'antd';
import type { TableProps, TabsProps } from 'antd';
import { useAppStore } from '../store';
import { cn, formatCurrency, formatDate, getStatusColor, getStatusText, calculateCountdown, decryptData } from '../utils';
import type { Project, Bid, Score, Judge } from '../../shared/types';

export default function ProjectDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const currentUser = useAppStore((state) => state.currentUser);
  const getProjectById = useAppStore((state) => state.getProjectById);
  const getBids = useAppStore((state) => state.getBids);
  const getScoreSummary = useAppStore((state) => state.getScoreSummary);
  const addAuditLog = useAppStore((state) => state.addAuditLog);
  const publishProject = useAppStore((state) => state.publishProject);
  const closeBidding = useAppStore((state) => state.closeBidding);
  const startEvaluation = useAppStore((state) => state.startEvaluation);
  const completeEvaluation = useAppStore((state) => state.completeEvaluation);
  const publishResult = useAppStore((state) => state.publishResult);
  const createContract = useAppStore((state) => state.createContract);

  const [project, setProject] = useState<Project | null>(null);
  const [bids, setBids] = useState<Bid[]>([]);
  const [scoreSummary, setScoreSummary] = useState<any[]>([]);
  const [selectedBid, setSelectedBid] = useState<Bid | null>(null);
  const [showDecryptedContent, setShowDecryptedContent] = useState<string | null>(null);

  useEffect(() => {
    if (id) {
      const proj = getProjectById(parseInt(id));
      setProject(proj || null);
      setBids(getBids({ projectId: parseInt(id) }));
      setScoreSummary(getScoreSummary(parseInt(id)));
    }
  }, [id, getProjectById, getBids, getScoreSummary]);

  if (!project) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <AlertCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-500">项目不存在</p>
          <Button onClick={() => navigate('/projects')} className="mt-4">
            返回列表
          </Button>
        </div>
      </div>
    );
  }

  const isBuyer = currentUser?.role === 'buyer' && project.createdBy === currentUser.id;
  const isJudge = currentUser?.role === 'judge';
  const isSupplier = currentUser?.role === 'supplier';
  const isAdmin = currentUser?.role === 'admin';

  const canPublish = project.status === 'draft' && (isBuyer || isAdmin);
  const canCloseBidding = project.status === 'bidding' && (isBuyer || isAdmin);
  const canStartEvaluation = project.status === 'closed' && (isBuyer || isAdmin);
  const canCompleteEvaluation = project.status === 'evaluating' && (isBuyer || isAdmin);
  const canPublishResult = project.status === 'evaluating' && scoreSummary.length > 0 && (isBuyer || isAdmin);
  const canCreateContract = project.status === 'result' && (isBuyer || isAdmin);
  const canSubmitBid = project.status === 'bidding' && isSupplier;

  const handlePublish = () => {
    Modal.confirm({
      title: '确认发布',
      content: `确定要发布项目"${project.title}"吗？发布后将进入投标阶段。`,
      onOk: async () => {
        await publishProject(project.id);
        addAuditLog({
          action: 'publish_project',
          module: 'project',
          targetId: project.id,
          targetType: 'PROJECT',
          details: `发布项目"${project.title}"，进入投标阶段`,
        });
        message.success('发布成功');
        setProject(getProjectById(project.id) || null);
      },
    });
  };

  const handleCloseBidding = () => {
    Modal.confirm({
      title: '确认截标',
      content: `确定要对项目"${project.title}"进行截标吗？截标后将解锁所有投标文件。`,
      okType: 'danger',
      onOk: async () => {
        await closeBidding(project.id);
        addAuditLog({
          action: 'close_bidding',
          module: 'project',
          targetId: project.id,
          targetType: 'PROJECT',
          details: `项目"${project.title}"截标，解锁所有投标文件`,
        });
        message.success('截标成功');
        setProject(getProjectById(project.id) || null);
        setBids(getBids({ projectId: project.id }));
      },
    });
  };

  const handleStartEvaluation = () => {
    Modal.confirm({
      title: '启动评标',
      content: `确定要启动项目"${project.title}"的评标工作吗？评委将可以开始打分。`,
      onOk: async () => {
        await startEvaluation(project.id);
        addAuditLog({
          action: 'start_evaluation',
          module: 'project',
          targetId: project.id,
          targetType: 'PROJECT',
          details: `启动项目"${project.title}"的评标工作`,
        });
        message.success('已启动评标');
        setProject(getProjectById(project.id) || null);
      },
    });
  };

  const handleCompleteEvaluation = () => {
    Modal.confirm({
      title: '完成评标',
      content: `确定要完成项目"${project.title}"的评标工作吗？`,
      onOk: async () => {
        await completeEvaluation(project.id);
        addAuditLog({
          action: 'complete_evaluation',
          module: 'project',
          targetId: project.id,
          targetType: 'PROJECT',
          details: `完成项目"${project.title}"的评标工作`,
        });
        message.success('评标完成');
        setProject(getProjectById(project.id) || null);
        setScoreSummary(getScoreSummary(project.id));
      },
    });
  };

  const handlePublishResult = () => {
    const winnerSummary = scoreSummary.find((s) => s.rank === 1);
    if (!winnerSummary) {
      message.error('未找到中标供应商，请先完成评分');
      return;
    }
    const winningBid = bids.find((b) => b.id === winnerSummary.bidId);
    if (!winningBid) {
      message.error('未找到中标投标');
      return;
    }
    Modal.confirm({
      title: '发布结果',
      content: `确定要发布项目"${project.title}"的中标结果吗？中标单位：${winnerSummary.supplierName}，中标金额：${formatCurrency(winnerSummary.price)}。发布后将通知所有投标人。`,
      onOk: async () => {
        await publishResult(project.id, winningBid.id);
        addAuditLog({
          action: 'publish_result',
          module: 'project',
          targetId: project.id,
          targetType: 'PROJECT',
          details: `发布项目"${project.title}"的中标结果，中标单位：${winnerSummary.supplierName}`,
        });
        message.success('结果已发布');
        setProject(getProjectById(project.id) || null);
        setBids(getBids({ projectId: project.id }));
        setScoreSummary(getScoreSummary(project.id));
      },
    });
  };

  const handleCreateContract = () => {
    const winnerSummary = scoreSummary.find((s) => s.rank === 1);
    if (!winnerSummary) {
      message.error('未找到中标供应商，请先完成评分并发布结果');
      return;
    }
    Modal.confirm({
      title: '创建合同',
      content: `确定为中标供应商"${winnerSummary.supplierName}"创建合同吗？合同金额：${formatCurrency(winnerSummary.price)}`,
      onOk: async () => {
        await createContract({
          projectId: project.id,
          projectTitle: project.title,
          supplierId: bids.find((b) => b.id === winnerSummary.bidId)?.supplierId || 0,
          supplierName: winnerSummary.supplierName,
          amount: winnerSummary.price,
          status: 'pending',
          milestones: [],
          payments: [],
          startDate: new Date().toISOString(),
          endDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
        });
        addAuditLog({
          action: 'create_contract',
          module: 'contract',
          targetId: project.id,
          targetType: 'PROJECT',
          details: `为项目"${project.title}"创建合同，供应商：${winnerSummary.supplierName}，金额：${formatCurrency(winnerSummary.price)}`,
        });
        message.success('合同已创建');
        setProject(getProjectById(project.id) || null);
        navigate('/contracts');
      },
    });
  };

  const handleViewDecrypted = (bid: Bid) => {
    if (project.status === 'bidding' && !isAdmin) {
      message.error('投标截止前无法查看投标文件内容');
      return;
    }
    try {
      const decrypted = decryptData(bid.encryptedContent, project.id.toString());
      setShowDecryptedContent(decrypted);
      setSelectedBid(bid);
      addAuditLog({
        action: 'view_bid_content',
        module: 'bid',
        targetId: bid.id,
        targetType: 'BID',
        details: `查看投标文件：${project.title} - ${bid.supplierName}`,
      });
    } catch (e) {
      message.error('解密失败');
    }
  };

  const bidColumns: TableProps<Bid>['columns'] = [
    {
      title: '供应商',
      dataIndex: 'supplierName',
      key: 'supplierName',
      render: (text: string) => (
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-gray-400" />
          <span className="font-medium">{text}</span>
        </div>
      ),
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
      title: '提交时间',
      dataIndex: 'submittedAt',
      key: 'submittedAt',
      render: (date: string) => formatDate(date, 'YYYY-MM-DD HH:mm:ss'),
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => (
        <Tag color={status === 'submitted' ? 'blue' : status === 'unlocked' ? 'green' : 'default'}>
          {status === 'submitted' ? '已加密' : status === 'unlocked' ? '已解锁' : status}
        </Tag>
      ),
    },
    {
      title: '排名',
      dataIndex: 'rank',
      key: 'rank',
      render: (_, record) => {
        const summary = scoreSummary.find((s) => s.bidId === record.id);
        const rank = summary?.rank;
        if (!rank) return '-';
        if (rank === 1) return <span className="flex items-center gap-1 text-amber-600"><Award className="h-4 w-4" /> 第1名</span>;
        return `第${rank}名`;
      },
    },
    {
      title: '操作',
      key: 'actions',
      render: (_, record) => (
        <Space>
          <Tooltip title={project.status === 'bidding' && !isAdmin ? '截止后可查看' : '查看标书'}>
            <Button
              type="link"
              icon={project.status === 'bidding' && !isAdmin ? <Lock className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              onClick={() => handleViewDecrypted(record)}
            >
              标书
            </Button>
          </Tooltip>
          {project.status === 'evaluating' && isJudge && (
            <Button
              type="primary"
              size="small"
              onClick={() => navigate(`/evaluation/${project.id}/bid/${record.id}`)}
            >
              评分
            </Button>
          )}
        </Space>
      ),
    },
  ];

  const scoreColumns: TableProps<any>['columns'] = [
    {
      title: '排名',
      key: 'rank',
      width: 60,
      render: (_, __, index) => (
        <div className="flex items-center justify-center">
          {index === 0 ? <Award className="h-5 w-5 text-amber-500" /> : <span className="text-gray-500">{index + 1}</span>}
        </div>
      ),
    },
    {
      title: '供应商',
      dataIndex: 'supplierName',
      key: 'supplierName',
    },
    {
      title: '技术分 (40%)',
      dataIndex: 'technicalScore',
      key: 'technicalScore',
      render: (score: number) => score?.toFixed(2) || '-',
    },
    {
      title: '商务分 (30%)',
      dataIndex: 'businessScore',
      key: 'businessScore',
      render: (score: number) => score?.toFixed(2) || '-',
    },
    {
      title: '价格分 (30%)',
      dataIndex: 'priceScore',
      key: 'priceScore',
      render: (score: number) => score?.toFixed(2) || '-',
    },
    {
      title: '总分',
      dataIndex: 'totalScore',
      key: 'totalScore',
      render: (score: number) => (
        <span className="font-bold text-blue-600">{score?.toFixed(2) || '-'}</span>
      ),
    },
    {
      title: '结果',
      key: 'result',
      render: (_, record, index) => (
        <Tag color={index === 0 ? 'green' : 'default'}>
          {index === 0 ? '中标' : '未中标'}
        </Tag>
      ),
    },
  ];

  const tabItems: TabsProps['items'] = [
    {
      key: 'info',
      label: '项目信息',
      children: (
        <div className="space-y-6">
          <Descriptions bordered column={2}>
            <Descriptions.Item label="项目编号">{project.code}</Descriptions.Item>
            <Descriptions.Item label="采购方式">
              <Tag color={project.type === 'public' ? 'blue' : project.type === 'invited' ? 'purple' : 'gold'}>
                {getStatusText(project.type)}
              </Tag>
            </Descriptions.Item>
            <Descriptions.Item label="项目状态">
              <span className={cn('px-2.5 py-1 rounded-full text-xs font-medium', getStatusColor(project.status))}>
                {getStatusText(project.status)}
              </span>
            </Descriptions.Item>
            <Descriptions.Item label="项目预算">{formatCurrency(project.budget)}</Descriptions.Item>
            <Descriptions.Item label="投标截止时间" span={2}>
              {formatDate(project.bidDeadline, 'YYYY年MM月DD日 HH:mm:ss')}
              {project.status === 'bidding' && (
                <span className="ml-2 text-orange-600">
                  (还剩 {calculateCountdown(project.bidDeadline)})
                </span>
              )}
            </Descriptions.Item>
            <Descriptions.Item label="保证金要求">{formatCurrency(project.depositRequirement)}</Descriptions.Item>
            <Descriptions.Item label="创建时间">{formatDate(project.createdAt, 'YYYY年MM月DD日 HH:mm')}</Descriptions.Item>
            <Descriptions.Item label="项目需求" span={2}>
              <div className="whitespace-pre-wrap">{project.requirements}</div>
            </Descriptions.Item>
          </Descriptions>

          <div className="rounded-2xl bg-white p-6 shadow-sm border border-gray-100">
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <Shield className="h-5 w-5 text-blue-500" />
              评分标准
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {project.scoringCriteria?.map((criterion, index) => (
                <div key={index} className="p-4 rounded-xl border border-gray-100 bg-gray-50">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-medium">{criterion.name}</span>
                    <Tag color="blue">{criterion.weight * 100}%</Tag>
                  </div>
                  <p className="text-sm text-gray-500">{criterion.description}</p>
                  <p className="text-xs text-gray-400 mt-2">满分：{criterion.maxScore}分</p>
                </div>
              ))}
            </div>
          </div>

          {project.type !== 'public' && project.invitedSuppliers && project.invitedSuppliers.length > 0 && (
            <div className="rounded-2xl bg-white p-6 shadow-sm border border-gray-100">
              <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <Users className="h-5 w-5 text-purple-500" />
                受邀供应商
              </h3>
              <div className="flex flex-wrap gap-2">
                {project.invitedSuppliers.map((supplierId, index) => (
                  <Tag key={index} color="purple">
                    供应商 ID: {supplierId}
                  </Tag>
                ))}
              </div>
            </div>
          )}

          <div className="rounded-2xl bg-white p-6 shadow-sm border border-gray-100">
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <Award className="h-5 w-5 text-amber-500" />
              流程进度
            </h3>
            <div className="flex items-center gap-2">
              {['draft', 'published', 'bidding', 'closed', 'evaluating', 'result', 'contract', 'completed'].map((status, index) => {
                const statusOrder = ['draft', 'published', 'bidding', 'closed', 'evaluating', 'result', 'contract', 'completed'];
                const currentIndex = statusOrder.indexOf(project.status);
                const thisIndex = statusOrder.indexOf(status);
                const isActive = thisIndex <= currentIndex;
                const isCurrent = status === project.status;

                return (
                  <div key={status} className="flex items-center">
                    <div className={cn(
                      'flex items-center gap-2 px-3 py-1.5 rounded-lg',
                      isCurrent ? 'bg-blue-100 text-blue-700' :
                      isActive ? 'bg-green-50 text-green-700' :
                      'bg-gray-100 text-gray-400'
                    )}>
                      {isActive ? <CheckCircle2 className="h-4 w-4" /> : <Clock className="h-4 w-4" />}
                      <span className="text-xs font-medium">{getStatusText(status as any)}</span>
                    </div>
                    {index < 7 && (
                      <div className={cn(
                        'w-8 h-0.5 mx-1',
                        thisIndex < currentIndex ? 'bg-green-500' : 'bg-gray-200'
                      )} />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ),
    },
    {
      key: 'bids',
      label: `投标文件 (${bids.length})`,
      children: (
        <div>
          {bids.length === 0 ? (
            <div className="text-center py-12">
              <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500">暂无投标文件</p>
              {canSubmitBid && (
                <Button
                  type="primary"
                  icon={<Send className="h-4 w-4" />}
                  onClick={() => navigate(`/projects/${project.id}/bid`)}
                  className="mt-4"
                >
                  提交投标
                </Button>
              )}
            </div>
          ) : (
            <>
              {canSubmitBid && !bids.some((b) => b.supplierId === currentUser?.id) && (
                <div className="mb-4">
                  <Button
                    type="primary"
                    icon={<Send className="h-4 w-4" />}
                    onClick={() => navigate(`/projects/${project.id}/bid`)}
                  >
                    提交投标
                  </Button>
                </div>
              )}
              <Table
                columns={bidColumns}
                dataSource={bids}
                rowKey="id"
                pagination={false}
              />
            </>
          )}
        </div>
      ),
    },
    {
      key: 'scores',
      label: '评分结果',
      children: project.status === 'draft' || project.status === 'published' || project.status === 'bidding' || project.status === 'closed' ? (
        <div className="text-center py-12">
          <Lock className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-500">评标阶段后方可查看评分结果</p>
        </div>
      ) : scoreSummary.length === 0 ? (
        <div className="text-center py-12">
          <AlertCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-500">暂无评分结果</p>
        </div>
      ) : (
        <Table
          columns={scoreColumns}
          dataSource={scoreSummary}
          rowKey="bidId"
          pagination={false}
        />
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            type="text"
            icon={<ArrowLeft className="h-5 w-5" />}
            onClick={() => navigate('/projects')}
          >
            返回
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{project.title}</h1>
            <p className="text-sm text-gray-500 mt-1">{project.description}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {canPublish && (
            <Button type="primary" onClick={handlePublish}>
              发布招标
            </Button>
          )}
          {canCloseBidding && (
            <Button type="primary" danger onClick={handleCloseBidding}>
              <Unlock className="h-4 w-4 mr-1" />
              截标
            </Button>
          )}
          {canStartEvaluation && (
            <Button type="primary" onClick={handleStartEvaluation}>
              启动评标
            </Button>
          )}
          {canCompleteEvaluation && (
            <Button type="primary" onClick={handleCompleteEvaluation}>
              完成评标
            </Button>
          )}
          {canPublishResult && (
            <Button type="primary" onClick={handlePublishResult}>
              发布结果
            </Button>
          )}
          {canCreateContract && (
            <Button type="primary" onClick={handleCreateContract}>
              <FileCheck className="h-4 w-4 mr-1" />
              创建合同
            </Button>
          )}
          {(isBuyer || isAdmin) && project.status === 'draft' && (
            <Button icon={<Edit2 className="h-4 w-4" />} onClick={() => navigate(`/projects/${project.id}/edit`)}>
              编辑
            </Button>
          )}
        </div>
      </div>

      <div className="rounded-2xl bg-white shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-6 pb-0">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="p-4 rounded-xl bg-blue-50">
              <p className="text-sm text-blue-600 mb-1">项目预算</p>
              <p className="text-xl font-bold text-blue-700">{formatCurrency(project.budget)}</p>
            </div>
            <div className="p-4 rounded-xl bg-green-50">
              <p className="text-sm text-green-600 mb-1">投标数</p>
              <p className="text-xl font-bold text-green-700">{bids.length}</p>
            </div>
            <div className="p-4 rounded-xl bg-amber-50">
              <p className="text-sm text-amber-600 mb-1">保证金</p>
              <p className="text-xl font-bold text-amber-700">{formatCurrency(project.depositRequirement)}</p>
            </div>
            <div className="p-4 rounded-xl bg-purple-50">
              <p className="text-sm text-purple-600 mb-1">采购方式</p>
              <p className="text-xl font-bold text-purple-700">{getStatusText(project.type)}</p>
            </div>
          </div>
        </div>
        <Tabs items={tabItems} defaultActiveKey="info" className="px-6" />
      </div>

      <Modal
        title={selectedBid ? `投标文件 - ${selectedBid.supplierName}` : '投标文件'}
        open={!!showDecryptedContent}
        onCancel={() => {
          setShowDecryptedContent(null);
          setSelectedBid(null);
        }}
        footer={[
          <Button key="close" onClick={() => {
            setShowDecryptedContent(null);
            setSelectedBid(null);
          }}>
            关闭
          </Button>,
        ]}
        width={800}
      >
        <div className="max-h-96 overflow-y-auto">
          <pre className="whitespace-pre-wrap bg-gray-50 p-4 rounded-xl text-sm">
            {showDecryptedContent}
          </pre>
        </div>
      </Modal>
    </div>
  );
}
