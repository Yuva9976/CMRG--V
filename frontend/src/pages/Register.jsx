import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Form, Input, Button, Select, Alert, Typography, Segmented, message } from 'antd';
import {
    UserOutlined,
    MailOutlined,
    LockOutlined,
    PhoneOutlined,
    BankOutlined,
    SafetyCertificateOutlined,
    RightOutlined,
    TeamOutlined,
    SolutionOutlined
} from '@ant-design/icons';
import Header from '../components/Header/Header';
import Footer from '../components/Footer/Footer';

const { Title, Text } = Typography;
const { Option } = Select;

export default function Register() {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [institutions, setInstitutions] = useState([]);
    const [fetchingInstitutions, setFetchingInstitutions] = useState(true);

    useEffect(() => {
        const fetchInstitutions = async () => {
            try {
                const response = await fetch('http://localhost:5000/api/auth/institutions');
                const data = await response.json();
                if (data.success) {
                    setInstitutions(data.institutions);
                }
            } catch (err) {
                console.error("Failed to fetch institutions", err);
            } finally {
                setFetchingInstitutions(false);
            }
        };
        fetchInstitutions();
    }, []);

    const onFinish = async (values) => {
        setLoading(true);
        setError(null);

        try {
            const response = await fetch('http://localhost:5000/api/auth/signup', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name: values.name,
                    email: values.email,
                    mobile_number: values.mobile,
                    role: values.role,
                    institution_id: values.institution,
                    password: values.password
                }),
            });

            const data = await response.json();

            if (data.success) {
                message.success("Registration successful! Please login.");
                navigate('/login');
            } else {
                setError(data.error || "Registration failed");
            }
        } catch (err) {
            setError("Connection to server failed. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex flex-col font-sans bg-slate-50 relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-blue-100 via-indigo-50 to-purple-100 opacity-60 pointer-events-none z-0"></div>
            <div className="absolute top-[10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-blue-400/20 blur-[120px] pointer-events-none z-0"></div>
            <div className="absolute bottom-[10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-cyan-400/20 blur-[120px] pointer-events-none z-0"></div>

            <Header />

            <div className="flex-1 flex items-center justify-center relative p-4 sm:p-8 z-10 my-8 py-8">
                <div className="max-w-2xl w-full bg-white/90 backdrop-blur-xl rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.08)] border border-white overflow-hidden relative z-10 my-8 animate-fade-in-up">
                    <div className="p-8 sm:p-10">
                        <div className="flex flex-col items-center text-center mb-10">
                            <div className="w-16 h-16 bg-blue-50/80 rounded-2xl flex items-center justify-center border border-blue-100/50 mb-4 shadow-sm">
                                <SafetyCertificateOutlined className="text-3xl text-blue-600" />
                            </div>
                            <Title level={2} className="!mb-1 !text-slate-800 tracking-tight !font-extrabold">Create Account</Title>
                            <Text className="text-slate-500 font-medium text-lg">Official CMRG Registration Checkpoint</Text>
                        </div>

                        {error && (
                            <Alert message={error} type="error" showIcon className="mb-8 rounded-xl border-red-200" />
                        )}

                        <Form
                            name="register_form"
                            layout="horizontal"
                            labelAlign="left"
                            labelCol={{ span: 7 }}
                            wrapperCol={{ span: 17 }}
                            onFinish={onFinish}
                            size="large"
                            requiredMark={false}
                            initialValues={{ role: 'Faculty_PI' }}
                            className="font-medium"
                        >
                            <Form.Item name="role" label={<span className="font-semibold text-slate-700 text-lg">App Role</span>} rules={[{ required: true }]}>
                                <Segmented
                                    block
                                    options={[
                                        { label: <span className="text-lg">Faculty PI</span>, value: 'Faculty_PI' },
                                        { label: <span className="text-lg">Student PI</span>, value: 'Student_PI' }
                                    ]}
                                    className="p-1 bg-slate-100 rounded-xl custom-segmented border border-slate-200"
                                />
                            </Form.Item>

                            <Form.Item name="name" label={<span className="font-semibold text-slate-700 text-lg">Full Name</span>} rules={[{ required: true, message: 'Required' }]}>
                                <Input prefix={<UserOutlined className="text-slate-400 mr-1 text-lg" />} placeholder="Dr. John Doe" className="rounded-xl border-slate-200 hover:border-blue-400 focus:border-blue-500 text-lg py-2" />
                            </Form.Item>

                            <Form.Item name="email" label={<span className="font-semibold text-slate-700 text-lg">Official Email</span>} rules={[{ required: true, message: 'Required' }, { type: 'email', message: 'Invalid email' }]}>
                                <Input prefix={<MailOutlined className="text-slate-400 mr-1 text-lg" />} placeholder="name@institution.edu" className="rounded-xl border-slate-200 hover:border-blue-400 focus:border-blue-500 text-lg py-2" />
                            </Form.Item>

                            <Form.Item name="mobile" label={<span className="font-semibold text-slate-700 text-lg">Mobile No.</span>} rules={[{ required: true, message: 'Required' }]}>
                                <Input prefix={<PhoneOutlined className="text-slate-400 mr-1 text-lg" />} placeholder="+91 98765 43210" className="rounded-xl border-slate-200 hover:border-blue-400 focus:border-blue-500 text-lg py-2" />
                            </Form.Item>

                            <Form.Item name="institution" label={<span className="font-semibold text-slate-700 text-lg">Institution</span>} rules={[{ required: true, message: 'Required' }]}>
                                <Select
                                    showSearch
                                    placeholder={<span className="text-lg">Search your Institution...</span>}
                                    className="w-full text-lg h-12"
                                    popupClassName="rounded-xl shadow-lg border border-slate-100"
                                    loading={fetchingInstitutions}
                                    optionFilterProp="children"
                                    filterOption={(input, option) =>
                                        (option?.label ?? '').toLowerCase().includes(input.toLowerCase())
                                    }
                                    options={institutions.map(inst => ({
                                        value: inst.id,
                                        label: <span className="text-lg">{inst.name} ({inst.type})</span>
                                    }))}
                                />
                            </Form.Item>

                            <Form.Item name="password" label={<span className="font-semibold text-slate-700 text-lg">Password</span>} rules={[{ required: true, message: 'Required' }]}>
                                <Input.Password prefix={<LockOutlined className="text-slate-400 mr-1 text-lg" />} placeholder="••••••••" className="rounded-xl border-slate-200 hover:border-blue-400 focus:border-blue-500 text-lg py-2" />
                            </Form.Item>

                            <Form.Item name="confirm" label={<span className="font-semibold text-slate-700 text-lg">Confirm Auth</span>} dependencies={['password']} rules={[
                                { required: true, message: 'Required' },
                                ({ getFieldValue }) => ({
                                    validator(_, value) {
                                        if (!value || getFieldValue('password') === value) {
                                            return Promise.resolve();
                                        }
                                        return Promise.reject(new Error('Passwords mismatch!'));
                                    },
                                }),
                            ]}>
                                <Input.Password prefix={<LockOutlined className="text-slate-400 mr-1 text-lg" />} placeholder="••••••••" className="rounded-xl border-slate-200 hover:border-blue-400 focus:border-blue-500 text-lg py-2" />
                            </Form.Item>

                            <Form.Item className="mt-10 mb-0 wrapper-full">
                                <Button type="primary" htmlType="submit" loading={loading} block className="bg-blue-600 hover:bg-blue-500 font-bold h-14 text-lg rounded-xl shadow-[0_4px_14px_0_rgba(37,99,235,0.39)] hover:shadow-[0_6px_20px_rgba(37,99,235,0.23)] transition-all border-0">
                                    {!loading && <span>Complete Registration</span>}
                                </Button>
                            </Form.Item>

                            <div className="text-center mt-6">
                                <Text className="text-slate-500 text-lg">Already registered? </Text>
                                <Link to="/login" className="text-blue-600 font-bold hover:underline text-lg">Sign In here</Link>
                            </div>
                        </Form>
                    </div>
                    <div className="bg-slate-50/80 backdrop-blur-md border-t border-slate-100 p-4 text-center">
                        <Text className="text-[11px] text-slate-400 font-bold tracking-widest uppercase">Government of Tamil Nadu</Text>
                    </div>
                </div>
            </div>
            <Footer />
        </div>
    );
}
