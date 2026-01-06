import { useState, useEffect } from 'react';
import {
    Calendar,
    Badge,
    Card,
    Modal,
    Form,
    Input,
    Select,
    DatePicker,
    message,
    Typography,
    Tag,
    List,
    Button,
    Space,
    Spin,
} from 'antd';
import { CheckCircleOutlined, ClockCircleOutlined, ExclamationCircleOutlined } from '@ant-design/icons';
import { tasksAPI, cyclesAPI } from '../services/api';
import dayjs from 'dayjs';

const { Title, Text } = Typography;
const { TextArea } = Input;

const statusColors = {
    pending: '#1890ff',
    in_progress: '#722ed1',
    completed: '#52c41a',
    overdue: '#ff4d4f',
    cancelled: '#d9d9d9',
};

const statusLabels = {
    pending: 'Chờ thực hiện',
    in_progress: 'Đang làm',
    completed: 'Hoàn thành',
    overdue: 'Quá hạn',
    cancelled: 'Đã hủy',
};

const categoryLabels = {
    watering: 'Tưới nước',
    fertilizing: 'Bón phân',
    pesticide: 'Phun thuốc',
    harvesting: 'Thu hoạch',
    maintenance: 'Bảo dưỡng',
    other: 'Khác',
};

const TaskCalendar = () => {
    const [tasks, setTasks] = useState([]);
    const [cycles, setCycles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedDate, setSelectedDate] = useState(dayjs());
    const [selectedTasks, setSelectedTasks] = useState([]);
    const [modalVisible, setModalVisible] = useState(false);
    const [detailModalVisible, setDetailModalVisible] = useState(false);
    const [selectedTask, setSelectedTask] = useState(null);
    const [form] = Form.useForm();

    useEffect(() => {
        fetchCycles();
    }, []);

    useEffect(() => {
        fetchTasks(selectedDate.month() + 1, selectedDate.year());
    }, [selectedDate]);

    const fetchCycles = async () => {
        try {
            const response = await cyclesAPI.getAll({ status: 'active' });
            setCycles(response.data);
        } catch (error) {
            console.error('Error fetching cycles:', error);
        }
    };

    const fetchTasks = async (month, year) => {
        try {
            setLoading(true);
            const response = await tasksAPI.getCalendar(month, year);
            setTasks(response.data);
        } catch (error) {
            message.error('Lỗi khi tải dữ liệu');
        } finally {
            setLoading(false);
        }
    };

    const getTasksForDate = (date) => {
        const dateStr = date.format('YYYY-MM-DD');
        return tasks.filter((task) => {
            const taskDate = dayjs(task.scheduled_date).format('YYYY-MM-DD');
            return taskDate === dateStr;
        });
    };

    const dateCellRender = (date) => {
        const dateTasks = getTasksForDate(date);
        if (dateTasks.length === 0) return null;

        return (
            <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                {dateTasks.slice(0, 3).map((task) => (
                    <li key={task.id} style={{ marginBottom: 2 }}>
                        <Badge
                            color={statusColors[task.status]}
                            text={
                                <Text
                                    ellipsis
                                    style={{ fontSize: 11, cursor: 'pointer' }}
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleTaskClick(task);
                                    }}
                                >
                                    {task.title}
                                </Text>
                            }
                        />
                    </li>
                ))}
                {dateTasks.length > 3 && (
                    <li>
                        <Text type="secondary" style={{ fontSize: 11 }}>
                            +{dateTasks.length - 3} công việc khác
                        </Text>
                    </li>
                )}
            </ul>
        );
    };

    const handleDateSelect = (date) => {
        setSelectedDate(date);
        const dateTasks = getTasksForDate(date);
        setSelectedTasks(dateTasks);
        if (dateTasks.length > 0) {
            setModalVisible(true);
        }
    };

    const handleTaskClick = (task) => {
        setSelectedTask(task);
        setDetailModalVisible(true);
    };

    const handleUpdateStatus = async (taskId, newStatus) => {
        try {
            await tasksAPI.update(taskId, { status: newStatus });
            message.success('Cập nhật trạng thái thành công');
            fetchTasks(selectedDate.month() + 1, selectedDate.year());
            setDetailModalVisible(false);
        } catch (error) {
            message.error('Có lỗi xảy ra');
        }
    };

    const onPanelChange = (date) => {
        setSelectedDate(date);
    };

    return (
        <Card>
            <Title level={4} style={{ marginBottom: 16 }}>📆 Lịch công việc</Title>

            <Spin spinning={loading}>
                <Calendar
                    dateCellRender={dateCellRender}
                    onSelect={handleDateSelect}
                    onPanelChange={onPanelChange}
                />
            </Spin>

            {/* Tasks List Modal */}
            <Modal
                title={`Công việc ngày ${selectedDate.format('DD/MM/YYYY')}`}
                open={modalVisible}
                onCancel={() => setModalVisible(false)}
                footer={null}
                width={600}
            >
                <List
                    dataSource={selectedTasks}
                    renderItem={(task) => (
                        <List.Item
                            actions={[
                                <Button
                                    type="link"
                                    onClick={() => {
                                        setModalVisible(false);
                                        handleTaskClick(task);
                                    }}
                                >
                                    Chi tiết
                                </Button>,
                            ]}
                        >
                            <List.Item.Meta
                                avatar={
                                    <Badge color={statusColors[task.status]} />
                                }
                                title={task.title}
                                description={
                                    <Space>
                                        <Tag>{categoryLabels[task.category] || task.category}</Tag>
                                        <Tag color={statusColors[task.status]}>
                                            {statusLabels[task.status]}
                                        </Tag>
                                        {task.cycle_name && (
                                            <Text type="secondary">{task.cycle_name}</Text>
                                        )}
                                    </Space>
                                }
                            />
                        </List.Item>
                    )}
                />
            </Modal>

            {/* Task Detail Modal */}
            <Modal
                title="Chi tiết công việc"
                open={detailModalVisible}
                onCancel={() => setDetailModalVisible(false)}
                footer={null}
                width={500}
            >
                {selectedTask && (
                    <div>
                        <Title level={5}>{selectedTask.title}</Title>

                        <Space direction="vertical" style={{ width: '100%' }}>
                            <div>
                                <Text type="secondary">Mùa vụ: </Text>
                                <Text>{selectedTask.cycle_name || '-'}</Text>
                            </div>

                            <div>
                                <Text type="secondary">Ngày thực hiện: </Text>
                                <Text>{dayjs(selectedTask.scheduled_date).format('DD/MM/YYYY')}</Text>
                            </div>

                            <div>
                                <Text type="secondary">Loại công việc: </Text>
                                <Tag>{categoryLabels[selectedTask.category] || selectedTask.category}</Tag>
                            </div>

                            <div>
                                <Text type="secondary">Trạng thái: </Text>
                                <Tag color={statusColors[selectedTask.status]}>
                                    {statusLabels[selectedTask.status]}
                                </Tag>
                            </div>

                            {selectedTask.description && (
                                <div>
                                    <Text type="secondary">Mô tả: </Text>
                                    <Text>{selectedTask.description}</Text>
                                </div>
                            )}

                            {selectedTask.assigned_name && (
                                <div>
                                    <Text type="secondary">Người thực hiện: </Text>
                                    <Text>{selectedTask.assigned_name}</Text>
                                </div>
                            )}

                            <div style={{ marginTop: 16, borderTop: '1px solid #f0f0f0', paddingTop: 16 }}>
                                <Text strong>Cập nhật trạng thái:</Text>
                                <div style={{ marginTop: 8 }}>
                                    <Space wrap>
                                        {selectedTask.status !== 'completed' && (
                                            <Button
                                                type="primary"
                                                icon={<CheckCircleOutlined />}
                                                onClick={() => handleUpdateStatus(selectedTask.id, 'completed')}
                                            >
                                                Hoàn thành
                                            </Button>
                                        )}
                                        {selectedTask.status === 'pending' && (
                                            <Button
                                                icon={<ClockCircleOutlined />}
                                                onClick={() => handleUpdateStatus(selectedTask.id, 'in_progress')}
                                            >
                                                Đang làm
                                            </Button>
                                        )}
                                    </Space>
                                </div>
                            </div>
                        </Space>
                    </div>
                )}
            </Modal>
        </Card>
    );
};

export default TaskCalendar;
