import React, { useEffect, useMemo, useState } from 'react';
import { Badge, Button, Empty, Layout, List, Menu, Popover, Space, Typography } from 'antd';
import {
  BellOutlined,
  DashboardOutlined,
  LineChartOutlined,
  LogoutOutlined,
  MoonOutlined,
  PlusOutlined,
  TransactionOutlined,
} from '@ant-design/icons';
import { useLocation, useNavigate } from 'react-router-dom';
import AddExpenseModal from '../AddExpenseModal';
import api from '../../services/api';
import type { AppNotification, DashboardSummary } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useThemeMode } from '../../context/ThemeContext';

const { Header, Sider, Content } = Layout;
const { Text, Title } = Typography;

interface AppLayoutProps {
  children: React.ReactNode;
}

const AppLayout: React.FC<AppLayoutProps> = ({ children }) => {
  const [collapsed, setCollapsed] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();
  const { mode, toggleMode } = useThemeMode();

  const menuItems = useMemo(
    () => [
      { key: '/', icon: <DashboardOutlined />, label: 'Dashboard' },
      { key: '/transactions', icon: <TransactionOutlined />, label: 'Transactions' },
      { key: '/analytics', icon: <LineChartOutlined />, label: 'Analytics' },
    ],
    [],
  );

  const refreshNotifications = async () => {
    try {
      const response = await api.get<DashboardSummary>('/expenses/summary');
      setNotifications(response.data.notifications);
    } catch {
      setNotifications([]);
    }
  };

  useEffect(() => {
    refreshNotifications();
    const handler = () => {
      refreshNotifications();
    };

    window.addEventListener('expenses-updated', handler);
    window.addEventListener('budget-updated', handler);

    return () => {
      window.removeEventListener('expenses-updated', handler);
      window.removeEventListener('budget-updated', handler);
    };
  }, []);

  return (
    <Layout className="app-shell">
      <Sider
        collapsible
        collapsed={collapsed}
        onCollapse={(value) => setCollapsed(value)}
        theme="dark"
        className="glass-panel sidebar-shell"
        width={260}
      >
        <div className="brand-block">
          <div className="brand-mark">E</div>
          {!collapsed && (
            <div>
              <Title level={4} style={{ margin: 0 }}>
                ExpenseX
              </Title>
              <Text className="muted-text">Premium spending intelligence</Text>
            </div>
          )}
        </div>

        <Menu
          mode="inline"
          theme="dark"
          selectedKeys={[location.pathname]}
          items={menuItems}
          onClick={({ key }) => navigate(key)}
          style={{ background: 'transparent', border: 'none' }}
        />

        {!collapsed && (
          <div className="sidebar-footnote">
            <Text className="muted-text">Signed in as</Text>
            <Title level={5} style={{ marginTop: 6, marginBottom: 0 }}>
              {user?.name}
            </Title>
          </div>
        )}
      </Sider>

      <Layout style={{ background: 'transparent' }}>
        <Header className="glass-panel topbar-shell">
          <div>
            <Text className="eyebrow">
              {mode === 'midnight' ? 'Midnight theme' : 'Nebula theme'}
            </Text>
            <Title level={3} style={{ margin: 0 }}>
              {menuItems.find((item) => item.key === location.pathname)?.label || 'Expense Manager'}
            </Title>
          </div>

          <Space size="middle" wrap>
            <Popover
              trigger="click"
              placement="bottomRight"
              content={
                notifications.length > 0 ? (
                  <List
                    size="small"
                    dataSource={notifications}
                    renderItem={(item) => (
                      <List.Item>
                        <div style={{ maxWidth: 320 }}>
                          <Text strong>{item.title}</Text>
                          <div className="muted-text" style={{ marginTop: 4 }}>
                            {item.description}
                          </div>
                        </div>
                      </List.Item>
                    )}
                  />
                ) : (
                  <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No alerts right now" />
                )
              }
            >
              <Badge count={notifications.length} size="small">
                <Button icon={<BellOutlined />} shape="circle" size="large" className="glass-button" />
              </Badge>
            </Popover>

            <Button
              icon={<MoonOutlined />}
              size="large"
              className="glass-button"
              onClick={toggleMode}
            >
              {mode === 'midnight' ? 'Switch accent' : 'Switch accent'}
            </Button>

            <Button
              type="primary"
              icon={<PlusOutlined />}
              size="large"
              className="gradient-button"
              onClick={() => setIsAddModalOpen(true)}
            >
              Add Expense
            </Button>

            <Button icon={<LogoutOutlined />} size="large" className="glass-button" onClick={logout}>
              Logout
            </Button>
          </Space>
        </Header>

        <Content className="content-shell">
          <div className="glass-panel page-panel">{children}</div>
        </Content>
      </Layout>

      <AddExpenseModal
        open={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSuccess={() => {
          window.dispatchEvent(new Event('expenses-updated'));
        }}
      />
    </Layout>
  );
};

export default AppLayout;
