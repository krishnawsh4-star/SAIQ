import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth, DEMO_CREDENTIALS } from '../../context/AuthContext';
import { ArrowRight, Lock, Mail, ShieldCheck, UserCheck, Sparkles, BookOpen } from 'lucide-react';
import Badge from '../../components/common/Badge';

export const LoginPage = () => {
  const { login, quickLogin } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('aarav@saiq.edu');
  const [password, setPassword] = useState('Demo@123');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    try {
      setIsLoading(true);
      await login(email, password);
      navigate('/dashboard');
    } catch (err) {
      setErrorMsg(err.message || 'Authentication failed. Please verify credentials.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDemoClick = async (key) => {
    setErrorMsg('');
    try {
      setIsLoading(true);
      await quickLogin(key);
      navigate('/dashboard');
    } catch (err) {
      setErrorMsg(err.message || 'Demo login failed');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F8F5] flex flex-col justify-between p-4 sm:p-6 lg:p-8 text-ink selection:bg-[#8B967A]/30 selection:text-ink">
      {/* Top Editorial Brand Bar */}
      <header className="max-w-7xl w-full mx-auto flex items-center justify-between py-2 border-b border-[#DDE1D8]">
        <div className="flex items-center space-x-2">
          <span className="font-serif text-2xl font-bold tracking-tight text-ink">SAIQ</span>
          <span className="w-1.5 h-1.5 rounded-full bg-[#8B967A] inline-block" />
          <span className="hidden sm:inline text-xs text-ink-muted uppercase tracking-wider font-semibold ml-2">
            Smart Attendance IQ
          </span>
        </div>

        <div className="text-right">
          <p className="editorial-kicker text-[10px]">St. Jude College of Engineering</p>
          <p className="text-[11px] text-ink-muted">Academic Intelligence Suite</p>
        </div>
      </header>

      {/* Main Container */}
      <div className="max-w-5xl w-full mx-auto my-auto py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Left Column: Product Vision & Editorial Prose */}
          <div className="lg:col-span-6 space-y-6">
            <div>
              <p className="editorial-kicker mb-2 text-[#747B73]">
                Product Philosophy & Architecture
              </p>
              <h1 className="font-serif text-4xl sm:text-5xl text-ink font-normal leading-[1.15] tracking-tight">
                Attendance is more than a number.
              </h1>
              <p className="text-base text-ink-muted mt-4 font-sans leading-relaxed">
                "Don't just record attendance. Understand it, predict problems, and keep everyone connected."
              </p>
            </div>

            <div className="p-4 bg-[#EEF0EA] border border-[#DDE1D8] rounded-md space-y-2">
              <p className="editorial-kicker text-[10px]">Warm Editorial Identity</p>
              <p className="text-xs text-ink-muted leading-relaxed">
                Built specifically for higher education governance. Connecting students, teachers, administrators, and parents with real-time dynamic QR sessions, transparent recovery algorithms, and actionable communication channels.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs text-ink font-medium">
              <div className="flex items-center space-x-2">
                <span className="w-2 h-2 rounded-full bg-[#496653]" />
                <span>5 Authenticated Roles</span>
              </div>
              <div className="flex items-center space-x-2">
                <span className="w-2 h-2 rounded-full bg-[#496653]" />
                <span>Anti-Spoofing Dynamic QR</span>
              </div>
              <div className="flex items-center space-x-2">
                <span className="w-2 h-2 rounded-full bg-[#496653]" />
                <span>Configurable Thresholds</span>
              </div>
              <div className="flex items-center space-x-2">
                <span className="w-2 h-2 rounded-full bg-[#496653]" />
                <span>What-If Simulator & Recovery</span>
              </div>
            </div>
          </div>

          {/* Right Column: Login Card & Hackathon Quick Switcher */}
          <div className="lg:col-span-6 space-y-6">
            <div className="bg-[#FFFFFF] border border-[#DDE1D8] rounded-md p-6 sm:p-8 shadow-sm">
              <div className="border-b border-[#DDE1D8] pb-4 mb-6">
                <p className="editorial-kicker">Unified College Sign-In</p>
                <h3 className="font-serif text-2xl text-ink font-normal mt-0.5">
                  Access Portal
                </h3>
                <p className="text-xs text-ink-muted mt-1">
                  Authenticate with institutional credentials or select a demo role below.
                </p>
              </div>

              {errorMsg && (
                <div className="mb-5 p-3 bg-[#F8ECEB] border border-[#E8C5C1] rounded text-xs text-[#A43E32] leading-relaxed">
                  {errorMsg}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="editorial-kicker block mb-1">Institutional Email</label>
                  <div className="relative">
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="e.g. aarav@saiq.edu"
                      className="w-full text-xs py-2.5 pl-9 pr-3 bg-[#FFFFFF] border border-[#DDE1D8] rounded text-ink focus:outline-none focus:border-ink font-medium transition-colors"
                      required
                    />
                    <Mail className="w-4 h-4 text-ink-muted absolute left-3 top-3" />
                  </div>
                </div>

                <div>
                  <label className="editorial-kicker block mb-1">Password</label>
                  <div className="relative">
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full text-xs py-2.5 pl-9 pr-3 bg-[#FFFFFF] border border-[#DDE1D8] rounded text-ink focus:outline-none focus:border-ink font-medium transition-colors"
                      required
                    />
                    <Lock className="w-4 h-4 text-ink-muted absolute left-3 top-3" />
                  </div>
                  <p className="text-[10px] text-ink-muted mt-1">Demo password for all accounts: Demo@123</p>
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-2.5 bg-[#252A26] hover:bg-[#3E3932] text-canvas rounded text-xs font-semibold shadow-sm flex items-center justify-center space-x-2 transition-colors disabled:opacity-50"
                >
                  <span>{isLoading ? 'Verifying Session...' : 'Sign In to Portal'}</span>
                  <ArrowRight className="w-4 h-4 text-[#8B967A]" />
                </button>
              </form>

              {/* 1-Click Demo Accounts Selector */}
              <div className="mt-6 pt-5 border-t border-[#DDE1D8]">
                <p className="editorial-kicker text-[10px] mb-2 text-[#747B73] flex items-center space-x-1">
                  <Sparkles className="w-3.5 h-3.5 text-[#8B967A]" />
                  <span>1-Click Hackathon Evaluation Accounts</span>
                </p>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => handleDemoClick('student')}
                    className="p-2.5 text-left bg-[#EEF0EA] hover:bg-[#E4E8DF] border border-[#DDE1D8] rounded transition-colors group"
                  >
                    <div className="flex items-center justify-between mb-0.5">
                      <span className="font-bold text-[10px] uppercase text-[#A43E32]">
                        Student (At Risk)
                      </span>
                      <Badge variant="critical" size="sm">
                        68%
                      </Badge>
                    </div>
                    <p className="font-medium text-ink truncate group-hover:underline">Aarav Sharma</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDemoClick('student_high')}
                    className="p-2.5 text-left bg-[#EEF0EA] hover:bg-[#E4E8DF] border border-[#DDE1D8] rounded transition-colors group"
                  >
                    <div className="flex items-center justify-between mb-0.5">
                      <span className="font-bold text-[10px] uppercase text-[#496653]">
                        Student (Honors)
                      </span>
                      <Badge variant="safe" size="sm">
                        92%
                      </Badge>
                    </div>
                    <p className="font-medium text-ink truncate group-hover:underline">Maya Patel</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDemoClick('teacher')}
                    className="p-2.5 text-left bg-[#EEF0EA] hover:bg-[#E4E8DF] border border-[#DDE1D8] rounded transition-colors group"
                  >
                    <span className="font-bold text-[10px] uppercase text-ink-muted block mb-0.5">
                      Faculty / Teacher
                    </span>
                    <p className="font-medium text-ink truncate group-hover:underline">
                      Prof. Elena Vance
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDemoClick('parent')}
                    className="p-2.5 text-left bg-[#EEF0EA] hover:bg-[#E4E8DF] border border-[#DDE1D8] rounded transition-colors group"
                  >
                    <span className="font-bold text-[10px] uppercase text-ink-muted block mb-0.5">
                      Parent / Guardian
                    </span>
                    <p className="font-medium text-ink truncate group-hover:underline">Rajiv Sharma</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDemoClick('admin')}
                    className="p-2.5 text-left bg-[#EEF0EA] hover:bg-[#E4E8DF] border border-[#DDE1D8] rounded transition-colors group"
                  >
                    <span className="font-bold text-[10px] uppercase text-ink-muted block mb-0.5">
                      Administrator
                    </span>
                    <p className="font-medium text-ink truncate group-hover:underline">
                      Dr. K. Howard
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDemoClick('coordinator')}
                    className="p-2.5 text-left bg-[#EEF0EA] hover:bg-[#E4E8DF] border border-[#DDE1D8] rounded transition-colors group"
                  >
                    <span className="font-bold text-[10px] uppercase text-ink-muted block mb-0.5">
                      Coordinator
                    </span>
                    <p className="font-medium text-ink truncate group-hover:underline">Dr. M. Reed</p>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="max-w-7xl w-full mx-auto pt-4 border-t border-[#DDE1D8] flex flex-col sm:flex-row items-center justify-between text-[11px] text-ink-muted">
        <p>
          SAIQ — Smart Attendance IQ &bull; St. Jude College of Engineering & Technology &bull; All Rights Reserved.
        </p>
        <p className="mt-1 sm:mt-0 font-serif italic text-ink">"Attendance is more than a number."</p>
      </footer>
    </div>
  );
};

export default LoginPage;
