import { useState, useEffect } from 'react';
import {
    Table,
    Button,
    Modal,
    Form,
    Input,
    InputNumber,
    Space,
    message,
    Popconfirm,
    Card,
    Typography,
    Collapse,
    Tag,
    List,
    Divider,
} from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, UnorderedListOutlined } from '@ant-design/icons';
import { cropsAPI } from '../services/api';

const { Title, Text } = Typography;
const { TextArea } = Input;
const { Panel } = Collapse;

const categoryColors = {
    watering: 'blue',
    fertilizing: 'green',
    pesticide: 'orange',
    harvesting: 'gold',
    maintenance: 'purple',
    other: 'default',
};

const categoryLabels = {
    watering: 'Tưới nước',
    fertilizing: 'Bón phân',
    pesticide: 'Phun thuốc',
    harvesting: 'Thu hoạch',
    maintenance: 'Bảo dưỡng',
    other: 'Khác',
};

const Crops = () => {
    const [crops, setCrops] = useState([]);
    const [loading, setLoading] = useState(true);
    const [modalVisible, setModalVisible] = useState(false);
    const [editingCrop, setEditingCrop] = useState(null);
    const [sopModalVisible, setSopModalVisible] = useState(false);
    const [selectedCrop, setSelectedCrop] = useState(null);
    const [form] = Form.useForm();
    const [sopForm] = Form.useForm();

    useEffect(() => {
        fetchCrops();
    }, []);

    const fetchCrops = async () => {
        try {
            setLoading(true);
            const response = await cropsAPI.getAll();
            setCrops(response.data);
        } catch (error) {
            message.error('Lỗi khi tải dữ liệu');
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (values) => {
        try {
            if (editingCrop) {
                await cropsAPI.update(editingCrop.id, values);
                message.success('Cập nhật cây trồng thành công');
            } else {
                await cropsAPI.create({ ...values, sop_tasks: [] });
                message.success('Thêm cây trồng thành công');
            }
            setModalVisible(false);
            form.resetFields();
            setEditingCrop(null);
            fetchCrops();
        } catch (error) {
            message.error(error.response?.data?.detail || 'Có lỗi xảy ra');
        }
    };

    const handleEdit = (record) => {
        setEditingCrop(record);
        form.setFieldsValue(record);
        setModalVisible(true);
    };

    const handleDelete = async (id) => {
        try {
            await cropsAPI.delete(id);
            message.success('Xóa cây trồng thành công');
            fetchCrops();
        } catch (error) {
            message.error(error.response?.data?.detail || 'Có lỗi xảy ra');
        }
    };

    const handleViewSOP = (record) => {
        setSelectedCrop(record);
        setSopModalVisible(true);
    };

    const handleAddSOPTask = async (values) => {
        try {
            const newTask = {
                day_offset: values.day_offset,
                title: values.title,
                description: values.description,
                category: values.category || 'other',
            };

            const updatedTasks = [...(selectedCrop.sop_tasks || []), newTask];
            updatedTasks.sort((a, b) => a.day_offset - b.day_offset);

            await cropsAPI.update(selectedCrop.id, { sop_tasks: updatedTasks });
            message.success('Thêm công việc thành công');
            sopForm.resetFields();

            // Refresh data
            const response = await cropsAPI.getById(selectedCrop.id);
            setSelectedCrop(response.data);
            fetchCrops();
        } catch (error) {
            message.error('Có lỗi xảy ra');
        }
    };

    const handleDeleteSOPTask = async (index) => {
        try {
            const updatedTasks = selectedCrop.sop_tasks.filter((_, i) => i !== index);
            await cropsAPI.update(selectedCrop.id, { sop_tasks: updatedTasks });
            message.success('Xóa công việc thành công');

            const response = await cropsAPI.getById(selectedCrop.id);
            setSelectedCrop(response.data);
            fetchCrops();
        } catch (error) {
            message.error('Có lỗi xảy ra');
        }
    };

    const columns = [
        {
            title: 'Tên cây trồng',
            dataIndex: 'name',
            key: 'name',
            sorter: (a, b) => a.name.localeCompare(b.name),
        },
        {
            title: 'Giống',
            dataIndex: 'variety',
            key: 'variety',
            render: (val) => val || '-',
        },
        {
            title: 'Thời gian sinh trưởng',
            dataIndex: 'growth_duration',
            key: 'growth_duration',
            render: (val) => `${val} ngày`,
        },
        {
            title: 'Số bước SOP',
            key: 'sop_count',
            render: (_, record) => (
                <Tag color="blue">{record.sop_tasks?.length || 0} bước</Tag>
            ),
        },
        {
            title: 'Thao tác',
            key: 'actions',
            width: 160,
            render: (_, record) => (
                <Space>
                    <Button
                        icon={<UnorderedListOutlined />}
                        size="small"
                        onClick={() => handleViewSOP(record)}
                        title="Xem SOP"
                    />
                    <Button
                        icon={<EditOutlined />}
                        size="small"
                        onClick={() => handleEdit(record)}
                    />
                    <Popconfirm
                        title="Xóa cây trồng này?"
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
                <Title level={4} style={{ margin: 0 }}>🌾 Cây trồng & Giống</Title>
                <Button
                    type="primary"
                    icon={<PlusOutlined />}
                    onClick={() => {
                        setEditingCrop(null);
                        form.resetFields();
                        setModalVisible(true);
                    }}
                >
                    Thêm cây trồng
                </Button>
            </div>

            <Table
                columns={columns}
                dataSource={crops}
                rowKey="id"
                loading={loading}
                pagination={{ pageSize: 10 }}
                scroll={{ x: 800 }}
            />

            {/* Add/Edit Crop Modal */}
            <Modal
                title={editingCrop ? 'Sửa cây trồng' : 'Thêm cây trồng mới'}
                open={modalVisible}
                onCancel={() => {
                    setModalVisible(false);
                    setEditingCrop(null);
                    form.resetFields();
                }}
                onOk={() => form.submit()}
                okText={editingCrop ? 'Cập nhật' : 'Thêm'}
                cancelText="Hủy"
            >
                <Form form={form} layout="vertical" onFinish={handleSubmit}>
                    <Form.Item
                        name="name"
                        label="Tên cây trồng"
                        rules={[{ required: true, message: 'Vui lòng nhập tên' }]}
                    >
                        <Input placeholder="VD: Dưa lưới" />
                    </Form.Item>

                    <Form.Item name="variety" label="Giống">
                        <Input placeholder="VD: Giống Taki Nhật" />
                    </Form.Item>

                    <Form.Item
                        name="growth_duration"
                        label="Thời gian sinh trưởng (ngày)"
                        rules={[{ required: true, message: 'Vui lòng nhập thời gian' }]}
                    >
                        <InputNumber min={1} style={{ width: '100%' }} placeholder="75" />
                    </Form.Item>

                    <Form.Item name="description" label="Mô tả">
                        <TextArea rows={3} placeholder="Mô tả cây trồng..." />
                    </Form.Item>
                </Form>
            </Modal>

            {/* SOP Modal */}
            <Modal
                title={`📋 Quy trình chuẩn (SOP) - ${selectedCrop?.name}`}
                open={sopModalVisible}
                onCancel={() => {
                    setSopModalVisible(false);
                    setSelectedCrop(null);
                    sopForm.resetFields();
                }}
                footer={null}
                width={700}
            >
                {selectedCrop && (
                    <>
                        <List
                            size="small"
                            bordered
                            dataSource={selectedCrop.sop_tasks || []}
                            locale={{ emptyText: 'Chưa có quy trình. Hãy thêm bước đầu tiên!' }}
                            renderItem={(task, index) => (
                                <List.Item
                                    actions={[
                                        <Popconfirm
                                            title="Xóa bước này?"
                                            onConfirm={() => handleDeleteSOPTask(index)}
                                            okText="Xóa"
                                            cancelText="Hủy"
                                        >
                                            <Button size="small" danger icon={<DeleteOutlined />} />
                                        </Popconfirm>,
                                    ]}
                                >
                                    <List.Item.Meta
                                        avatar={
                                            <Tag color="blue" style={{ minWidth: 60, textAlign: 'center' }}>
                                                Ngày {task.day_offset}
                                            </Tag>
                                        }
                                        title={task.title}
                                        description={
                                            <>
                                                <Tag color={categoryColors[task.category]}>
                                                    {categoryLabels[task.category] || task.category}
                                                </Tag>
                                                {task.description && (
                                                    <Text type="secondary"> - {task.description}</Text>
                                                )}
                                            </>
                                        }
                                    />
                                </List.Item>
                            )}
                        />

                        <Divider>Thêm bước mới</Divider>

                        <Form form={sopForm} layout="inline" onFinish={handleAddSOPTask}>
                            <Form.Item
                                name="day_offset"
                                rules={[{ required: true, message: 'Nhập ngày' }]}
                            >
                                <InputNumber min={0} placeholder="Ngày" style={{ width: 80 }} />
                            </Form.Item>

                            <Form.Item
                                name="title"
                                rules={[{ required: true, message: 'Nhập tên công việc' }]}
                                style={{ flex: 1 }}
                            >
                                <Input placeholder="Tên công việc" />
                            </Form.Item>

                            <Form.Item name="category">
                                <select
                                    style={{
                                        height: 32,
                                        borderRadius: 6,
                                        border: '1px solid #d9d9d9',
                                        padding: '0 8px',
                                    }}
                                >
                                    <option value="other">Khác</option>
                                    <option value="watering">Tưới nước</option>
                                    <option value="fertilizing">Bón phân</option>
                                    <option value="pesticide">Phun thuốc</option>
                                    <option value="harvesting">Thu hoạch</option>
                                    <option value="maintenance">Bảo dưỡng</option>
                                </select>
                            </Form.Item>

                            <Form.Item>
                                <Button type="primary" htmlType="submit" icon={<PlusOutlined />}>
                                    Thêm
                                </Button>
                            </Form.Item>
                        </Form>
                    </>
                )}
            </Modal>
        </Card>
    );
};

export default Crops;
