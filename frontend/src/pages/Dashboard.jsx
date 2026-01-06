import { useState, useEffect } from 'react';
import {
    Row,
    Col,
    Card,
    Statistic,
    List,
    Tag,
    Progress,
    Typography,
    Spin,
    Alert,
    Empty,
} from 'antd';
import {
    EnvironmentOutlined,
    CalendarOutlined,
    CheckCircleOutlined,
    ClockCircleOutlined,
    WarningOutlined,
    InboxOutlined,
    CloudOutlined,
} from '@ant-design/icons';
import {
    AreaChart,
    Area,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
} from 'recharts';
import dayjs from 'dayjs';
import { dashboardAPI } from '../services/api';

const { Title, Text } = Typography;

const Dashboard = () => {
    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState(null);
    const [alerts, setAlerts] = useState([]);
    const [cyclesProgress, setCyclesProgress] = useState([]);
    const [weather, setWeather] = useState(null);
    const [upcomingTasks, setUpcomingTasks] = useState([]);

    useEffect(() => {
        fetchDashboardData();
    }, []);

    const fetchDashboardData = async () => {
        try {
            setLoading(true);
            const [statsRes, alertsRes, progressRes, weatherRes, tasksRes] = await Promise.all([
                dashboardAPI.getStats(),
                dashboardAPI.getAlerts(),
                dashboardAPI.getCyclesProgress(),
                dashboardAPI.getWeather(),
                dashboardAPI.getUpcomingTasks(7),
            ]);

            setStats(statsRes.data);
            setAlerts(alertsRes.data);
            setCyclesProgress(progressRes.data);
            setWeather(weatherRes.data);
            setUpcomingTasks(tasksRes.data);
        } catch (error) {
            console.error('Error fetching dashboard:', error);
        } finally {
            setLoading(false);
        }
    };

    const getAlertIcon = (type) => {
        switch (type) {
            case 'overdue_task':
                return <ClockCircleOutlined style={{ color: '#ff4d4f' }} />;
            case 'low_stock':
                return <InboxOutlined style={{ color: '#faad14' }} />;
            default:
                return <WarningOutlined style={{ color: '#1890ff' }} />;
        }
    };

    const getTaskCategoryColor = (category) => {
        const colors = {
            watering: 'blue',
            fertilizing: 'green',
            pesticide: 'orange',
            harvesting: 'gold',
            maintenance: 'purple',
            other: 'default',
        };
        return colors[category] || 'default';
    };

    const getTaskCategoryLabel = (category) => {
        const labels = {
            watering: 'Tưới nước',
            fertilizing: 'Bón phân',
            pesticide: 'Phun thuốc',
            harvesting: 'Thu hoạch',
            maintenance: 'Bảo dưỡng',
            other: 'Khác',
        };
        return labels[category] || category;
    };

    if (loading) {
        return (
            <div style={{ textAlign: 'center', padding: 100 }}>
                <Spin size="large" />
                <div style={{ marginTop: 16 }}>Đang tải dữ liệu...</div>
            </div>
        );
    }

    return (
        <div>
            <Title level={3} style={{ marginBottom: 24 }}>
                📊 Tổng quan
            </Title>

            {/* Stats Cards */}
            <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
                <Col xs={12} sm={12} md={6}>
                    <Card hoverable>
                        <Statistic
                            title="Khu vực"
                            value={stats?.total_zones || 0}
                            prefix={<EnvironmentOutlined style={{ color: '#52c41a' }} />}
                        />
                    </Card>
                </Col>
                <Col xs={12} sm={12} md={6}>
                    <Card hoverable>
                        <Statistic
                            title="Vụ mùa đang chạy"
                            value={stats?.active_cycles || 0}
                            prefix={<CalendarOutlined style={{ color: '#1890ff' }} />}
                        />
                    </Card>
                </Col>
                <Col xs={12} sm={12} md={6}>
                    <Card hoverable>
                        <Statistic
                            title="Công việc hôm nay"
                            value={stats?.today_tasks || 0}
                            prefix={<CheckCircleOutlined style={{ color: '#722ed1' }} />}
                        />
                    </Card>
                </Col>
                <Col xs={12} sm={12} md={6}>
                    <Card hoverable>
                        <Statistic
                            title="Quá hạn"
                            value={stats?.overdue_tasks || 0}
                            valueStyle={{ color: stats?.overdue_tasks > 0 ? '#ff4d4f' : '#52c41a' }}
                            prefix={<ClockCircleOutlined />}
                        />
                    </Card>
                </Col>
            </Row>

            <Row gutter={[16, 16]}>
                {/* Weather Widget */}
                <Col xs={24} md={8}>
                    <Card
                        title={
                            <span>
                                <CloudOutlined /> Thời tiết
                            </span>
                        }
                        style={{ height: '100%' }}
                    >
                        {weather?.available ? (
                            <div style={{ textAlign: 'center' }}>
                                <img
                                    src={`https://openweathermap.org/img/wn/${weather.icon}@2x.png`}
                                    alt={weather.description}
                                    style={{ width: 80, height: 80 }}
                                />
                                <Title level={2} style={{ margin: 0 }}>
                                    {Math.round(weather.temperature)}°C
                                </Title>
                                <Text type="secondary" style={{ textTransform: 'capitalize' }}>
                                    {weather.description}
                                </Text>
                                <div style={{ marginTop: 16 }}>
                                    <Row gutter={16}>
                                        <Col span={12}>
                                            <Text type="secondary">Độ ẩm</Text>
                                            <br />
                                            <Text strong>{weather.humidity}%</Text>
                                        </Col>
                                        <Col span={12}>
                                            <Text type="secondary">Gió</Text>
                                            <br />
                                            <Text strong>{weather.wind_speed} m/s</Text>
                                        </Col>
                                    </Row>
                                </div>
                            </div>
                        ) : (
                            <Empty description="Chưa cấu hình API thời tiết" />
                        )}
                    </Card>
                </Col>

                {/* Alerts */}
                <Col xs={24} md={16}>
                    <Card
                        title={
                            <span>
                                <WarningOutlined style={{ color: '#faad14' }} /> Cảnh báo
                            </span>
                        }
                        style={{ height: '100%' }}
                    >
                        {alerts.length > 0 ? (
                            <List
                                size="small"
                                dataSource={alerts}
                                renderItem={(item) => (
                                    <List.Item>
                                        <List.Item.Meta
                                            avatar={getAlertIcon(item.type)}
                                            title={item.message}
                                            description={
                                                <Tag color={item.severity === 'high' ? 'red' : 'orange'}>
                                                    {item.severity === 'high' ? 'Cao' : 'Trung bình'}
                                                </Tag>
                                            }
                                        />
                                    </List.Item>
                                )}
                            />
                        ) : (
                            <Alert
                                message="Không có cảnh báo"
                                description="Tất cả đang hoạt động bình thường"
                                type="success"
                                showIcon
                            />
                        )}
                    </Card>
                </Col>
            </Row>

            <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
                {/* Cycles Progress */}
                <Col xs={24} md={12}>
                    <Card title="📈 Tiến độ mùa vụ">
                        {cyclesProgress.length > 0 ? (
                            <List
                                dataSource={cyclesProgress}
                                renderItem={(cycle) => (
                                    <List.Item>
                                        <div style={{ width: '100%' }}>
                                            <div
                                                style={{
                                                    display: 'flex',
                                                    justifyContent: 'space-between',
                                                    marginBottom: 4,
                                                }}
                                            >
                                                <Text strong>{cycle.name}</Text>
                                                <Text type="secondary">{cycle.zone_name}</Text>
                                            </div>
                                            <Progress
                                                percent={Math.round(cycle.progress)}
                                                status={cycle.progress >= 100 ? 'success' : 'active'}
                                                strokeColor={{
                                                    '0%': '#108ee9',
                                                    '100%': '#87d068',
                                                }}
                                            />
                                        </div>
                                    </List.Item>
                                )}
                            />
                        ) : (
                            <Empty description="Chưa có mùa vụ đang chạy" />
                        )}
                    </Card>
                </Col>

                {/* Upcoming Tasks */}
                <Col xs={24} md={12}>
                    <Card title="📋 Công việc sắp tới (7 ngày)">
                        {upcomingTasks.length > 0 ? (
                            <List
                                size="small"
                                dataSource={upcomingTasks}
                                renderItem={(task) => (
                                    <List.Item>
                                        <List.Item.Meta
                                            title={task.title}
                                            description={
                                                <div>
                                                    <Tag color={getTaskCategoryColor(task.category)}>
                                                        {getTaskCategoryLabel(task.category)}
                                                    </Tag>
                                                    <Text type="secondary" style={{ marginLeft: 8 }}>
                                                        {dayjs(task.scheduled_date).format('DD/MM/YYYY')}
                                                    </Text>
                                                </div>
                                            }
                                        />
                                    </List.Item>
                                )}
                            />
                        ) : (
                            <Empty description="Không có công việc sắp tới" />
                        )}
                    </Card>
                </Col>
            </Row>
        </div>
    );
};

export default Dashboard;
