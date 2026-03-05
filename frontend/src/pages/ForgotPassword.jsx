import React, { useState } from 'react';
import { Form, Input, Button, Typography, Alert, Result } from 'antd';
import { MailOutlined, ArrowLeftOutlined } from '@ant-design/icons';
import { Link } from 'react-router-dom';
import Header from '../components/Header/Header';
import Footer from '../components/Footer/Footer';

const { Title, Text } = Typography;

export default function ForgotPassword() {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [submitted, setSubmitted] = useState(false);
    const [debugToken, setDebugToken] = useState(null);

    const onFinish = async (values) => {
        setLoading(true);
        setError(null);
        try {
            const response = await fetch('http://localhost:5000/api/auth/forgot-password', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(values),
            });
            const data = await response.json();
            if (data.success) {
                setSubmitted(true);
                // In demo mode, we show the token since we don't send emails
                if (data.resetToken) setDebugToken(data.resetToken);
            } else {
                setError(data.error || "Something went wrong");
            }
        } catch (err) {
            setError("Failed to connect to server");
        } finally {
            setLoading(false);
        }
    };

    if (submitted) {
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
                            title="Reset Link Generated"
                            subTitle="An email would be sent to your inbox. For this demo, use the link below:"
                            extra={[
                                debugToken && (
                                    <div key="debug" className="bg-slate-50 p-3 rounded border border-slate-200 mb-4 text-left">
                                        <Text type="secondary" className="text-[10px] uppercase font-bold block mb-1">Demo Reset Link:</Text>
                                        <Link to={`/reset-password/${debugToken}`} className="text-blue-600 font-mono text-xs break-all">
                                            {window.location.origin}/reset-password/{debugToken}
                                        </Link>
                                    </div>
                                ),
                                <Button type="primary" key="login">
                                    <Link to="/login">Back to Login</Link>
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
                        <Link to="/login" className="text-slate-500 hover:text-blue-600 flex items-center gap-2 text-sm font-bold transition-colors mb-6">
                            <ArrowLeftOutlined className="text-xs" /> Back to Sign In
                        </Link>
                        <Title level={2} className="!mb-2 !text-slate-800 tracking-tight !font-black">Forgot Password?</Title>
                        <Text className="text-slate-500 text-sm font-medium">Enter your registered email and we'll send you a reset link.</Text>
                    </div>

                    {error && <Alert message={error} type="error" showIcon className="mb-6 rounded-lg" />}

                    <Form layout="vertical" onFinish={onFinish} size="large" requiredMark={false}>
                        <Form.Item
                            name="email"
                            label={<span className="text-sm font-bold text-slate-700">Official Email Address</span>}
                            rules={[{ required: true, message: 'Please input your email!' }, { type: 'email' }]}
                        >
                            <Input prefix={<MailOutlined className="text-slate-400" />} placeholder="name@institution.edu" className="h-12 rounded-lg bg-slate-50 border-slate-200" />
                        </Form.Item>

                        <Button type="primary" htmlType="submit" loading={loading} block className="h-12 bg-blue-600 hover:bg-blue-500 font-bold rounded-lg shadow-lg border-0 mt-2">
                            Send reset link
                        </Button>
                    </Form>
                </div>
            </div>
            <Footer />
        </div>
    );
}
