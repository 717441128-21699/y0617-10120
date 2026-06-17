import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save, Plus, Trash2, AlertCircle } from 'lucide-react';
import { Button, Form, Input, InputNumber, Select, DatePicker, Radio, Card, message, Row, Col, Switch, Space, Tag } from 'antd';
import type { FormInstance } from 'antd';
import dayjs from 'dayjs';
import { useAppStore } from '../store';
import { cn, formatDate } from '../utils';
import type { ProjectType, ScoringCriterion } from '../../shared/types';

const { Option } = Select;
const { TextArea } = Input;

const defaultScoringCriteria: ScoringCriterion[] = [
  { id: 'tech-1', category: 'technical', name: '技术方案', description: '技术方案的合理性、可行性、先进性', weight: 0.4, maxScore: 100 },
  { id: 'biz-1', category: 'business', name: '商务能力', description: '公司资质、业绩、团队配置', weight: 0.3, maxScore: 100 },
  { id: 'price-1', category: 'price', name: '价格因素', description: '投标价格合理性', weight: 0.3, maxScore: 100 },
];

export default function ProjectCreate() {
  const navigate = useNavigate();
  const { id } = useParams();
  const currentUser = useAppStore((state) => state.currentUser);
  const createProject = useAppStore((state) => state.createProject);
  const updateProject = useAppStore((state) => state.updateProject);
  const getProjectById = useAppStore((state) => state.getProjectById);
  const addAuditLog = useAppStore((state) => state.addAuditLog);

  const [form] = Form.useForm();
  const [projectType, setProjectType] = useState<ProjectType>('public');
  const [scoringCriteria, setScoringCriteria] = useState<ScoringCriterion[]>(defaultScoringCriteria);
  const [submitting, setSubmitting] = useState(false);

  const isEdit = !!id;
  const editProject = isEdit ? getProjectById(parseInt(id)) : null;

  if (isEdit && !editProject) {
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

  if (isEdit && editProject && !form.getFieldValue('title')) {
    form.setFieldsValue({
      title: editProject.title,
      description: editProject.description,
      requirements: editProject.requirements,
      budget: editProject.budget,
      type: editProject.type,
      bidDeadline: dayjs(editProject.bidDeadline),
      depositRequirement: editProject.depositRequirement,
      judges: editProject.judges,
    });
    setProjectType(editProject.type);
    if (editProject.scoringCriteria && editProject.scoringCriteria.length > 0) {
      setScoringCriteria(editProject.scoringCriteria);
    }
  }

  const handleTypeChange = (value: ProjectType) => {
    setProjectType(value);
  };

  const addCriterion = () => {
    const totalWeight = scoringCriteria.reduce((sum, c) => sum + c.weight, 0);
    const remainingWeight = Math.max(0, 1 - totalWeight);
    const newId = `criterion-${Date.now()}`;
    setScoringCriteria([
      ...scoringCriteria,
      { id: newId, category: 'technical', name: '', description: '', weight: remainingWeight, maxScore:  100 },
    ]);
  };

  const removeCriterion = (index: number) => {
    if (scoringCriteria.length <= 1) {
      message.warning('至少保留一个评分维度');
      return;
    }
    setScoringCriteria(scoringCriteria.filter((_, i) => i !== index));
  };

  const updateCriterion = (index: number, field: keyof ScoringCriterion, value: any) => {
    const updated = [...scoringCriteria];
    updated[index] = { ...updated[index], [field]: value };
    setScoringCriteria(updated);
  };

  const validateScoringCriteria = () => {
    const totalWeight = scoringCriteria.reduce((sum, c) => sum + c.weight, 0);
    if (Math.abs(totalWeight - 1) > 0.001) {
      message.error(`权重总和必须等于100%，当前为 ${Math.round(totalWeight * 100)}%`);
      return false;
    }
    for (const criterion of scoringCriteria) {
      if (!criterion.name.trim()) {
        message.error('请填写所有评分维度名称');
        return false;
      }
    }
    return true;
  };

  const onFinish = async (values: any) => {
    if (!validateScoringCriteria()) return;
    if (!currentUser) return;

    setSubmitting(true);
    try {
      const projectData = {
        title: values.title,
        description: values.description,
        requirements: values.requirements,
        budget: values.budget,
        type: projectType,
        scoringCriteria,
        bidDeadline: values.bidDeadline.toISOString(),
        depositRequirement: values.depositRequirement,
        invitedSuppliers: projectType === 'public' ? [] : values.invitedSuppliers || [],
        judges: values.judges || [],
        createdBy: currentUser.id,
        status: 'draft' as const,
        publicStartDate: new Date().toISOString(),
      };

      if (isEdit && editProject) {
        await updateProject(editProject.id, projectData);
        addAuditLog({
          action: 'update_project',
          module: 'project',
          targetId: editProject.id,
          targetType: 'PROJECT',
          details: `更新项目"${values.title}"`,
        });
        message.success('项目更新成功');
      } else {
        const newProject = await createProject(projectData);
        addAuditLog({
          action: 'create_project',
          module: 'project',
          targetId: newProject.id,
          targetType: 'PROJECT',
          details: `创建项目"${values.title}"，预算 ${values.budget} 元`,
        });
        message.success('项目创建成功');
      }
      navigate('/projects');
    } catch (error) {
      message.error('操作失败');
    } finally {
      setSubmitting(false);
    }
  };

  const totalWeight = scoringCriteria.reduce((sum, c) => sum + c.weight, 0);
  const weightIsValid = Math.abs(totalWeight - 1) <= 0.001;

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
          <h1 className="text-2xl font-bold text-gray-900">
            {isEdit ? '编辑招标项目' : '新建招标项目'}
          </h1>
          <p className="mt-1 text-gray-500">
            填写项目基本信息、评分标准和招标要求
          </p>
        </div>
      </div>

      <Form
        form={form}
        layout="vertical"
        onFinish={onFinish}
        initialValues={{
          type: 'public',
          depositRequirement: 0,
        }}
      >
        <Card title="基本信息" className="shadow-sm border border-gray-100 rounded-2xl mb-6">
          <Row gutter={24}>
            <Col span={24}>
              <Form.Item
                name="title"
                label="项目名称"
                rules={[{ required: true, message: '请输入项目名称' }]}
              >
                <Input placeholder="请输入项目名称" size="large" />
              </Form.Item>
            </Col>
            <Col span={24}>
              <Form.Item
                name="description"
                label="项目简介"
                rules={[{ required: true, message: '请输入项目简介' }]}
              >
                <TextArea rows={3} placeholder="请简要描述项目背景和目标" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="budget"
                label="项目预算（元）"
                rules={[{ required: true, message: '请输入项目预算' }]}
              >
                <InputNumber
                  style={{ width: '100%' }}
                  min={0}
                  placeholder="请输入项目预算"
                  size="large"
                  formatter={(value) => `¥ ${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                  parser={(value) => Number(value?.replace(/\¥\s?|(,*)/g, '') || 0) as number}
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="bidDeadline"
                label="投标截止时间"
                rules={[{ required: true, message: '请选择投标截止时间' }]}
              >
                <DatePicker
                  showTime
                  style={{ width: '100%' }}
                  size="large"
                  minDate={dayjs()}
                  placeholder="请选择投标截止时间"
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="depositRequirement"
                label="保证金要求（元）"
                rules={[{ required: true, message: '请输入保证金金额' }]}
              >
                <InputNumber
                  style={{ width: '100%' }}
                  min={0}
                  placeholder="请输入保证金金额"
                  size="large"
                  formatter={(value) => `¥ ${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                  parser={(value) => Number(value?.replace(/\¥\s?|(,*)/g, '') || 0) as number}
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="type"
                label="采购方式"
                rules={[{ required: true, message: '请选择采购方式' }]}
              >
                <Radio.Group size="large" onChange={(e) => handleTypeChange(e.target.value)}>
                  <Radio.Button value="public">公开招标</Radio.Button>
                  <Radio.Button value="invited">邀请招标</Radio.Button>
                  <Radio.Button value="single_source">单一来源</Radio.Button>
                </Radio.Group>
              </Form.Item>
            </Col>
            {projectType !== 'public' && (
              <Col span={24}>
                <Form.Item
                  name="invitedSuppliers"
                  label="受邀供应商ID"
                  tooltip="输入受邀供应商的ID，多个用逗号分隔"
                >
                  <Select
                    mode="tags"
                    style={{ width: '100%' }}
                    placeholder="请输入受邀供应商ID"
                  />
                </Form.Item>
              </Col>
            )}
            <Col span={24}>
              <Form.Item
                name="requirements"
                label="项目需求"
                rules={[{ required: true, message: '请输入详细的项目需求' }]}
              >
                <TextArea
                  rows={6}
                  placeholder="请详细描述项目需求，包括功能要求、技术规范、交付要求等"
                />
              </Form.Item>
            </Col>
          </Row>
        </Card>

        <Card
          title="评分标准"
          className="shadow-sm border border-gray-100 rounded-2xl mb-6"
          extra={
            <Button type="dashed" icon={<Plus className="h-4 w-4" />} onClick={addCriterion}>
              添加评分维度
            </Button>
          }
        >
          <div className="mb-4">
            <Space>
              <span className="text-sm text-gray-500">权重总计：</span>
              <Tag color={weightIsValid ? 'green' : 'red'}>
                {Math.round(totalWeight * 100)}%
              </Tag>
              {!weightIsValid && (
                <span className="text-sm text-red-500">权重总和必须等于100%</span>
              )}
            </Space>
          </div>
          <div className="space-y-4">
            {scoringCriteria.map((criterion, index) => (
              <div key={index} className="p-4 bg-gray-50 rounded-xl">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 flex items-center justify-center bg-blue-500 text-white text-xs font-bold rounded-full">
                      {index + 1}
                    </span>
                    <span className="font-medium">评分维度</span>
                  </div>
                  <Button
                    type="text"
                    danger
                    icon={<Trash2 className="h-4 w-4" />}
                    onClick={() => removeCriterion(index)}
                  />
                </div>
                <Row gutter={16}>
                  <Col span={8}>
                    <Form.Item label="维度名称" required>
                      <Input
                        placeholder="如：技术方案"
                        value={criterion.name}
                        onChange={(e) => updateCriterion(index, 'name', e.target.value)}
                      />
                    </Form.Item>
                  </Col>
                  <Col span={4}>
                    <Form.Item label="权重（%）" required>
                      <InputNumber
                        style={{ width: '100%' }}
                        min={1}
                        max={100}
                        value={criterion.weight * 100}
                        onChange={(value) => updateCriterion(index, 'weight', (value || 0) / 100)}
                        formatter={(value) => `${value}%`}
                        parser={(value) => Number(value?.replace('%', '') || 0) as any}
                      />
                    </Form.Item>
                  </Col>
                  <Col span={4}>
                    <Form.Item label="满分" required>
                      <InputNumber
                        style={{ width: '100%' }}
                        min={1}
                        value={criterion.maxScore}
                        onChange={(value) => updateCriterion(index, 'maxScore', value || 100)}
                      />
                    </Form.Item>
                  </Col>
                  <Col span={8}>
                    <Form.Item label="描述">
                      <Input
                        placeholder="评分说明"
                        value={criterion.description}
                        onChange={(e) => updateCriterion(index, 'description', e.target.value)}
                      />
                    </Form.Item>
                  </Col>
                </Row>
              </div>
            ))}
          </div>
        </Card>

        <Card title="评委配置" className="shadow-sm border border-gray-100 rounded-2xl mb-6">
          <Form.Item
            name="judges"
            label="指定评委ID"
            tooltip="输入评委的用户ID，多个用逗号分隔。留空则由系统管理员分配。"
          >
            <Select
              mode="tags"
              style={{ width: '100%' }}
              placeholder="请输入评委ID，留空则由系统分配"
            />
          </Form.Item>
        </Card>

        <div className="flex justify-end gap-4">
          <Button size="large" onClick={() => navigate('/projects')}>
            取消
          </Button>
          <Button
            type="primary"
            size="large"
            htmlType="submit"
            icon={<Save className="h-4 w-4" />}
            loading={submitting}
          >
            {isEdit ? '保存修改' : '创建项目'}
          </Button>
        </div>
      </Form>
    </div>
  );
}
