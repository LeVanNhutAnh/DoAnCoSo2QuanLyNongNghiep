import { useState, useEffect } from 'react';
import {
    Table,
    Button,
    Modal,
    Form,
    Input,
    Select,
    DatePicker,
    Space,
    message,
    Popconfirm,
    Card,
    Typography,
    Tag,
    Progress,
    Switch,
} from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import { cyclesAPI, zonesAPI, cropsAPI } from '../services/api';
import dayjs from 'dayjs';

const { Title } = Typography;
const { TextArea } = Input;

const statusColors = {
    planning: 'default',
    active: 'processing',
    harvesting: 'warning',
    completed: 'success',
    cancelled: 'error',
};

const statusLabels = {
    planning: 'Đang lên kế hoạch',
    active: 'Đang chạy',
    harvesting: 'Đang thu hoạch',
    completed: 'Hoàn thành',
    cancelled: 'Đã hủy',
};

const CropCycles = () => {
    const [cycles, setCycles] = useState([]);
    const [zones, setZones] = useState([]);
    const [crops, setCrops] = useState([]);
    const [loading, setLoading] = useState(true);
    const [modalVisible, setModalVisible] = useState(false);
    const [editingCycle, setEditingCycle] = useState(null);
    const [form] = Form.useForm();

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            setLoading(true);
            const [cyclesRes, zonesRes, cropsRes] = await Promise.all([
                cyclesAPI.getAll(),
                zonesAPI.getAll(),
                cropsAPI.getAll(),
            ]);
            setCycles(cyclesRes.data);
            setZones(zonesRes.data);
            setCrops(cropsRes.data);
        } catch (error) {
            message.error('Lỗi khi tải dữ liệu');
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (values) => {
        try {
            const data = {
                ...values,
                start_date: values.start_date.format('YYYY-MM-DD'),
            };

            if (editingCycle) {
                await cyclesAPI.update(editingCycle.id, data);
                message.success('Cập nhật mùa vụ thành công');
            } else {
                await cyclesAPI.create(data);
                message.success('Tạo mùa vụ thành công! Các công việc đã được tạo tự động từ SOP.');
            }
            setModalVisible(false);
            form.resetFields();
            setEditingCycle(null);
            fetchData();
        } catch (error) {
            message.error(error.response?.data?.detail || 'Có lỗi xảy ra');
        }
    };

    const handleEdit = (record) => {
        setEditingCycle(record);
        form.setFieldsValue({
            ...record,
            start_date: dayjs(record.start_date),
        });
        setModalVisible(true);
    };

    const handleDelete = async (id) => {
        try {
            await cyclesAPI.delete(id);
            message.success('Xóa mùa vụ thành công');
            fetchData();
        } catch (error) {
            message.error(error.response?.data?.detail || 'Có lỗi xảy ra');
        }
    };

    const columns = [
        {
            title: 'Tên mùa vụ',
            dataIndex: 'name',
            key: 'name',
        },
        {
            title: 'Khu vực',
            dataIndex: 'zone_name',
            key: 'zone_name',
            render: (val) => val || '-',
        },
        {
            title: 'Cây trồng',
            dataIndex: 'crop_name',
            key: 'crop_name',
            render: (val) => val || '-',
        },
        {
            title: 'Ngày bắt đầu',
            dataIndex: 'start_date',
            key: 'start_date',
            render: (val) => dayjs(val).format('DD/MM/YYYY'),
        },
        {
            title: 'Tiến độ',
            dataIndex: 'progress',
            key: 'progress',
            width: 150,
            render: (val) => (
                <Progress
                    percent={Math.round(val || 0)}
                    size="small"
                    status={val >= 100 ? 'success' : 'active'}
                />
            ),
        },
        {
            title: 'Trạng thái',
            dataIndex: 'status',
            key: 'status',
            render: (val) => (
                <Tag color={statusColors[val]}>{statusLabels[val] || val}</Tag>
            ),
        },
        {
            title: 'Thao tác',
            key: 'actions',
            width: 120,
            render: (_, record) => (
                <Space>
                    <Button
                        icon={<EditOutlined />}
                        size="small"
                        onClick={() => handleEdit(record)}
                    />
                    <Popconfirm
                        title="Xóa mùa vụ này? Các công việc liên quan cũng sẽ bị xóa."
                        onConfirm={() => handleDelete(record.id)}
                        okText="Xóa"
                        cancelText="Hủy"
                    >
                        <Button icon={<DeleteOutlined />} size="small" danger />
                    </Popconfirm>
                </Space>
            ),
        },
    ];

    return (
        <Card>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
                <Title level={4} style={{ margin: 0 }}>📅 Kế hoạch mùa vụ</Title>
                <Button
                    type="primary"
                    icon={<PlusOutlined />}
                    onClick={() => {
                        setEditingCycle(null);
                        form.resetFields();
                        form.setFieldsValue({ auto_generate_tasks: true });
                        setModalVisible(true);
                    }}
                >
                    Tạo mùa vụ mới
                </Button>
            </div>

            <Table
                columns={columns}
                dataSource={cycles}
                rowKey="id"
                loading={loading}
                pagination={{ pageSize: 10 }}
                scroll={{ x: 900 }}
            />

            <Modal
                title={editingCycle ? 'Sửa mùa vụ' : 'Tạo mùa vụ mới'}
                open={modalVisible}
                onCancel={() => {
                    setModalVisible(false);
                    setEditingCycle(null);
                    form.resetFields();
                }}
                onOk={() => form.submit()}
                okText={editingCycle ? 'Cập nhật' : 'Tạo'}
                cancelText="Hủy"
                width={600}
            >
                <Form
                    form={form}
                    layout="vertical"
                    onFinish={handleSubmit}
                    initialValues={{ auto_generate_tasks: true }}
                >
                    <Form.Item
                        name="name"
                        label="Tên mùa vụ"
                        rules={[{ required: true, message: 'Vui lòng nhập tên' }]}
                    >
                        <Input placeholder="VD: Vụ Dưa lưới - Tháng 1/2026" />
                    </Form.Item>

                    <Form.Item
                        name="zone_id"
                        label="Khu vực"
                        rules={[{ required: true, message: 'Vui lòng chọn khu vực' }]}
                    >
                        <Select
                            placeholder="Chọn khu vực"
                            options={zones.map((z) => ({ value: z.id, label: z.name }))}
                            disabled={!!editingCycle}
                        />
                    </Form.Item>

                    <Form.Item
                        name="crop_id"
                        label="Cây trồng"
                        rules={[{ required: true, message: 'Vui lòng chọn cây trồng' }]}
                    >
                        <Select
                            placeholder="Chọn cây trồng"
                            options={crops.map((c) => ({
                                value: c.id,
                                label: `${c.name} (${c.growth_duration} ngày)`,
                            }))}
                            disabled={!!editingCycle}
                        />
                    </Form.Item>

                    <Form.Item
                        name="start_date"
                        label="Ngày bắt đầu"
                        rules={[{ required: true, message: 'Vui lòng chọn ngày' }]}
                    >
                        <DatePicker
                            style={{ width: '100%' }}
                            format="DD/MM/YYYY"
                            placeholder="Chọn ngày bắt đầu"
                            disabled={!!editingCycle}
                        />
                    </Form.Item>

                    {!editingCycle && (
                        <Form.Item
                            name="auto_generate_tasks"
                            label="Tự động tạo công việc từ SOP"
                            valuePropName="checked"
                        >
                            <Switch defaultChecked />
                        </Form.Item>
                    )}

                    {editingCycle && (
                        <Form.Item name="status" label="Trạng thái">
                            <Select
                                options={Object.entries(statusLabels).map(([value, label]) => ({
                                    value,
                                    label,
                                }))}
                            />
                        </Form.Item>
                    )}

                    <Form.Item name="notes" label="Ghi chú">
                        <TextArea rows={3} placeholder="Ghi chú..." />
                    </Form.Item>
                </Form>
            </Modal>
        </Card>
    );
};

export default CropCycles;
