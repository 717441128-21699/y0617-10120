import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Upload, Lock, Shield, AlertCircle, Save, FileText, CheckCircle2 } from 'lucide-react';
import { Button, Form, Input, InputNumber, Upload as AntUpload, message, Card, Row, Col, Progress, Tag, Alert } from 'antd';
import type { UploadProps } from 'antd';
import { InboxOutlined } from '@ant-design/icons';
import { useAppStore } from '../store';
import { cn, formatCurrency, formatDate, encryptData, getStatusColor, getStatusText } from '../utils';
import type { Project } from '../../shared/types';

const { TextArea } = Input;
const { Dragger } = AntUpload;

export default function BidSubmit() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const currentUser = useAppStore((state) => state.currentUser);
  const getProjectById = useAppStore((state) => state.getProjectById);
  const getBids = useAppStore((state) => state.getBids);
  const createBid = useAppStore((state) => state.createBid);
  const addAuditLog = useAppStore((state) => state.addAuditLog);

  const [form] = Form.useForm();
  const [project, setProject] = useState<Project | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<any[]>([]);
  const [bidContent, setBidContent] = useState('');
  const [encryptProgress, setEncryptProgress] = useState(0);
  const [isEncrypting, setIsEncrypting] = useState(false);

  useEffect(() => {
    if (projectId) {
      const proj = getProjectById(parseInt(projectId));
      setProject(proj || null);

      if (proj && currentUser?.role === 'supplier') {
        const existingBid = getBids({ projectId: parseInt(projectId), supplierId: currentUser.id });
        if (existingBid.length > 0) {
          message.info('您已提交过投标，可在投标列表中查看');
          navigate('/bids');
        }
      }
    }
  }, [projectId, getProjectById, getBids, currentUser, navigate]);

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

  if (project.status !== 'bidding') {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <Lock className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-500">当前项目不在投标阶段</p>
          <p className="text-sm text-gray-400 mt-1">
            项目状态：<span className={cn('px-2 py-0.5 rounded-full text-xs', getStatusColor(project.status))}>
              {getStatusText(project.status)}
            </span>
          </p>
          <Button onClick={() => navigate(`/projects/${project.id}`)} className="mt-4">
            返回项目详情
          </Button>
        </div>
      </div>
    );
  }

  const uploadProps: UploadProps = {
    beforeUpload: (file) => {
      setUploadedFiles([...uploadedFiles, file]);
      return false;
    },
    onRemove: (file) => {
      setUploadedFiles(uploadedFiles.filter((f) => f.name !== file.name));
    },
    fileList: uploadedFiles,
  };

  const encryptBidContent = async (content: string): Promise<string> => {
    setIsEncrypting(true);
    setEncryptProgress(0);

    for (let i = 0; i <= 100; i += 10) {
      await new Promise((resolve) => setTimeout(resolve, 100));
      setEncryptProgress(i);
    }

    const encrypted = encryptData(content, project.id.toString());
    setIsEncrypting(false);
    return encrypted;
  };

  const onFinish = async (values: any) => {
    if (!currentUser || currentUser.role !== 'supplier') {
      message.error('只有供应商可以提交投标');
      return;
    }

    if (!bidContent.trim()) {
      message.error('请填写投标文件内容');
      return;
    }

    if (values.price > project.budget) {
      message.error(`投标价格不能超过项目预算 ${formatCurrency(project.budget)}`);
      return;
    }

    setSubmitting(true);
    try {
      const fullContent = `
投标项目：${project.title}
投标供应商：${currentUser.name}
公司名称：${currentUser.company || ''}
投标价格：${formatCurrency(values.price)}
交货期：${values.deliveryTime} 天
质量承诺：${values.qualityGuarantee}

================ 投标文件正文 ================

${bidContent}

================ 附件列表 ================
${uploadedFiles.map((f, i) => `${i + 1}. ${f.name} (${(f.size / 1024).toFixed(2)} KB)`).join('\n')}

提交时间：${formatDate(new Date(), 'YYYY-MM-DD HH:mm:ss')}
      `.trim();

      const encryptedContent = await encryptBidContent(fullContent);

      const bid = await createBid({
        projectId: project.id,
        projectTitle: project.title,
        supplierId: currentUser.id,
        supplierName: currentUser.name,
        price: values.price,
        deliveryTime: values.deliveryTime,
        qualityGuarantee: values.qualityGuarantee,
        encryptedContent,
        attachments: uploadedFiles.map((f) => ({ name: f.name, size: f.size })),
        depositPaid: true,
        files: [],
        status: 'submitted',
      });

      addAuditLog({
        action: 'submit_bid',
        module: 'bid',
        targetId: bid.id,
        targetType: 'BID',
        details: `供应商"${currentUser.name}"提交项目"${project.title}"的投标文件，价格 ${formatCurrency(values.price)}，文件已加密`,
      });

      message.success('投标文件提交成功，已加密保存');
      navigate('/bids');
    } catch (error) {
      message.error('投标提交失败');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button
          type="text"
          icon={<ArrowLeft className="h-5 w-5" />}
          onClick={() => navigate(`/projects/${project.id}`)}
        >
          返回
        </Button>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">提交投标文件</h1>
          <p className="mt-1 text-gray-500">
            {project.title}
          </p>
        </div>
      </div>

      <Alert
        message="安全提示"
        description={
          <div className="space-y-1">
            <p>• 投标文件将使用AES-256算法加密存储，投标截止前仅您可查看</p>
            <p>• 截止时间后系统自动解锁所有投标文件，评委方可开始评标</p>
            <p>• 所有操作均记录审计日志，确保招标投标过程公平公正</p>
          </div>
        }
        type="info"
        showIcon
        icon={<Shield className="h-5 w-5" />}
        className="rounded-xl"
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <Form
            form={form}
            layout="vertical"
            onFinish={onFinish}
            initialValues={{
              deliveryTime: 30,
              qualityGuarantee: '12个月',
            }}
          >
            <Card title="投标信息" className="shadow-sm border border-gray-100 rounded-2xl mb-6">
              <Row gutter={24}>
                <Col span={12}>
                  <Form.Item
                    name="price"
                    label="投标价格（元）"
                    rules={[
                      { required: true, message: '请输入投标价格' },
                      { type: 'number', min: 0, message: '价格必须大于0' },
                    ]}
                    help={`项目预算：${formatCurrency(project.budget)}`}
                  >
                    <InputNumber
                      style={{ width: '100%' }}
                      min={0}
                      placeholder="请输入投标价格"
                      size="large"
                      formatter={(value) => `¥ ${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                      parser={(value) => Number(value?.replace(/\¥\s?|(,*)/g, '') || 0) as any}
                    />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item
                    name="deliveryTime"
                    label="交货/服务周期（天）"
                    rules={[{ required: true, message: '请输入交货周期' }]}
                  >
                    <InputNumber
                      style={{ width: '100%' }}
                      min={1}
                      placeholder="请输入天数"
                      size="large"
                      addonAfter="天"
                    />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item
                    name="qualityGuarantee"
                    label="质量保证期"
                    rules={[{ required: true, message: '请输入质量保证期' }]}
                  >
                    <Input placeholder="如：12个月" size="large" />
                  </Form.Item>
                </Col>
              </Row>
            </Card>

            <Card title="投标文件内容" className="shadow-sm border border-gray-100 rounded-2xl mb-6">
              <Form.Item required label="标书内容">
                <TextArea
                  rows={12}
                  placeholder="请详细填写投标文件内容，包括但不限于：&#10;1. 公司简介与资质证明&#10;2. 技术方案与实施计划&#10;3. 项目团队配置&#10;4. 售后服务方案&#10;5. 其他优惠条件或增值服务"
                  value={bidContent}
                  onChange={(e) => setBidContent(e.target.value)}
                />
              </Form.Item>
              <p className="text-sm text-gray-500 mt-2">
                字符数：{bidContent.length}
              </p>
            </Card>

            <Card title="附件上传" className="shadow-sm border border-gray-100 rounded-2xl mb-6">
              <Dragger {...uploadProps}>
                <p className="ant-upload-drag-icon">
                  <InboxOutlined />
                </p>
                <p className="ant-upload-text">点击或拖拽文件到此区域上传</p>
                <p className="ant-upload-hint">
                  支持PDF、Word、Excel、ZIP等格式，单个文件不超过50MB
                </p>
              </Dragger>
              {uploadedFiles.length > 0 && (
                <div className="mt-4 space-y-2">
                  {uploadedFiles.map((file, index) => (
                    <div key={index} className="flex items-center gap-2 p-2 bg-gray-50 rounded-lg">
                      <FileText className="h-4 w-4 text-blue-500" />
                      <span className="text-sm flex-1">{file.name}</span>
                      <span className="text-xs text-gray-400">
                        {(file.size / 1024).toFixed(1)} KB
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            {isEncrypting && (
              <Card className="shadow-sm border border-blue-200 rounded-2xl mb-6 bg-blue-50">
                <div className="flex items-center gap-3 mb-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500">
                    <Lock className="h-5 w-5 text-white animate-pulse" />
                  </div>
                  <div>
                    <p className="font-medium text-blue-900">正在加密投标文件...</p>
                    <p className="text-sm text-blue-600">使用AES-256算法加密，确保投标内容安全</p>
                  </div>
                </div>
                <Progress percent={encryptProgress} status="active" showInfo={false} />
              </Card>
            )}

            <div className="flex justify-end gap-4">
              <Button size="large" onClick={() => navigate(`/projects/${project.id}`)}>
                取消
              </Button>
              <Button
                type="primary"
                size="large"
                htmlType="submit"
                icon={<Lock className="h-4 w-4" />}
                loading={submitting || isEncrypting}
              >
                加密并提交投标
              </Button>
            </div>
          </Form>
        </div>

        <div className="space-y-6">
          <Card title="项目信息" className="shadow-sm border border-gray-100 rounded-2xl">
            <div className="space-y-4">
              <div>
                <p className="text-sm text-gray-500">项目编号</p>
                <p className="font-medium">{project.code}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">采购方式</p>
                <Tag color={project.type === 'public' ? 'blue' : project.type === 'invited' ? 'purple' : 'gold'}>
                  {getStatusText(project.type)}
                </Tag>
              </div>
              <div>
                <p className="text-sm text-gray-500">项目预算</p>
                <p className="text-xl font-bold text-blue-600">{formatCurrency(project.budget)}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">投标截止</p>
                <p className="font-medium">{formatDate(project.bidDeadline, 'YYYY-MM-DD HH:mm')}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">保证金要求</p>
                <p className="font-medium">{formatCurrency(project.depositRequirement)}</p>
              </div>
            </div>
          </Card>

          <Card title="评分标准" className="shadow-sm border border-gray-100 rounded-2xl">
            <div className="space-y-3">
              {project.scoringCriteria?.map((criterion, index) => (
                <div key={index} className="flex items-center justify-between p-2 rounded-lg bg-gray-50">
                  <div>
                    <p className="font-medium text-sm">{criterion.name}</p>
                    <p className="text-xs text-gray-400">{criterion.description}</p>
                  </div>
                  <Tag color="blue">{criterion.weight * 100}%</Tag>
                </div>
              ))}
            </div>
          </Card>

          <div className="p-4 rounded-2xl border border-amber-200 bg-amber-50">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-amber-500 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-amber-900">注意事项</p>
                <ul className="text-sm text-amber-700 mt-2 space-y-1">
                  <li>• 请确保投标内容真实有效</li>
                  <li>• 提交后在截止前可修改</li>
                  <li>• 截止后无法修改或撤回</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
