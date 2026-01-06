import { useState } from 'react';
import { Layout, Menu, Button, Avatar, Dropdown, Space, Typography } from 'antd';
import {
    DashboardOutlined,
    EnvironmentOutlined,
    AppstoreOutlined,
    CalendarOutlined,
    InboxOutlined,
    FileTextOutlined,
    UserOutlined,
    LogoutOutlined,
    MenuFoldOutlined,
    MenuUnfoldOutlined,
} from '@ant-design/icons';
import { useNavigate, useLocation, Outlet } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const { Header, Sider, Content } = Layout;
const { Text } = Typography;

const MainLayout = () => {
    const [collapsed, setCollapsed] = useState(false);
    const navigate = useNavigate();
    const location = useLocation();
    const { user, logout } = useAuth();

    const menuItems = [
        {
            key: '/',
            icon: <DashboardOutlined />,
            label: 'Tổng quan',
        },
        {
            key: 'farm',
            icon: <EnvironmentOutlined />,
            label: 'Quản lý Nông trại',
            children: [
                { key: '/zones', label: 'Khu vực/Vườn' },
                { key: '/crops', label: 'Cây trồng & Giống' },
            ],
        },
        {
            key: 'production',
            icon: <AppstoreOutlined />,
            label: 'Quản lý Sản xuất',
            children: [
                { key: '/cycles', label: 'Kế hoạch mùa vụ' },
                { key: '/calendar', label: 'Lịch công việc' },
            ],
        },
        {
            key: 'inventory',
            icon: <InboxOutlined />,
            label: 'Quản lý Kho',
            children: [
                { key: '/inventory/inputs', label: 'Kho vật tư' },
                { key: '/inventory/outputs', label: 'Kho thành phẩm' },
            ],
        },
        {
            key: '/reports',
            icon: <FileTextOutlined />,
            label: 'Báo cáo',
        },
    ];

    const userMenu = {
        items: [
            {
                key: 'profile',
                icon: <UserOutlined />,
                label: 'Thông tin cá nhân',
            },
            {
                type: 'divider',
            },
            {
                key: 'logout',
                icon: <LogoutOutlined />,
                label: 'Đăng xuất',
                danger: true,
            },
        ],
        onClick: ({ key }) => {
            if (key === 'logout') {
                logout();
                navigate('/login');
            }
        },
    };

    const handleMenuClick = ({ key }) => {
        navigate(key);
    };

    return (
        <Layout style={{ minHeight: '100vh' }}>
            <Sider
                trigger={null}
                collapsible
                collapsed={collapsed}
                breakpoint="lg"
                onBreakpoint={(broken) => setCollapsed(broken)}
                style={{
                    overflow: 'auto',
                    height: '100vh',
                    position: 'fixed',
                    left: 0,
                    top: 0,
                    bottom: 0,
                    background: 'linear-gradient(180deg, #1a472a 0%, #2d5a3d 100%)',
                }}
            >
                <div
                    style={{
                        height: 64,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        borderBottom: '1px solid rgba(255,255,255,0.1)',
                    }}
                >
                    <Text
                        strong
                        style={{
                            color: '#fff',
                            fontSize: collapsed ? 16 : 18,
                            whiteSpace: 'nowrap',
                        }}
                    >
                        {collapsed ? '🌾' : '🌾 Smart Farm'}
                    </Text>
                </div>
                <Menu
                    theme="dark"
                    mode="inline"
                    selectedKeys={[location.pathname]}
                    defaultOpenKeys={['farm', 'production', 'inventory']}
                    items={menuItems}
                    onClick={handleMenuClick}
                    style={{
                        background: 'transparent',
                        borderRight: 0,
                    }}
                />
            </Sider>
            <Layout style={{ marginLeft: collapsed ? 80 : 200, transition: 'margin-left 0.2s' }}>
                <Header
                    style={{
                        padding: '0 24px',
                        background: '#fff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        boxShadow: '0 1px 4px rgba(0,0,0,0.08)',
                        position: 'sticky',
                        top: 0,
                        zIndex: 10,
                    }}
                >
                    <Button
                        type="text"
                        icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
                        onClick={() => setCollapsed(!collapsed)}
                        style={{ fontSize: 16 }}
                    />
                    <Dropdown menu={userMenu} placement="bottomRight">
                        <Space style={{ cursor: 'pointer' }}>
                            <Avatar
                                style={{ backgroundColor: '#1a472a' }}
                                icon={<UserOutlined />}
                            />
                            <Text>{user?.full_name || 'Người dùng'}</Text>
                        </Space>
                    </Dropdown>
                </Header>
                <Content
                    style={{
                        margin: 24,
                        padding: 24,
                        minHeight: 280,
                        background: '#f5f5f5',
                        borderRadius: 8,
                    }}
                >
                    <Outlet />
                </Content>
            </Layout>
        </Layout>
    );
};

export default MainLayout;
