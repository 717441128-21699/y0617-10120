import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Save, FileText, Users, Award, CheckCircle2, AlertCircle, Shield } from 'lucide-react';
import { Button, Form, InputNumber, Card, Row, Col, Table, Tag, message, Space, Tooltip, Modal } from 'antd';
import type { TableProps } from 'antd';
import { useAppStore } from '../store';
import { cn, formatCurrency, formatDate, getStatusText } from '../utils';
import type { Project, Bid, Score } from '../../shared/types';

export default function JudgeEvaluation() {
  const { projectId, bidId } = useParams();
  const navigate = useNavigate();
  const currentUser = useAppStore((state) => state.currentUser);
  const getProjects = useAppStore((state) => state.getProjects);
  const getProjectById = useAppStore((state) => state.getProjectById);
  const getBidById = useAppStore((state) => state.getBidById);
  const getBids = useAppStore((state) => state.getBids);
  const getScores = useAppStore((state) => state.getScores);
  const getScoreSummary = useAppStore((state) => state.getScoreSummary);
  const addScore = useAppStore((state) => state.addScore);
  const addAuditLog = useAppStore((state) => state.addAuditLog);

  const [form] = Form.useForm();
  const [project, setProject] = useState<Project | null>(null);
  const [bid, setBid] = useState<Bid | null>(null);
  const [bids, setBids] = useState<Bid[]>([]);
  const [scores, setScores] = useState<Score[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const evaluationProjects = useMemo(() => {
    const allProjects = getProjects();
    return allProjects.filter((p) => ['closed', 'evaluating', 'result'].includes(p.status));
  }, [getProjects]);

  useEffect(() => {
    if (projectId) {
      const proj = getProjectById(parseInt(projectId));
      setProject(proj || null);
      const projectBids = getBids({ projectId: parseInt(projectId) });
      setBids(projectBids);
      const bidIds = projectBids.map((b) => b.id);
      const allScores = getScores({ judgeId: currentUser?.id });
      setScores(allScores.filter((s) => bidIds.includes(s.bidId)));
    } else {
      setProject(null);
      setBids([]);
      setScores([]);
    }
    if (bidId) {
      const b = getBidById(parseInt(bidId));
      setBid(b || null);
    } else {
      setBid(null);
    }
  }, [projectId, bidId, getProjectById, getBidById, getBids, getScores, currentUser]);

  const isScoringPage = !!bidId;
  const isProjectListPage = !projectId;

  if (isProjectListPage) {
    const projectColumns: TableProps<Project>['columns'] = [
      {
        title: '项目名称',
        dataIndex: 'title',
        key: 'title',
        render: (text: string, record) => (
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50">
              <FileText className="h-5 w-5 text-blue-500" />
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
        render: (type: string) => (
          <Tag color={type === 'public' ? 'blue' : type === 'invited' ? 'purple' : 'gold'}>
            {getStatusText(type as any)}
          </Tag>
        ),
      },
      {
        title: '项目预算',
        dataIndex: 'budget',
        key: 'budget',
        width: 140,
        render: (budget: number) => formatCurrency(budget),
      },
      {
        title: '投标数',
        key: 'bidCount',
        width: 100,
        render: (_, record) => {
          const projectBids = getBids({ projectId: record.id });
          return projectBids.length;
        },
      },
      {
        title: '状态',
        dataIndex: 'status',
        key: 'status',
        width: 120,
        render: (status: string) => (
          <span className={cn('px-2.5 py-1 rounded-full text-xs font-medium',
            status === 'closed' ? 'bg-orange-100 text-orange-700' :
            status === 'evaluating' ? 'bg-blue-100 text-blue-700' :
            'bg-green-100 text-green-700'
          )}>
            {getStatusText(status as any)}
          </span>
        ),
      },
      {
        title: '我的进度',
        key: 'progress',
        width: 150,
        render: (_, record) => {
          const projectBids = getBids({ projectId: record.id });
          const totalCriteria = record.scoringCriteria?.length || 0;
          const myScores = getScores({ judgeId: currentUser?.id });
          const myBidScores = myScores.filter((s) => projectBids.some((b) => b.id === s.bidId));
          const totalExpected = projectBids.length * totalCriteria;
          const completed = myBidScores.length;
          const percentage = totalExpected > 0 ? Math.round((completed / totalExpected) * 100) : 0;
          return (
            <div>
              <div className="flex justify-between text-xs text-gray-500 mb-1">
                <span>{completed}/{totalExpected} 项</span>
                <span>{percentage}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-1.5">
                <div
                  className={cn('h-1.5 rounded-full',
                    percentage === 100 ? 'bg-green-500' : 'bg-blue-500'
                  )}
                  style={{ width: `${percentage}%` }}
                />
              </div>
            </div>
          );
        },
      },
      {
        title: '操作',
        key: 'actions',
        width: 120,
        render: (_, record) => (
          <Button
            type="primary"
            size="small"
            onClick={() => navigate(`/evaluation/${record.id}`)}
          >
            {currentUser?.role === 'buyer' ? '查看详情' : '进入评标'}
          </Button>
        ),
      },
    ];

    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">评标工作台</h1>
          <p className="mt-1 text-gray-500">
            选择项目开始评标工作
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="shadow-sm border border-gray-100 rounded-2xl">
            <p className="text-sm text-gray-500">待评标项目</p>
            <p className="text-2xl font-bold text-orange-600 mt-1">
              {evaluationProjects.filter((p) => p.status === 'closed').length}
            </p>
          </Card>
          <Card className="shadow-sm border border-gray-100 rounded-2xl">
            <p className="text-sm text-gray-500">评标中</p>
            <p className="text-2xl font-bold text-blue-600 mt-1">
              {evaluationProjects.filter((p) => p.status === 'evaluating').length}
            </p>
          </Card>
          <Card className="shadow-sm border border-gray-100 rounded-2xl">
            <p className="text-sm text-gray-500">已完成</p>
            <p className="text-2xl font-bold text-green-600 mt-1">
              {evaluationProjects.filter((p) => p.status === 'result').length}
            </p>
          </Card>
          <Card className="shadow-sm border border-gray-100 rounded-2xl">
            <p className="text-sm text-gray-500">项目总数</p>
            <p className="text-2xl font-bold text-gray-900 mt-1">
              {evaluationProjects.length}
            </p>
          </Card>
        </div>

        <div className="rounded-2xl bg-white p-6 shadow-sm border border-gray-100">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Shield className="h-5 w-5 text-blue-500" />
            待评标项目列表
          </h3>
          <Table
            columns={projectColumns}
            dataSource={evaluationProjects}
            rowKey="id"
            pagination={{
              pageSize: 10,
              showSizeChanger: true,
              showQuickJumper: true,
              showTotal: (total) => `共 ${total} 个项目`,
            }}
          />
        </div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <AlertCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-500">项目不存在</p>
          <Button onClick={() => navigate('/evaluation')} className="mt-4">
            返回列表
          </Button>
        </div>
      </div>
    );
  }

  const getExistingScore = (bidId: number, criterionId: string) => {
    return scores.find((s) => s.bidId === bidId && s.criterionId === criterionId)?.score;
  };

  const onFinish = async (values: any) => {
    if (!currentUser || !bid || !project) return;

    setSubmitting(true);
    try {
      const scoreEntries = [];

      for (const criterion of project.scoringCriteria || []) {
        const scoreValue = values[criterion.id];
        if (scoreValue !== undefined && scoreValue !== null) {
          scoreEntries.push({
            bidId: bid.id,
            judgeId: currentUser.id,
            criterionId: criterion.id,
            category: criterion.category,
            score: scoreValue,
            comment: values[`comment_${criterion.id}`] || '',
          });
        }
      }

      for (const entry of scoreEntries) {
        await addScore(entry);
      }

      addAuditLog({
        action: 'submit_score',
        module: 'evaluation',
        targetId: bid.id,
        targetType: 'BID',
        details: `评委"${currentUser.name}"对项目"${project.title}"的供应商"${bid.supplierName}"完成评分`,
      });

      message.success('评分提交成功');
      navigate(`/evaluation/${project.id}`);
    } catch (error) {
      message.error('评分提交失败');
    } finally {
      setSubmitting(false);
    }
  };

  if (!isScoringPage) {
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
        title: '交货期',
        dataIndex: 'deliveryTime',
        key: 'deliveryTime',
        render: (days: number) => `${days} 天`,
      },
      {
        title: '状态',
        key: 'status',
        render: (_, record) => {
          const myScores = scores.filter((s) => s.bidId === record.id);
          const totalCriteria = project.scoringCriteria?.length || 0;
          const isComplete = myScores.length === totalCriteria && totalCriteria > 0;
          return isComplete ? (
            <Tag color="green">已评分</Tag>
          ) : myScores.length > 0 ? (
            <Tag color="orange">部分完成 ({myScores.length}/{totalCriteria})</Tag>
          ) : (
            <Tag color="default">待评分</Tag>
          );
        },
      },
      {
        title: '操作',
        key: 'actions',
        render: (_, record) => {
          const myScores = scores.filter((s) => s.bidId === record.id);
          const totalCriteria = project.scoringCriteria?.length || 0;
          const isComplete = myScores.length === totalCriteria && totalCriteria > 0;
          const canScore = currentUser?.role === 'judge' || currentUser?.role === 'admin';

          if (!canScore) {
            const summary = getScoreSummary(project.id);
            const bidSummary = summary.find((s) => s.bidId === record.id);
            return bidSummary ? (
              <span className="text-sm text-gray-500">总分：{bidSummary.totalScore}</span>
            ) : (
              <span className="text-sm text-gray-400">待评标</span>
            );
          }

          return (
            <Space>
              <Button
                type={isComplete ? 'default' : 'primary'}
                size="small"
                onClick={() => navigate(`/evaluation/${project.id}/bid/${record.id}`)}
              >
                {isComplete ? '修改评分' : '开始评分'}
              </Button>
            </Space>
          );
        },
      },
    ];

    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Button
            type="text"
            icon={<ArrowLeft className="h-5 w-5" />}
            onClick={() => navigate('/projects')}
          >
            返回
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">评标工作台</h1>
            <p className="mt-1 text-gray-500">{project.title}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="shadow-sm border border-gray-100 rounded-2xl">
            <p className="text-sm text-gray-500">投标总数</p>
            <p className="text-2xl font-bold text-gray-900 mt-1">{bids.length}</p>
          </Card>
          <Card className="shadow-sm border border-gray-100 rounded-2xl">
            <p className="text-sm text-gray-500">待评分</p>
            <p className="text-2xl font-bold text-orange-600 mt-1">
              {bids.filter((b) => scores.filter((s) => s.bidId === b.id).length < (project.scoringCriteria?.length || 0)).length}
            </p>
          </Card>
          <Card className="shadow-sm border border-gray-100 rounded-2xl">
            <p className="text-sm text-gray-500">已完成</p>
            <p className="text-2xl font-bold text-green-600 mt-1">
              {bids.filter((b) => scores.filter((s) => s.bidId === b.id).length === (project.scoringCriteria?.length || 0)).length}
            </p>
          </Card>
          <Card className="shadow-sm border border-gray-100 rounded-2xl">
            <p className="text-sm text-gray-500">项目预算</p>
            <p className="text-2xl font-bold text-blue-600 mt-1">{formatCurrency(project.budget)}</p>
          </Card>
        </div>

        <Card title="评分标准" className="shadow-sm border border-gray-100 rounded-2xl">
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
        </Card>

        <Card title="投标列表" className="shadow-sm border border-gray-100 rounded-2xl">
          <Table
            columns={bidColumns}
            dataSource={bids}
            rowKey="id"
            pagination={false}
          />
        </Card>
      </div>
    );
  }

  if (!bid) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <AlertCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-500">投标不存在</p>
          <Button onClick={() => navigate(`/evaluation/${projectId}`)} className="mt-4">
            返回
          </Button>
        </div>
      </div>
    );
  }

  const existingScores = scores.filter((s) => s.bidId === bid.id);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button
          type="text"
          icon={<ArrowLeft className="h-5 w-5" />}
          onClick={() => navigate(`/evaluation/${project.id}`)}
        >
          返回
        </Button>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">评分页面</h1>
          <p className="mt-1 text-gray-500">
            {project.title} - {bid.supplierName}
          </p>
        </div>
      </div>

      <div className="p-4 rounded-2xl border border-blue-200 bg-blue-50">
        <div className="flex items-start gap-3">
          <Shield className="h-5 w-5 text-blue-500 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-medium text-blue-900">评分说明</p>
            <ul className="text-sm text-blue-700 mt-1 space-y-1">
              <li>• 请根据评分标准客观、公正地进行评分</li>
              <li>• 所有评分维度均需填写，提交后可修改</li>
              <li>• 评分过程全程记录审计日志</li>
            </ul>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <Form
            form={form}
            layout="vertical"
            onFinish={onFinish}
            initialValues={Object.fromEntries(
              (project.scoringCriteria || []).map((c) => [c.id, getExistingScore(bid.id, c.id)])
            )}
          >
            <Card title="评分项" className="shadow-sm border border-gray-100 rounded-2xl mb-6">
              <div className="space-y-6">
                {project.scoringCriteria?.map((criterion, index) => (
                  <div key={criterion.id} className="p-4 rounded-xl border border-gray-100 bg-gray-50">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="w-6 h-6 flex items-center justify-center bg-blue-500 text-white text-xs font-bold rounded-full">
                            {index + 1}
                          </span>
                          <span className="font-semibold">{criterion.name}</span>
                          <Tag color="blue">{criterion.weight * 100}%</Tag>
                        </div>
                        <p className="text-sm text-gray-500 mt-1 ml-8">{criterion.description}</p>
                      </div>
                      <span className="text-sm text-gray-400">满分 {criterion.maxScore} 分</span>
                    </div>
                    <Row gutter={16}>
                      <Col span={8}>
                        <Form.Item
                          name={criterion.id}
                          label="评分"
                          rules={[
                            { required: true, message: '请输入评分' },
                            { type: 'number', min: 0, max: criterion.maxScore, message: `评分必须在0-${criterion.maxScore}之间` },
                          ]}
                        >
                          <InputNumber
                            style={{ width: '100%' }}
                            min={0}
                            max={criterion.maxScore}
                            step={0.5}
                            placeholder="请输入评分"
                            size="large"
                          />
                        </Form.Item>
                      </Col>
                      <Col span={16}>
                        <Form.Item
                          name={`comment_${criterion.id}`}
                          label="评分说明（可选）"
                        >
                          <input
                            type="text"
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                            placeholder="请说明评分理由"
                          />
                        </Form.Item>
                      </Col>
                    </Row>
                  </div>
                ))}
              </div>
            </Card>

            <div className="flex justify-end gap-4">
              <Button size="large" onClick={() => navigate(`/evaluation/${project.id}`)}>
                取消
              </Button>
              <Button
                type="primary"
                size="large"
                htmlType="submit"
                icon={<Save className="h-4 w-4" />}
                loading={submitting}
              >
                提交评分
              </Button>
            </div>
          </Form>
        </div>

        <div className="space-y-6">
          <Card title="供应商信息" className="shadow-sm border border-gray-100 rounded-2xl">
            <div className="space-y-4">
              <div>
                <p className="text-sm text-gray-500">供应商名称</p>
                <p className="font-medium">{bid.supplierName}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">投标价格</p>
                <p className="text-xl font-bold text-blue-600">{formatCurrency(bid.price)}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">交货期</p>
                <p className="font-medium">{bid.deliveryTime} 天</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">质量保证期</p>
                <p className="font-medium">{bid.qualityGuarantee}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">提交时间</p>
                <p className="font-medium">{formatDate(bid.submittedAt, 'YYYY-MM-DD HH:mm')}</p>
              </div>
            </div>
          </Card>

          <Card title="已完成评分" className="shadow-sm border border-gray-100 rounded-2xl">
            {existingScores.length === 0 ? (
              <div className="text-center py-6">
                <p className="text-gray-500 text-sm">尚未完成评分</p>
              </div>
            ) : (
              <div className="space-y-3">
                {existingScores.map((score, index) => {
                  const criterion = project.scoringCriteria?.find((c) => c.id === score.criterionId);
                  return (
                    <div key={index} className="flex items-center justify-between p-2 rounded-lg bg-green-50">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 text-green-500" />
                        <span className="text-sm">{criterion?.name || score.criterionId}</span>
                      </div>
                      <span className="font-semibold text-green-700">{score.score} 分</span>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>

          {existingScores.length === (project.scoringCriteria?.length || 0) && existingScores.length > 0 && (
            <div className="p-4 rounded-2xl border border-green-200 bg-green-50">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-green-500" />
                <span className="font-medium text-green-700">评分已完成</span>
              </div>
              <p className="text-sm text-green-600 mt-1">
                您已完成所有评分项，点击提交保存最终评分
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
