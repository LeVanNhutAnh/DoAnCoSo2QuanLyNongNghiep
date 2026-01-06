import { useState, useEffect } from 'react';
import {
    Table,
    Button,
    Modal,
    Form,
    Input,
    InputNumber,
    Select,
    Space,
    message,
    Popconfirm,
    Card,
    Typography,
} from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import { zonesAPI } from '../services/api';
import dayjs from 'dayjs';

const { Title } = Typography;
const { TextArea } = Input;

const Zones = () => {
    const [zones, setZones] = useState([]);
    const [loading, setLoading] = useState(true);
    const [modalVisible, setModalVisible] = useState(false);
    const [editingZone, setEditingZone] = useState(null);
    const [form] = Form.useForm();

    useEffect(() => {
        fetchZones();
    }, []);

    const fetchZones = async () => {
        try {
            setLoading(true);
            const response = await zonesAPI.getAll();
            setZones(response.data);
        } catch (error) {
            message.error('Lỗi khi tải dữ liệu');
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (values) => {
        try {
            if (editingZone) {
                await zonesAPI.update(editingZone.id, values);
                message.success('Cập nhật khu vực thành công');
            } else {
                await zonesAPI.create(values);
                message.success('Thêm khu vực thành công');
            }
            setModalVisible(false);
            form.resetFields();
            setEditingZone(null);
            fetchZones();
        } catch (error) {
            message.error(error.response?.data?.detail || 'Có lỗi xảy ra');
        }
    };

    const handleEdit = (record) => {
        setEditingZone(record);
        form.setFieldsValue(record);
        setModalVisible(true);
    };

    const handleDelete = async (id) => {
        try {
            await zonesAPI.delete(id);
            message.success('Xóa khu vực thành công');
            fetchZones();
        } catch (error) {
            message.error(error.response?.data?.detail || 'Có lỗi xảy ra');
        }
    };

    const columns = [
        {
            title: 'Tên khu vực',
            dataIndex: 'name',
            key: 'name',
            sorter: (a, b) => a.name.localeCompare(b.name),
        },
        {
            title: 'Diện tích (m²)',
            dataIndex: 'area',
            key: 'area',
            render: (val) => val?.toLocaleString() || '-',
        },
        {
            title: 'Loại đất',
            dataIndex: 'soil_type',
            key: 'soil_type',
            render: (val) => val || '-',
        },
        {
            title: 'Hệ thống tưới',
            dataIndex: 'irrigation_system',
            key: 'irrigation_system',
            render: (val) => val || '-',
        },
        {
            title: 'Ghi chú',
            dataIndex: 'notes',
            key: 'notes',
            ellipsis: true,
            render: (val) => val || '-',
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
                        title="Xóa khu vực này?"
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

    const irrigationOptions = [
        { value: 'Tưới nhỏ giọt tự động', label: 'Tưới nhỏ giọt tự động' },
        { value: 'Tưới phun sương', label: 'Tưới phun sương' },
        { value: 'Tưới rãnh', label: 'Tưới rãnh' },
        { value: 'Tưới tay', label: 'Tưới tay' },
    ];

    const soilOptions = [
        { value: 'Đất phù sa', label: 'Đất phù sa' },
        { value: 'Đất phù sa pha cát', label: 'Đất phù sa pha cát' },
        { value: 'Đất thịt', label: 'Đất thịt' },
        { value: 'Đất cát', label: 'Đất cát' },
        { value: 'Đất sét', label: 'Đất sét' },
    ];

    return (
        <Card>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
                <Title level={4} style={{ margin: 0 }}>🌿 Khu vực / Vườn</Title>
                <Button
                    type="primary"
                    icon={<PlusOutlined />}
                    onClick={() => {
                        setEditingZone(null);
                        form.resetFields();
                        setModalVisible(true);
                    }}
                >
                    Thêm khu vực
                </Button>
            </div>

            <Table
                columns={columns}
                dataSource={zones}
                rowKey="id"
                loading={loading}
                pagination={{ pageSize: 10 }}
                scroll={{ x: 800 }}
            />

            <Modal
                title={editingZone ? 'Sửa khu vực' : 'Thêm khu vực mới'}
                open={modalVisible}
                onCancel={() => {
                    setModalVisible(false);
                    setEditingZone(null);
                    form.resetFields();
                }}
                onOk={() => form.submit()}
                okText={editingZone ? 'Cập nhật' : 'Thêm'}
                cancelText="Hủy"
                width={600}
            >
                <Form
                    form={form}
                    layout="vertical"
                    onFinish={handleSubmit}
                >
                    <Form.Item
                        name="name"
                        label="Tên khu vực"
                        rules={[{ required: true, message: 'Vui lòng nhập tên khu vực' }]}
                    >
                        <Input placeholder="VD: Vườn A - Nhà kính 1" />
                    </Form.Item>

                    <Form.Item name="area" label="Diện tích (m²)">
                        <InputNumber
                            min={0}
                            style={{ width: '100%' }}
                            placeholder="500"
                        />
                    </Form.Item>

                    <Form.Item name="soil_type" label="Loại đất">
                        <Select
                            placeholder="Chọn loại đất"
                            options={soilOptions}
                            allowClear
                        />
                    </Form.Item>

                    <Form.Item name="irrigation_system" label="Hệ thống tưới">
                        <Select
                            placeholder="Chọn hệ thống tưới"
                            options={irrigationOptions}
                            allowClear
                        />
                    </Form.Item>

                    <Form.Item name="notes" label="Ghi chú">
                        <TextArea rows={3} placeholder="Ghi chú về khu vực..." />
                    </Form.Item>
                </Form>
            </Modal>
        </Card>
    );
};

export default Zones;
