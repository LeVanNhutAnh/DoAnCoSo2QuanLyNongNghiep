import { Card, Typography, Alert, Row, Col, Statistic } from 'antd';
import { FileTextOutlined, DollarOutlined, LineChartOutlined } from '@ant-design/icons';

const { Title, Text, Paragraph } = Typography;

const Reports = () => {
    return (
        <Card>
            <Title level={4}>📊 Báo cáo</Title>

            <Alert
                message="Tính năng đang phát triển"
                description="Module báo cáo chi phí và năng suất sẽ được hoàn thiện trong phiên bản tiếp theo."
                type="info"
                showIcon
                style={{ marginBottom: 24 }}
            />

            <Row gutter={[16, 16]}>
                <Col xs={24} md={8}>
                    <Card hoverable>
                        <Statistic
                            title="Báo cáo Chi phí"
                            value="Coming Soon"
                            prefix={<DollarOutlined />}
                        />
                        <Paragraph type="secondary" style={{ marginTop: 8 }}>
                            Tổng hợp chi phí vật tư, nhân công theo từng vụ mùa
                        </Paragraph>
                    </Card>
                </Col>
                <Col xs={24} md={8}>
                    <Card hoverable>
                        <Statistic
                            title="Báo cáo Năng suất"
                            value="Coming Soon"
                            prefix={<LineChartOutlined />}
                        />
                        <Paragraph type="secondary" style={{ marginTop: 8 }}>
                            So sánh năng suất giữa các vụ mùa và khu vực
                        </Paragraph>
                    </Card>
                </Col>
                <Col xs={24} md={8}>
                    <Card hoverable>
                        <Statistic
                            title="Truy xuất nguồn gốc"
                            value="Coming Soon"
                            prefix={<FileTextOutlined />}
                        />
                        <Paragraph type="secondary" style={{ marginTop: 8 }}>
                            Tạo mã QR truy xuất nguồn gốc sản phẩm
                        </Paragraph>
                    </Card>
                </Col>
            </Row>
        </Card>
    );
};

export default Reports;
