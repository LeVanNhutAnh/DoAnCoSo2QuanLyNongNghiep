import { useState } from 'react';
import { Form, Input, Button, Card, Typography, message, Space } from 'antd';
import { UserOutlined, LockOutlined, MailOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const { Title, Text, Link } = Typography;

const Login = () => {
    const [loading, setLoading] = useState(false);
    const [isRegister, setIsRegister] = useState(false);
    const navigate = useNavigate();
    const { login } = useAuth();

    const onFinish = async (values) => {
        setLoading(true);
        try {
            await login(values.email, values.password);
            message.success('Đăng nhập thành công!');
            navigate('/');
        } catch (error) {
            message.error(error.response?.data?.detail || 'Đăng nhập thất bại');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div
            style={{
                minHeight: '100vh',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'linear-gradient(135deg, #1a472a 0%, #2d5a3d 50%, #4a7c59 100%)',
                padding: 20,
            }}
        >
            <Card
                style={{
                    width: '100%',
                    maxWidth: 420,
                    borderRadius: 16,
                    boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
                }}
                styles={{ body: { padding: '40px 32px' } }}
            >
                <div style={{ textAlign: 'center', marginBottom: 32 }}>
                    <div style={{ fontSize: 48, marginBottom: 8 }}>🌾</div>
                    <Title level={2} style={{ margin: 0, color: '#1a472a' }}>
                        Smart Farm
                    </Title>
                    <Text type="secondary">
                        Hệ thống Quản lý Nông trại Thông minh
                    </Text>
                </div>

                <Form
                    name="login"
                    onFinish={onFinish}
                    layout="vertical"
                    size="large"
                >
                    <Form.Item
                        name="email"
                        rules={[
                            { required: true, message: 'Vui lòng nhập email!' },
                            { type: 'email', message: 'Email không hợp lệ!' },
                        ]}
                    >
                        <Input
                            prefix={<MailOutlined />}
                            placeholder="Email"
                            autoComplete="email"
                        />
                    </Form.Item>

                    <Form.Item
                        name="password"
                        rules={[{ required: true, message: 'Vui lòng nhập mật khẩu!' }]}
                    >
                        <Input.Password
                            prefix={<LockOutlined />}
                            placeholder="Mật khẩu"
                            autoComplete="current-password"
                        />
                    </Form.Item>

                    <Form.Item style={{ marginBottom: 16 }}>
                        <Button
                            type="primary"
                            htmlType="submit"
                            loading={loading}
                            block
                            style={{
                                height: 48,
                                borderRadius: 8,
                                background: 'linear-gradient(135deg, #1a472a 0%, #2d5a3d 100%)',
                                border: 'none',
                                fontSize: 16,
                                fontWeight: 600,
                            }}
                        >
                            Đăng nhập
                        </Button>
                    </Form.Item>
                </Form>

                <div
                    style={{
                        marginTop: 24,
                        padding: 16,
                        background: '#f0f7f0',
                        borderRadius: 8,
                        textAlign: 'center',
                    }}
                >
                    <Text type="secondary" style={{ fontSize: 12 }}>
                        <strong>Tài khoản demo:</strong>
                        <br />
                        admin@farm.vn / admin123
                    </Text>
                </div>
            </Card>
        </div>
    );
};

export default Login;
