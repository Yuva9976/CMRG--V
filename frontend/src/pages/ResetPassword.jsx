import React, { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Form, Input, Button, Typography, Alert, Result } from 'antd';
import { LockOutlined, SafetyCertificateOutlined } from '@ant-design/icons';
import Header from '../components/Header/Header';
import Footer from '../components/Footer/Footer';

const { Title, Text } = Typography;

export default function ResetPassword() {
    const { token } = useParams();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [success, setSuccess] = useState(false);

    const onFinish = async (values) => {
        setLoading(true);
        setError(null);
        try {
            const response = await fetch(`http://localhost:5000/api/auth/reset-password/${token}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ password: values.password }),
            });
            const data = await response.json();
            if (data.success) {
                setSuccess(true);
            } else {
                setError(data.error || "Token invalid or expired");
            }
        } catch (err) {
            setError("Failed to connect to server");
        } finally {
            setLoading(false);
        }
    };

    if (success) {
        return (
            <div className="min-h-screen flex flex-col font-sans bg-slate-50 relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-blue-100 via-indigo-50 to-purple-100 opacity-60 z-0 pointer-events-none"></div>
                <div className="absolute top-[10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-blue-400/20 blur-[120px] pointer-events-none z-0"></div>
                <div className="absolute bottom-[10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-cyan-400/20 blur-[120px] pointer-events-none z-0"></div>

                <Header />

                <div className="flex-1 flex items-center justify-center p-4 relative z-10 my-8 py-8">
                    <div className="max-w-md w-full bg-white/90 backdrop-blur-xl p-8 rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.08)] border border-white text-center relative z-10 animate-fade-in-up">
                        <Result
                            status="success"
                            title="Password Updated Successfully"
                            subTitle="Your password has been reset. You can now use your new password to sign in."
                            extra={[
                                <Button type="primary" key="login" block className="h-12 bg-blue-600 border-0 rounded-lg">
                                    <Link to="/login">Go to Login</Link>
                                </Button>
                            ]}
                        />
                    </div>
                </div>
                <Footer />
            </div>
        );
    }

    return (
        <div className="min-h-screen flex flex-col font-sans bg-slate-50 relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-blue-100 via-indigo-50 to-purple-100 opacity-60 z-0 pointer-events-none"></div>
            <div className="absolute top-[10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-blue-400/20 blur-[120px] pointer-events-none z-0"></div>
            <div className="absolute bottom-[10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-cyan-400/20 blur-[120px] pointer-events-none z-0"></div>

            <Header />

            <div className="flex-1 flex items-center justify-center p-4 sm:p-8 relative z-10 my-8 py-8">
                <div className="max-w-md w-full bg-white/90 backdrop-blur-xl p-8 sm:p-10 rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.08)] border border-white relative z-10 animate-fade-in-up">
                    <div className="mb-8">
                        <div className="w-12 h-12 bg-emerald-100 rounded-xl flex items-center justify-center text-emerald-600 mb-6">
                            <SafetyCertificateOutlined className="text-2xl" />
                        </div>
                        <Title level={2} className="!mb-2 !text-slate-800 tracking-tight !font-black">Set New Password</Title>
                        <Text className="text-slate-500 text-sm font-medium">Please enter and confirm your new account password.</Text>
                    </div>

                    {error && <Alert message={error} type="error" showIcon className="mb-6 rounded-lg" />}

                    <Form layout="vertical" onFinish={onFinish} size="large" requiredMark={false}>
                        <Form.Item
                            name="password"
                            label={<span className="text-sm font-bold text-slate-700">New Password</span>}
                            rules={[{ required: true, message: 'Please input your new password!' }, { min: 6, message: 'Password must be at least 6 characters' }]}
                        >
                            <Input.Password prefix={<LockOutlined className="text-slate-400" />} placeholder="••••••••" className="h-12 rounded-lg bg-slate-50 border-slate-200" />
                        </Form.Item>

                        <Form.Item
                            name="confirm"
                            label={<span className="text-sm font-bold text-slate-700">Confirm New Password</span>}
                            dependencies={['password']}
                            rules={[
                                { required: true, message: 'Please confirm your password!' },
                                ({ getFieldValue }) => ({
                                    validator(_, value) {
                                        if (!value || getFieldValue('password') === value) {
                                            return Promise.resolve();
                                        }
                                        return Promise.reject(new Error('Passwords do not match!'));
                                    },
                                }),
                            ]}
                        >
                            <Input.Password prefix={<LockOutlined className="text-slate-400" />} placeholder="••••••••" className="h-12 rounded-lg bg-slate-50 border-slate-200" />
                        </Form.Item>

                        <Button type="primary" htmlType="submit" loading={loading} block className="h-12 bg-blue-600 hover:bg-blue-500 font-bold rounded-lg shadow-lg border-0 mt-2">
                            Update Password
                        </Button>
                    </Form>
                </div>
            </div>
            <Footer />
        </div>
    );
}
