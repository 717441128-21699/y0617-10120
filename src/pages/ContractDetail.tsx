import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Plus, CheckCircle2, Clock, DollarSign, FileText, Calendar, AlertCircle, Trash2 } from 'lucide-react';
import { Button, Card, Tag, Descriptions, Row, Col, Timeline, Progress, Modal, Form, Input, InputNumber, DatePicker, Select, message, Space } from 'antd';
import type { TableProps } from 'antd';
import dayjs from 'dayjs';
import { useAppStore } from '../store';
import { cn, formatCurrency, formatDate } from '../utils';
import type { Contract, Milestone, Payment } from '../../shared/types';

const { Option } = Select;
const { TextArea } = Input;

export default function ContractDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const currentUser = useAppStore((state) => state.currentUser);
  const getContractById = useAppStore((state) => state.getContractById);
  const updateContract = useAppStore((state) => state.updateContract);
  const addAuditLog = useAppStore((state) => state.addAuditLog);

  const [contract, setContract] = useState<Contract | null>(null);
  const [milestoneModal, setMilestoneModal] = useState(false);
  const [paymentModal, setPaymentModal] = useState(false);
  const [milestoneForm] = Form.useForm();
  const [paymentForm] = Form.useForm();

  useEffect(() => {
    if (id) {
      const c = getContractById(parseInt(id));
      setContract(c || null);
    }
  }, [id, getContractById]);

  if (!contract) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <AlertCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-500">合同不存在</p>
          <Button onClick={() => navigate('/contracts')} className="mt-4">
            返回列表
          </Button>
        </div>
      </div>
    );
  }

  const paidAmount = contract.payments.filter((p) => p.status === 'completed').reduce((s, p) => s + p.amount, 0);
  const paymentProgress = contract.amount > 0 ? Math.round((paidAmount / contract.amount) * 100) : 0;

  const completedMilestones = contract.milestones.filter((m) => m.status === 'completed').length;
  const totalMilestones = contract.milestones.length;
  const milestoneProgress = totalMilestones > 0 ? Math.round((completedMilestones / totalMilestones) * 100) : 0;

  const handleAddMilestone = async (values: any) => {
    const newMilestone: Milestone = {
      id: Date.now().toString(),
      name: values.name,
      description: values.description,
      dueDate: values.dueDate.toISOString(),
      status: 'pending' as const,
    };

    await updateContract(contract.id, {
      milestones: [...contract.milestones, newMilestone],
    });

    addAuditLog({
      action: 'add_milestone',
      module: 'contract',
      targetId: contract.id,
      targetType: 'CONTRACT',
      details: `为合同"${contract.projectTitle}"添加里程碑：${values.name}`,
    });

    message.success('里程碑添加成功');
    setMilestoneModal(false);
    milestoneForm.resetFields();
    setContract(getContractById(contract.id) || null);
  };

  const handleAddPayment = async (values: any) => {
    const newPayment: Payment = {
      id: Date.now().toString(),
      name: values.name,
      amount: values.amount,
      dueDate: values.dueDate.toISOString(),
      status: 'pending' as const,
    };

    await updateContract(contract.id, {
      payments: [...contract.payments, newPayment],
    });

    addAuditLog({
      action: 'add_payment',
      module: 'contract',
      targetId: contract.id,
      targetType: 'CONTRACT',
      details: `为合同"${contract.projectTitle}"添加付款节点：${values.name}，金额 ${formatCurrency(values.amount)}`,
    });

    message.success('付款节点添加成功');
    setPaymentModal(false);
    paymentForm.resetFields();
    setContract(getContractById(contract.id) || null);
  };

  const handleCompleteMilestone = (milestone: Milestone) => {
    Modal.confirm({
      title: '确认完成里程碑',
      content: `确定完成里程碑"${milestone.name}"吗？`,
      onOk: async () => {
        const updatedMilestones = contract.milestones.map((m) =>
          m.id === milestone.id ? { ...m, status: 'completed' as const, completedAt: new Date().toISOString() } : m
        );
        await updateContract(contract.id, { milestones: updatedMilestones });
        addAuditLog({
          action: 'complete_milestone',
          module: 'contract',
          targetId: contract.id,
          targetType: 'CONTRACT',
          details: `完成里程碑：${milestone.name}`,
        });
        message.success('里程碑已完成');
        setContract(getContractById(contract.id) || null);
      },
    });
  };

  const handleCompletePayment = (payment: Payment) => {
    Modal.confirm({
      title: '确认付款',
      content: `确定支付"${payment.name}"的款项 ${formatCurrency(payment.amount)} 吗？`,
      onOk: async () => {
        const updatedPayments = contract.payments.map((p) =>
          p.id === payment.id ? { ...p, status: 'completed' as const, paidAt: new Date().toISOString() } : p
        );
        await updateContract(contract.id, { payments: updatedPayments });
        addAuditLog({
          action: 'complete_payment',
          module: 'contract',
          targetId: contract.id,
          targetType: 'CONTRACT',
          details: `完成付款：${payment.name}，金额 ${formatCurrency(payment.amount)}`,
        });
        message.success('付款已完成');
        setContract(getContractById(contract.id) || null);
      },
    });
  };

  const canEdit = (currentUser?.role === 'buyer' || currentUser?.role === 'admin') && contract.status === 'executing';

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button
          type="text"
          icon={<ArrowLeft className="h-5 w-5" />}
          onClick={() => navigate('/contracts')}
        >
          返回
        </Button>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{contract.projectTitle}</h1>
          <p className="mt-1 text-gray-500">
            合同编号：{contract.code}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="shadow-sm border border-gray-100 rounded-2xl">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">合同金额</p>
              <p className="text-xl font-bold text-gray-900 mt-1">{formatCurrency(contract.amount)}</p>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-100">
              <DollarSign className="h-6 w-6 text-blue-600" />
            </div>
          </div>
        </Card>
        <Card className="shadow-sm border border-gray-100 rounded-2xl">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">已支付</p>
              <p className="text-xl font-bold text-green-600 mt-1">{formatCurrency(paidAmount)}</p>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-green-100">
              <CheckCircle2 className="h-6 w-6 text-green-600" />
            </div>
          </div>
        </Card>
        <Card className="shadow-sm border border-gray-100 rounded-2xl">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">付款进度</p>
              <p className="text-xl font-bold text-gray-900 mt-1">{paymentProgress}%</p>
            </div>
            <Progress type="circle" percent={paymentProgress} width={48} />
          </div>
        </Card>
        <Card className="shadow-sm border border-gray-100 rounded-2xl">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">里程碑进度</p>
              <p className="text-xl font-bold text-gray-900 mt-1">{completedMilestones}/{totalMilestones}</p>
            </div>
            <Progress type="circle" percent={milestoneProgress} width={48} />
          </div>
        </Card>
      </div>

      <Card title="基本信息" className="shadow-sm border border-gray-100 rounded-2xl">
        <Descriptions bordered column={2}>
          <Descriptions.Item label="项目名称">{contract.projectTitle}</Descriptions.Item>
          <Descriptions.Item label="供应商">{contract.supplierName}</Descriptions.Item>
          <Descriptions.Item label="合同金额">{formatCurrency(contract.amount)}</Descriptions.Item>
          <Descriptions.Item label="合同状态">
            <span className={cn('px-2.5 py-1 rounded-full text-xs font-medium',
              contract.status === 'pending' ? 'bg-orange-100 text-orange-700' :
              contract.status === 'executing' ? 'bg-blue-100 text-blue-700' :
              contract.status === 'completed' ? 'bg-green-100 text-green-700' :
              'bg-gray-100 text-gray-700'
            )}>
              {contract.status === 'pending' ? '待签订' :
               contract.status === 'executing' ? '执行中' :
               contract.status === 'completed' ? '已完成' : contract.status}
            </span>
          </Descriptions.Item>
          <Descriptions.Item label="签订时间">{contract.signedAt ? formatDate(contract.signedAt, 'YYYY-MM-DD') : '-'}</Descriptions.Item>
          <Descriptions.Item label="完成时间">{contract.completedAt ? formatDate(contract.completedAt, 'YYYY-MM-DD') : '-'}</Descriptions.Item>
        </Descriptions>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card
          title="里程碑节点"
          className="shadow-sm border border-gray-100 rounded-2xl"
          extra={canEdit && (
            <Button
              type="dashed"
              icon={<Plus className="h-4 w-4" />}
              onClick={() => setMilestoneModal(true)}
            >
              添加里程碑
            </Button>
          )}
        >
          {contract.milestones.length === 0 ? (
            <div className="text-center py-8">
              <Calendar className="h-12 w-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500">暂无里程碑节点</p>
            </div>
          ) : (
            <Timeline
              items={contract.milestones.map((milestone) => ({
                color: milestone.status === 'completed' ? 'green' : 'blue',
                dot: milestone.status === 'completed' ? <CheckCircle2 className="h-4 w-4" /> : <Clock className="h-4 w-4" />,
                children: (
                  <div className="p-3 rounded-xl bg-gray-50">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="font-medium">{milestone.name}</p>
                        <p className="text-sm text-gray-500 mt-1">{milestone.description}</p>
                        <p className="text-xs text-gray-400 mt-2">
                          计划完成：{formatDate(milestone.dueDate, 'YYYY-MM-DD')}
                          {milestone.completedAt && ` · 实际完成：${formatDate(milestone.completedAt, 'YYYY-MM-DD')}`}
                        </p>
                      </div>
                      {milestone.status === 'pending' && canEdit && (
                        <Button
                          type="primary"
                          size="small"
                          onClick={() => handleCompleteMilestone(milestone)}
                        >
                          完成
                        </Button>
                      )}
                    </div>
                  </div>
                ),
              }))}
            />
          )}
        </Card>

        <Card
          title="付款节点"
          className="shadow-sm border border-gray-100 rounded-2xl"
          extra={canEdit && (
            <Button
              type="dashed"
              icon={<Plus className="h-4 w-4" />}
              onClick={() => setPaymentModal(true)}
            >
              添加付款
            </Button>
          )}
        >
          {contract.payments.length === 0 ? (
            <div className="text-center py-8">
              <DollarSign className="h-12 w-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500">暂无付款节点</p>
            </div>
          ) : (
            <div className="space-y-3">
              {contract.payments.map((payment) => (
                <div
                  key={payment.id}
                  className={cn(
                    'p-4 rounded-xl border transition-colors',
                    payment.status === 'completed' ? 'bg-green-50 border-green-200' : 'bg-gray-50 border-gray-200'
                  )}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <p className="font-medium">{payment.name}</p>
                        <Tag color={payment.status === 'completed' ? 'green' : 'orange'}>
                          {payment.status === 'completed' ? '已支付' : '待支付'}
                        </Tag>
                      </div>
                      <p className="text-xl font-bold text-blue-600 mt-1">{formatCurrency(payment.amount)}</p>
                      <p className="text-xs text-gray-500 mt-1">
                        计划付款：{formatDate(payment.dueDate, 'YYYY-MM-DD')}
                        {payment.paidAt && ` · 实际付款：${formatDate(payment.paidAt, 'YYYY-MM-DD')}`}
                      </p>
                    </div>
                    {payment.status === 'pending' && canEdit && (
                      <Button
                        type="primary"
                        size="small"
                        onClick={() => handleCompletePayment(payment)}
                      >
                        付款
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <Modal
        title="添加里程碑"
        open={milestoneModal}
        onCancel={() => {
          setMilestoneModal(false);
          milestoneForm.resetFields();
        }}
        footer={null}
      >
        <Form form={milestoneForm} layout="vertical" onFinish={handleAddMilestone}>
          <Form.Item
            name="name"
            label="里程碑名称"
            rules={[{ required: true, message: '请输入里程碑名称' }]}
          >
            <Input placeholder="如：需求分析完成" />
          </Form.Item>
          <Form.Item
            name="description"
            label="描述"
          >
            <TextArea rows={3} placeholder="请描述里程碑的具体内容" />
          </Form.Item>
          <Form.Item
            name="dueDate"
            label="计划完成日期"
            rules={[{ required: true, message: '请选择计划完成日期' }]}
          >
            <DatePicker style={{ width: '100%' }} minDate={dayjs()} />
          </Form.Item>
          <div className="flex justify-end gap-3">
            <Button onClick={() => {
              setMilestoneModal(false);
              milestoneForm.resetFields();
            }}>
              取消
            </Button>
            <Button type="primary" htmlType="submit">
              添加
            </Button>
          </div>
        </Form>
      </Modal>

      <Modal
        title="添加付款节点"
        open={paymentModal}
        onCancel={() => {
          setPaymentModal(false);
          paymentForm.resetFields();
        }}
        footer={null}
      >
        <Form form={paymentForm} layout="vertical" onFinish={handleAddPayment}>
          <Form.Item
            name="name"
            label="付款名称"
            rules={[{ required: true, message: '请输入付款名称' }]}
          >
            <Input placeholder="如：首付款" />
          </Form.Item>
          <Form.Item
            name="amount"
            label="付款金额（元）"
            rules={[{ required: true, message: '请输入付款金额' }]}
          >
            <InputNumber
              style={{ width: '100%' }}
              min={0}
              max={contract.amount - paidAmount}
              placeholder="请输入付款金额"
              formatter={(value) => `¥ ${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
              parser={(value) => Number(value?.replace(/\¥\s?|(,*)/g, '') || 0) as any}
            />
          </Form.Item>
          <Form.Item
            name="dueDate"
            label="计划付款日期"
            rules={[{ required: true, message: '请选择计划付款日期' }]}
          >
            <DatePicker style={{ width: '100%' }} minDate={dayjs()} />
          </Form.Item>
          <Form.Item
            name="milestoneId"
            label="关联里程碑（可选）"
          >
            <Select placeholder="选择关联的里程碑">
              {contract.milestones.map((m) => (
                <Option key={m.id} value={m.id}>{m.name}</Option>
              ))}
            </Select>
          </Form.Item>
          <div className="flex justify-end gap-3">
            <Button onClick={() => {
              setPaymentModal(false);
              paymentForm.resetFields();
            }}>
              取消
            </Button>
            <Button type="primary" htmlType="submit">
              添加
            </Button>
          </div>
        </Form>
      </Modal>
    </div>
  );
}
