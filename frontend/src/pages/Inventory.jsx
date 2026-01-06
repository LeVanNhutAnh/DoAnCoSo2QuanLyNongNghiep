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
    Tag,
    Tabs,
    Statistic,
    Row,
    Col,
    Divider,
} from 'antd';
import {
    PlusOutlined,
    EditOutlined,
    DeleteOutlined,
    ImportOutlined,
    ExportOutlined,
    WarningOutlined,
} from '@ant-design/icons';
import { inventoryAPI } from '../services/api';
import dayjs from 'dayjs';
import { useSearchParams } from 'react-router-dom';

const { Title, Text } = Typography;
const { TextArea } = Input;

const Inventory = () => {
    const [searchParams] = useSearchParams();
    const defaultTab = searchParams.get('type') === 'outputs' ? 'output' : 'input';

    const [activeTab, setActiveTab] = useState(defaultTab);
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [modalVisible, setModalVisible] = useState(false);
    const [transactionModalVisible, setTransactionModalVisible] = useState(false);
    const [editingItem, setEditingItem] = useState(null);
    const [selectedItem, setSelectedItem] = useState(null);
    const [form] = Form.useForm();
    const [transactionForm] = Form.useForm();

    useEffect(() => {
        fetchItems();
    }, [activeTab]);

    const fetchItems = async () => {
        try {
            setLoading(true);
            const response = await inventoryAPI.getAll({ inventory_type: activeTab });
            setItems(response.data);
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
                inventory_type: activeTab,
            };

            if (editingItem) {
                await inventoryAPI.update(editingItem.id, data);
                message.success('Cập nhật thành công');
            } else {
                await inventoryAPI.create(data);
                message.success('Thêm vật tư thành công');
            }
            setModalVisible(false);
            form.resetFields();
            setEditingItem(null);
            fetchItems();
        } catch (error) {
            message.error(error.response?.data?.detail || 'Có lỗi xảy ra');
        }
    };

    const handleTransaction = async (values) => {
        try {
            await inventoryAPI.addTransaction(selectedItem.id, values);
            message.success(
                values.transaction_type === 'import'
                    ? 'Nhập kho thành công'
                    : 'Xuất kho thành công'
            );
            setTransactionModalVisible(false);
            transactionForm.resetFields();
            setSelectedItem(null);
            fetchItems();
        } catch (error) {
            message.error(error.response?.data?.detail || 'Có lỗi xảy ra');
        }
    };

    const handleEdit = (record) => {
        setEditingItem(record);
        form.setFieldsValue(record);
        setModalVisible(true);
    };

    const handleDelete = async (id) => {
        try {
            await inventoryAPI.delete(id);
            message.success('Xóa thành công');
            fetchItems();
        } catch (error) {
            message.error(error.response?.data?.detail || 'Có lỗi xảy ra');
        }
    };

    const openTransactionModal = (record, type) => {
        setSelectedItem(record);
        transactionForm.setFieldsValue({ transaction_type: type });
        setTransactionModalVisible(true);
    };

    const columns = [
        {
            title: 'Tên',
            dataIndex: 'name',
            key: 'name',
            sorter: (a, b) => a.name.localeCompare(b.name),
        },
        {
            title: 'Tồn kho',
            key: 'stock',
            render: (_, record) => {
                const isLow = record.min_stock && record.current_stock <= record.min_stock;
                return (
                    <Space>
                        <Text strong style={{ color: isLow ? '#ff4d4f' : undefined }}>
                            {record.current_stock} {record.unit}
                        </Text>
                        {isLow && <WarningOutlined style={{ color: '#ff4d4f' }} />}
                    </Space>
                );
            },
        },
        {
            title: 'Mức tối thiểu',
            key: 'min_stock',
            render: (_, record) =>
                record.min_stock ? `${record.min_stock} ${record.unit}` : '-',
        },
        {
            title: 'Mô tả',
            dataIndex: 'description',
            key: 'description',
            ellipsis: true,
            render: (val) => val || '-',
        },
        {
            title: 'Thao tác',
            key: 'actions',
            width: 200,
            render: (_, record) => (
                <Space>
                    <Button
                        icon={<ImportOutlined />}
                        size="small"
                        type="primary"
                        ghost
                        onClick={() => openTransactionModal(record, 'import')}
                    >
                        Nhập
                    </Button>
                    <Button
                        icon={<ExportOutlined />}
                        size="small"
                        danger
                        ghost
                        onClick={() => openTransactionModal(record, 'export')}
                    >
                        Xuất
                    </Button>
                    <Button
                        icon={<EditOutlined />}
                        size="small"
                        onClick={() => handleEdit(record)}
                    />
                    <Popconfirm
                        title="Xóa vật tư này?"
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

    const tabItems = [
        {
            key: 'input',
            label: '📦 Kho vật tư (Inputs)',
        },
        {
            key: 'output',
            label: '🍅 Kho thành phẩm (Outputs)',
        },
    ];

    // Summary stats
    const totalItems = items.length;
    const lowStockItems = items.filter(
        (item) => item.min_stock && item.current_stock <= item.min_stock
    ).length;

    return (
        <Card>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
                <Title level={4} style={{ margin: 0 }}>📦 Quản lý Kho</Title>
                <Button
                    type="primary"
                    icon={<PlusOutlined />}
                    onClick={() => {
                        setEditingItem(null);
                        form.resetFields();
                        setModalVisible(true);
                    }}
                >
                    Thêm vật tư
                </Button>
            </div>

            <Row gutter={16} style={{ marginBottom: 16 }}>
                <Col span={8}>
                    <Card size="small">
                        <Statistic title="Tổng số mặt hàng" value={totalItems} />
                    </Card>
                </Col>
                <Col span={8}>
                    <Card size="small">
                        <Statistic
                            title="Sắp hết hàng"
                            value={lowStockItems}
                            valueStyle={{ color: lowStockItems > 0 ? '#ff4d4f' : '#52c41a' }}
                        />
                    </Card>
                </Col>
            </Row>

            <Tabs
                activeKey={activeTab}
                onChange={setActiveTab}
                items={tabItems}
            />

            <Table
                columns={columns}
                dataSource={items}
                rowKey="id"
                loading={loading}
                pagination={{ pageSize: 10 }}
                scroll={{ x: 800 }}
            />

            {/* Add/Edit Modal */}
            <Modal
                title={editingItem ? 'Sửa vật tư' : 'Thêm vật tư mới'}
                open={modalVisible}
                onCancel={() => {
                    setModalVisible(false);
                    setEditingItem(null);
                    form.resetFields();
                }}
                onOk={() => form.submit()}
                okText={editingItem ? 'Cập nhật' : 'Thêm'}
                cancelText="Hủy"
            >
                <Form form={form} layout="vertical" onFinish={handleSubmit}>
                    <Form.Item
                        name="name"
                        label="Tên vật tư"
                        rules={[{ required: true, message: 'Vui lòng nhập tên' }]}
                    >
                        <Input placeholder="VD: Phân NPK 20-20-15" />
                    </Form.Item>

                    <Form.Item
                        name="unit"
                        label="Đơn vị"
                        rules={[{ required: true, message: 'Vui lòng nhập đơn vị' }]}
                    >
                        <Input placeholder="VD: kg, lít, bao" />
                    </Form.Item>

                    {!editingItem && (
                        <Form.Item name="current_stock" label="Số lượng ban đầu">
                            <InputNumber min={0} style={{ width: '100%' }} placeholder="0" />
                        </Form.Item>
                    )}

                    <Form.Item name="min_stock" label="Mức tồn kho tối thiểu">
                        <InputNumber min={0} style={{ width: '100%' }} placeholder="Để trống nếu không cần cảnh báo" />
                    </Form.Item>

                    <Form.Item name="description" label="Mô tả">
                        <TextArea rows={2} placeholder="Mô tả vật tư..." />
                    </Form.Item>
                </Form>
            </Modal>

            {/* Transaction Modal */}
            <Modal
                title={
                    transactionForm.getFieldValue('transaction_type') === 'import'
                        ? `Nhập kho: ${selectedItem?.name}`
                        : `Xuất kho: ${selectedItem?.name}`
                }
                open={transactionModalVisible}
                onCancel={() => {
                    setTransactionModalVisible(false);
                    setSelectedItem(null);
                    transactionForm.resetFields();
                }}
                onOk={() => transactionForm.submit()}
                okText="Xác nhận"
                cancelText="Hủy"
            >
                <Form form={transactionForm} layout="vertical" onFinish={handleTransaction}>
                    <Form.Item name="transaction_type" hidden>
                        <Input />
                    </Form.Item>

                    {selectedItem && (
                        <div style={{ marginBottom: 16, padding: 12, background: '#f5f5f5', borderRadius: 8 }}>
                            <Text type="secondary">Tồn kho hiện tại: </Text>
                            <Text strong>
                                {selectedItem.current_stock} {selectedItem.unit}
                            </Text>
                        </div>
                    )}

                    <Form.Item
                        name="quantity"
                        label="Số lượng"
                        rules={[{ required: true, message: 'Vui lòng nhập số lượng' }]}
                    >
                        <InputNumber
                            min={0.1}
                            style={{ width: '100%' }}
                            placeholder="Nhập số lượng"
                            addonAfter={selectedItem?.unit}
                        />
                    </Form.Item>

                    <Form.Item name="unit_price" label="Đơn giá (VNĐ)">
                        <InputNumber
                            min={0}
                            style={{ width: '100%' }}
                            placeholder="Nhập đơn giá (tùy chọn)"
                            formatter={(value) => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                        />
                    </Form.Item>

                    <Form.Item name="notes" label="Ghi chú">
                        <TextArea rows={2} placeholder="Ghi chú..." />
                    </Form.Item>
                </Form>
            </Modal>
        </Card>
    );
};

export default Inventory;
