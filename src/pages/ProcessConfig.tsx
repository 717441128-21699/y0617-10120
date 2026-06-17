import { useState, useMemo } from 'react';
import { Settings, Plus, Edit2, Trash2, Save, Eye, Globe, UserCheck, Users } from 'lucide-react';
import { Button, Card, Table, Tag, Switch, Modal, Form, Input, InputNumber, Select, message, Space, Row, Col, Descriptions, Divider } from 'antd';
import type { TableProps } from 'antd';
import { useAppStore } from '../store';
import { cn, formatDate } from '../utils';
import type { ProcessConfig as ProcessConfigType } from '../../shared/types';

const { Option } = Select;
const { TextArea } = Input;

export default function ProcessConfig() {
  const getProcessConfigs = useAppStore((state) => state.getProcessConfigs);
  const updateProcessConfig = useAppStore((state) => state.updateProcessConfig);
  const addAuditLog = useAppStore((state) => state.addAuditLog);

  const [editModal, setEditModal] = useState<{ open: boolean; config: ProcessConfigType | null }>({ open: false, config: null });
  const [viewModal, setViewModal] = useState<{ open: boolean; config: ProcessConfigType | null }>({ open: false, config: null });
  const [form] = Form.useForm();

  const configs = getProcessConfigs();

  const handleToggleEnabled = (config: ProcessConfigType, checked: boolean) => {
    updateProcessConfig(config.id, { enabled: checked });
    addAuditLog({
      action: 'update_process_config',
      module: 'system',
      targetId: config.id,
      targetType: 'PROCESS_CONFIG',
      details: `${checked ? '启用' : '禁用'}流程配置：${config.name}`,
    });
    message.success(`已${checked ? '启用' : '禁用'}`);
  };

  const handleEdit = (config: ProcessConfigType) => {
    setEditModal({ open: true, config });
    form.setFieldsValue({
      name: config.name,
      description: config.description,
      publicPeriod: config.settings.publicPeriod,
      evaluationPeriod: config.settings.evaluationPeriod,
      resultPublicityPeriod: config.settings.resultPublicityPeriod,
      requireDeposit: config.settings.requireDeposit,
      requireGuarantee: config.settings.requireGuarantee,
      allowBidModification: config.settings.allowBidModification,
      requireJudgeSignature: config.settings.requireJudgeSignature,
      evaluationMethod: config.settings.evaluationMethod,
      bidOpeningMethod: config.settings.bidOpeningMethod,
    });
  };

  const handleEditSubmit = (values: any) => {
    if (!editModal.config) return;

    const updatedConfig = {
      ...editModal.config,
      name: values.name,
      description: values.description,
      settings: {
        ...editModal.config.settings,
        publicPeriod: values.publicPeriod,
        evaluationPeriod: values.evaluationPeriod,
        resultPublicityPeriod: values.resultPublicityPeriod,
        requireDeposit: values.requireDeposit,
        requireGuarantee: values.requireGuarantee,
        allowBidModification: values.allowBidModification,
        requireJudgeSignature: values.requireJudgeSignature,
        evaluationMethod: values.evaluationMethod,
        bidOpeningMethod: values.bidOpeningMethod,
      },
    };

    updateProcessConfig(editModal.config.id, updatedConfig);
    addAuditLog({
      action: 'update_process_config',
      module: 'system',
      targetId: editModal.config.id,
      targetType: 'PROCESS_CONFIG',
      details: `更新流程配置：${values.name}`,
    });

    message.success('配置更新成功');
    setEditModal({ open: false, config: null });
  };

  const typeIcons: Record<string, any> = {
    public: Globe,
    invited: UserCheck,
    single_source: Users,
  };

  const typeColors: Record<string, string> = {
    public: 'blue',
    invited: 'purple',
    single_source: 'gold',
  };

  const columns: TableProps<ProcessConfigType>['columns'] = [
    {
      title: '流程名称',
      dataIndex: 'name',
      key: 'name',
      render: (text: string, record) => {
        const Icon = typeIcons[record.type] || Settings;
        return (
          <div className="flex items-center gap-3">
            <div className={cn(
              'flex h-10 w-10 items-center justify-center rounded-xl',
              `bg-${typeColors[record.type]}-50`
            )}>
              <Icon className={cn('h-5 w-5', `text-${typeColors[record.type]}-500`)} />
            </div>
            <div>
              <p className="font-medium text-gray-900">{text}</p>
              <p className="text-xs text-gray-500">{record.code}</p>
            </div>
          </div>
        );
      },
    },
    {
      title: '类型',
      dataIndex: 'type',
      key: 'type',
      width: 120,
      render: (type: string) => (
        <Tag color={typeColors[type]}>
          {type === 'public' ? '公开招标' :
           type === 'invited' ? '邀请招标' :
           type === 'single_source' ? '单一来源' : type}
        </Tag>
      ),
    },
    {
      title: '公告期',
      dataIndex: ['settings', 'publicPeriod'],
      key: 'publicPeriod',
      width: 100,
      render: (days: number) => `${days} 天`,
    },
    {
      title: '评标期',
      dataIndex: ['settings', 'evaluationPeriod'],
      key: 'evaluationPeriod',
      width: 100,
      render: (days: number) => `${days} 天`,
    },
    {
      title: '公示期',
      dataIndex: ['settings', 'resultPublicityPeriod'],
      key: 'resultPublicityPeriod',
      width: 100,
      render: (days: number) => `${days} 天`,
    },
    {
      title: '状态',
      dataIndex: 'enabled',
      key: 'enabled',
      width: 100,
      render: (enabled: boolean, record) => (
        <Switch
          checked={enabled}
          onChange={(checked) => handleToggleEnabled(record, checked)}
        />
      ),
    },
    {
      title: '操作',
      key: 'actions',
      width: 150,
      render: (_, record) => (
        <Space>
          <Button
            type="link"
            icon={<Eye className="h-4 w-4" />}
            onClick={() => setViewModal({ open: true, config: record })}
          >
            查看
          </Button>
          <Button
            type="link"
            icon={<Edit2 className="h-4 w-4" />}
            onClick={() => handleEdit(record)}
          >
            编辑
          </Button>
        </Space>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">流程配置</h1>
        <p className="mt-1 text-gray-500">
          配置不同招标方式的业务流程参数和规则
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {configs.map((config) => {
          const Icon = typeIcons[config.type] || Settings;
          return (
            <Card
              key={config.id}
              className={cn(
                'shadow-sm border rounded-2xl transition-all',
                config.enabled ? 'border-gray-100' : 'border-gray-200 opacity-60'
              )}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className={cn(
                    'flex h-12 w-12 items-center justify-center rounded-xl',
                    `bg-${typeColors[config.type]}-50`
                  )}>
                    <Icon className={cn('h-6 w-6', `text-${typeColors[config.type]}-500`)} />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">{config.name}</h3>
                    <Tag color={typeColors[config.type]} className="mt-1">
                      {config.type === 'public' ? '公开招标' :
                       config.type === 'invited' ? '邀请招标' : '单一来源'}
                    </Tag>
                  </div>
                </div>
                <Switch
                  checked={config.enabled}
                  onChange={(checked) => handleToggleEnabled(config, checked)}
                />
              </div>
              <p className="text-sm text-gray-500 mt-4">{config.description}</p>
              <Divider className="my-4" />
              <div className="grid grid-cols-3 gap-4 text-center">
                <div>
                  <p className="text-2xl font-bold text-gray-900">{config.settings.publicPeriod}</p>
                  <p className="text-xs text-gray-500">公告期(天)</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900">{config.settings.evaluationPeriod}</p>
                  <p className="text-xs text-gray-500">评标期(天)</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900">{config.settings.resultPublicityPeriod}</p>
                  <p className="text-xs text-gray-500">公示期(天)</p>
                </div>
              </div>
              <div className="flex justify-end mt-4">
                <Button size="small" onClick={() => setViewModal({ open: true, config })}>
                  查看详情
                </Button>
              </div>
            </Card>
          );
        })}
      </div>

      <Card title="详细配置" className="shadow-sm border border-gray-100 rounded-2xl">
        <Table
          columns={columns}
          dataSource={configs}
          rowKey="id"
          pagination={false}
        />
      </Card>

      <Modal
        title="查看配置详情"
        open={viewModal.open}
        onCancel={() => setViewModal({ open: false, config: null })}
        footer={null}
        width={600}
      >
        {viewModal.config && (
          <div className="space-y-6">
            <Descriptions bordered column={2}>
              <Descriptions.Item label="流程名称">{viewModal.config.name}</Descriptions.Item>
              <Descriptions.Item label="流程编码">{viewModal.config.code}</Descriptions.Item>
              <Descriptions.Item label="采购方式">
                <Tag color={typeColors[viewModal.config.type]}>
                  {viewModal.config.type === 'public' ? '公开招标' :
                   viewModal.config.type === 'invited' ? '邀请招标' : '单一来源'}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="状态">
                {viewModal.config.enabled ? (
                  <Tag color="green">已启用</Tag>
                ) : (
                  <Tag color="default">已禁用</Tag>
                )}
              </Descriptions.Item>
              <Descriptions.Item label="描述" span={2}>
                {viewModal.config.description}
              </Descriptions.Item>
            </Descriptions>

            <Card title="时间配置" size="small">
              <Row gutter={16}>
                <Col span={8}>
                  <div className="text-center">
                    <p className="text-2xl font-bold text-blue-600">{viewModal.config.settings.publicPeriod}</p>
                    <p className="text-sm text-gray-500">公告期(天)</p>
                  </div>
                </Col>
                <Col span={8}>
                  <div className="text-center">
                    <p className="text-2xl font-bold text-purple-600">{viewModal.config.settings.evaluationPeriod}</p>
                    <p className="text-sm text-gray-500">评标期(天)</p>
                  </div>
                </Col>
                <Col span={8}>
                  <div className="text-center">
                    <p className="text-2xl font-bold text-green-600">{viewModal.config.settings.resultPublicityPeriod}</p>
                    <p className="text-sm text-gray-500">公示期(天)</p>
                  </div>
                </Col>
              </Row>
            </Card>

            <Card title="业务规则" size="small">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-gray-600">要求投标保证金</span>
                  <Switch checked={viewModal.config.settings.requireDeposit} disabled />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-600">要求履约担保</span>
                  <Switch checked={viewModal.config.settings.requireGuarantee} disabled />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-600">允许投标修改</span>
                  <Switch checked={viewModal.config.settings.allowBidModification} disabled />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-600">要求评委签字</span>
                  <Switch checked={viewModal.config.settings.requireJudgeSignature} disabled />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-600">评标方法</span>
                  <Tag>
                    {viewModal.config.settings.evaluationMethod === 'comprehensive' ? '综合评分法' :
                     viewModal.config.settings.evaluationMethod === 'lowest_price' ? '最低评标价法' :
                     viewModal.config.settings.evaluationMethod}
                  </Tag>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-600">开标方式</span>
                  <Tag>
                    {viewModal.config.settings.bidOpeningMethod === 'public' ? '公开开标' :
                     viewModal.config.settings.bidOpeningMethod === 'private' ? '秘密开标' :
                     viewModal.config.settings.bidOpeningMethod}
                  </Tag>
                </div>
              </div>
            </Card>
          </div>
        )}
      </Modal>

      <Modal
        title="编辑流程配置"
        open={editModal.open}
        onCancel={() => setEditModal({ open: false, config: null })}
        footer={null}
        width={600}
      >
        <Form form={form} layout="vertical" onFinish={handleEditSubmit}>
          <Form.Item
            name="name"
            label="流程名称"
            rules={[{ required: true, message: '请输入流程名称' }]}
          >
            <Input />
          </Form.Item>
          <Form.Item
            name="description"
            label="描述"
            rules={[{ required: true, message: '请输入描述' }]}
          >
            <TextArea rows={3} />
          </Form.Item>

          <Divider>时间配置</Divider>

          <Row gutter={16}>
            <Col span={8}>
              <Form.Item
                name="publicPeriod"
                label="公告期(天)"
                rules={[{ required: true, message: '请输入公告期' }]}
              >
                <InputNumber style={{ width: '100%' }} min={1} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item
                name="evaluationPeriod"
                label="评标期(天)"
                rules={[{ required: true, message: '请输入评标期' }]}
              >
                <InputNumber style={{ width: '100%' }} min={1} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item
                name="resultPublicityPeriod"
                label="公示期(天)"
                rules={[{ required: true, message: '请输入公示期' }]}
              >
                <InputNumber style={{ width: '100%' }} min={1} />
              </Form.Item>
            </Col>
          </Row>

          <Divider>业务规则</Divider>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="requireDeposit"
                label="要求投标保证金"
                valuePropName="checked"
              >
                <Switch />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="requireGuarantee"
                label="要求履约担保"
                valuePropName="checked"
              >
                <Switch />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="allowBidModification"
                label="允许投标修改"
                valuePropName="checked"
              >
                <Switch />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="requireJudgeSignature"
                label="要求评委签字"
                valuePropName="checked"
              >
                <Switch />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="evaluationMethod"
                label="评标方法"
                rules={[{ required: true, message: '请选择评标方法' }]}
              >
                <Select>
                  <Option value="comprehensive">综合评分法</Option>
                  <Option value="lowest_price">最低评标价法</Option>
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="bidOpeningMethod"
                label="开标方式"
                rules={[{ required: true, message: '请选择开标方式' }]}
              >
                <Select>
                  <Option value="public">公开开标</Option>
                  <Option value="private">秘密开标</Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>

          <div className="flex justify-end gap-3 mt-6">
            <Button onClick={() => setEditModal({ open: false, config: null })}>取消</Button>
            <Button type="primary" htmlType="submit">保存</Button>
          </div>
        </Form>
      </Modal>
    </div>
  );
}
