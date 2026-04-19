import React, { useState } from 'react';
import { Alert, Button, Card, Form, Input, Segmented, Typography, message } from 'antd';
import { LockOutlined, MailOutlined, UserOutlined } from '@ant-design/icons';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const { Title, Paragraph, Text } = Typography;

const AuthPage: React.FC = () => {
  const { user, login, signup } = useAuth();
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [loading, setLoading] = useState(false);
  const [form] = Form.useForm();

  if (user) {
    return <Navigate to="/" replace />;
  }

  const handleSubmit = async (values: { name?: string; email: string; password: string }) => {
    try {
      setLoading(true);

      if (mode === 'signup') {
        await signup(values.name || '', values.email, values.password);
        message.success('Account created successfully');
      } else {
        await login(values.email, values.password);
        message.success('Welcome back');
      }
    } catch (error: any) {
      const fallback = mode === 'signup' ? 'Failed to create account' : 'Failed to login';
      message.error(error?.response?.data?.error || fallback);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-shell">
      <div className="auth-backdrop" />
      <Card className="auth-card glass-card">
        <Text className="eyebrow">Expense Manager</Text>
        <Title level={2} style={{ marginTop: 12, marginBottom: 8 }}>
          Control spending with smarter insights.
        </Title>
        <Paragraph className="muted-text" style={{ marginBottom: 24 }}>
          Secure your account, track monthly budgets, and see recurring expenses before they surprise you.
        </Paragraph>

        <Segmented
          block
          size="large"
          value={mode}
          onChange={(value) => {
            setMode(value as 'login' | 'signup');
            form.resetFields();
          }}
          options={[
            { label: 'Login', value: 'login' },
            { label: 'Sign Up', value: 'signup' },
          ]}
          style={{ marginBottom: 24 }}
        />

        <Alert
          type="info"
          showIcon
          message="JWT-backed authentication is enabled"
          description="Each account stores its own expenses, recurring templates, and monthly budgets."
          style={{ marginBottom: 20 }}
        />

        <Form form={form} layout="vertical" onFinish={handleSubmit} requiredMark={false}>
          {mode === 'signup' && (
            <Form.Item name="name" label="Full Name" rules={[{ required: true, message: 'Please enter your name' }]}>
              <Input size="large" prefix={<UserOutlined />} placeholder="Alex Carter" />
            </Form.Item>
          )}

          <Form.Item
            name="email"
            label="Email"
            rules={[
              { required: true, message: 'Please enter your email' },
              { type: 'email', message: 'Enter a valid email address' },
            ]}
          >
            <Input size="large" prefix={<MailOutlined />} placeholder="name@example.com" />
          </Form.Item>

          <Form.Item
            name="password"
            label="Password"
            rules={[
              { required: true, message: 'Please enter your password' },
              { min: 6, message: 'Password must be at least 6 characters' },
            ]}
          >
            <Input.Password size="large" prefix={<LockOutlined />} placeholder="••••••••" />
          </Form.Item>

          <Button type="primary" htmlType="submit" size="large" block loading={loading} className="gradient-button">
            {mode === 'signup' ? 'Create account' : 'Login'}
          </Button>
        </Form>
      </Card>
    </div>
  );
};

export default AuthPage;
