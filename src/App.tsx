import { useState, Fragment } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation, useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Loader2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';

import { ThemeProvider } from '@/contexts/ThemeContext';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { Layout } from '@/components/layout/Layout';
import { Dashboard } from '@/components/dashboard/Dashboard';
import { EmergencyHelp } from '@/components/emergency/EmergencyHelp';
import { EstimatesPage } from '@/components/estimates/EstimatesPage';
import { ProjectsPage } from '@/components/projects/ProjectsPage';
import { MessagesPage } from '@/components/messages/MessagesPage';
import { Toaster } from '@/components/ui/toaster';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { SignUpPage } from './components/auth/SignUpPage';
import { UpdatePasswordPage } from './components/auth/UpdatePasswordPage';
import { AdminPanel } from './components/admin/AdminPanel';
import { CalendlyMeetingsPage } from './components/meetings/CalendlyMeetingsPage';
import { InvoicesPage } from './components/invoices/InvoicesPage';
import { useToast } from './hooks/use-toast';
import { PwaInstallBanner } from './components/auth/PwaInstallBanner';
import { IosInstallBanner } from './components/auth/IosInstallBanner';
import { useScrollReset } from './hooks/use-scroll-reset';

const loginSchema = z.object({
  email: z.string().email({ message: "Please enter a valid email address." }),
  password: z.string().min(6, { message: "Password must be at least 6 characters." }),
});

const forgotPasswordSchema = z.object({
  email: z.string().email({ message: "Please enter a valid email address." }),
});

type LoginFormValues = z.infer<typeof loginSchema>;
type ForgotPasswordFormValues = z.infer<typeof forgotPasswordSchema>;

function LoginScreen() {
  const { signIn, resetPasswordForEmail } = useAuth();
  const { toast } = useToast();
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [view, setView] = useState<'signin' | 'forgot'>('signin');

  const loginForm = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const forgotPasswordForm = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });

  const onLoginSubmit = async (data: LoginFormValues) => {
    setIsLoading(true);
    setError(null);
    const { error } = await signIn(data.email, data.password);
    if (error) {
      setError(error.message);
    } else {
      // Reset scroll position before navigation
      window.scrollTo(0, 0);
      document.body.scrollTop = 0;
      document.documentElement.scrollTop = 0;
    }
    setIsLoading(false);
  };

  const onForgotPasswordSubmit = async (data: ForgotPasswordFormValues) => {
    setIsLoading(true);
    setError(null);
    const { error } = await resetPasswordForEmail(data.email);
    if (error) {
      setError(error.message);
    } else {
      toast({
        title: "Check your email",
        description: "A password reset link has been sent to your email address.",
      });
      setView('signin');
    }
    setIsLoading(false);
  };

  return (
    <div className="min-h-screen relative bg-login-background-mobile lg:bg-login-background-desktop bg-cover bg-center">
      <main className="relative z-10 min-h-screen flex items-center justify-center p-4">
        <motion.div 
          className="w-full max-w-xs space-y-4"
          initial={{ opacity: 0, scale: 0.95, y: 0 }}
          animate={{ opacity: 1, scale: 1, y: 48 }}
          transition={{ duration: 0.5, delay: 0.4 }}
        >
          <div className="bg-black/20 backdrop-blur-xl p-6 rounded-xl border border-white/20 shadow-2xl text-white">
            {view === 'signin' ? (
              <Fragment key="signin">
                <h2 className="text-2xl font-semibold mb-3 text-center text-white">Welcome Back</h2>
                <Form {...loginForm}>
                  <form onSubmit={loginForm.handleSubmit(onLoginSubmit)} className="space-y-3">
                    {error && (
                      <Alert variant="destructive" className="bg-red-900/40 border-red-500/50 text-white">
                        <AlertTitle>Login Failed</AlertTitle>
                        <AlertDescription>{error}</AlertDescription>
                      </Alert>
                    )}
                    <FormField control={loginForm.control} name="email" render={({ field }) => (
                      <FormItem><FormLabel className="text-gray-300">Email</FormLabel><FormControl><Input placeholder="john.smith@example.com" {...field} className="placeholder:text-gray-400 text-white" /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={loginForm.control} name="password" render={({ field }) => (
                      <FormItem><FormLabel className="text-gray-300">Password</FormLabel><FormControl><Input type="password" placeholder="••••••••" {...field} className="placeholder:text-gray-400 text-white" /></FormControl><FormMessage /></FormItem>
                    )} />
                    <Button type="submit" className="w-full" disabled={isLoading}>{isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Sign In</Button>
                  </form>
                </Form>
                <button onClick={() => setView('forgot')} className="text-xs text-center w-full mt-3 text-gray-300 hover:text-white">Forgot password?</button>
              </Fragment>
            ) : (
              <Fragment key="forgot">
                <h2 className="text-2xl font-semibold mb-3 text-center text-white">Reset Password</h2>
                <Form {...forgotPasswordForm}>
                  <form onSubmit={forgotPasswordForm.handleSubmit(onForgotPasswordSubmit)} className="space-y-3">
                    {error && (
                      <Alert variant="destructive" className="bg-red-900/40 border-red-500/50 text-white">
                        <AlertTitle>Error</AlertTitle><AlertDescription>{error}</AlertDescription>
                      </Alert>
                    )}
                    <FormField control={forgotPasswordForm.control} name="email" render={({ field }) => (
                      <FormItem><FormLabel className="text-gray-300">Email</FormLabel><FormControl><Input placeholder="Enter your email" {...field} className="placeholder:text-gray-400 text-white" /></FormControl><FormMessage /></FormItem>
                    )} />
                    <Button type="submit" className="w-full" disabled={isLoading}>{isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Send Reset Link</Button>
                  </form>
                </Form>
                <button onClick={() => setView('signin')} className="text-xs text-center w-full mt-3 text-gray-300 hover:text-white">Back to Sign In</button>
              </Fragment>
            )}
            <div className="text-center text-xs text-gray-300 pt-3 mt-3 border-t border-white/20">
              New Client? <Link to="/signup" className="font-semibold text-white hover:underline">Join Craft & Crown here</Link>
            </div>
          </div>
        </motion.div>
      </main>
      <PwaInstallBanner />
      <IosInstallBanner />
    </div>
  );
}

const pageTitles: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/projects': 'Projects',
  '/messages': 'Messages',
  '/meetings': 'Schedule',
  '/emergency': 'Emergency Help', // Will be overridden for admins
  '/estimates': 'Estimates',
  '/invoices': 'Invoices',
  '/admin': 'Admin Panel',
};

function AppContent() {
  const { user, loading } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  
  // Reset scroll position on route change
  useScrollReset();
  
  const currentTitle = location.pathname === '/emergency' && user?.role === 'admin' 
    ? 'Emergency Dashboard' 
    : pageTitles[location.pathname] || 'Craft & Crown';

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  // Render unauthenticated routes if no user
  if (!user) {
    return (
      <Routes>
        <Route path="/login" element={<LoginScreen />} />
        <Route path="/signup" element={<SignUpPage />} />
        <Route path="/update-password" element={<UpdatePasswordPage />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  // Render authenticated routes if user exists
  return (
    <Layout 
      title={currentTitle}
      currentPath={location.pathname}
      onNavigate={navigate}
    >
      <Routes>
        <Route path="/login" element={<Navigate to="/dashboard" replace />} />
        <Route path="/signup" element={<Navigate to="/dashboard" replace />} />
        <Route path="/update-password" element={<Navigate to="/dashboard" replace />} />
        
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/projects/*" element={<ProjectsPage />} />
        <Route path="/messages" element={<MessagesPage />} />
        <Route path="/meetings" element={<CalendlyMeetingsPage />} />
        <Route path="/emergency" element={<EmergencyHelp />} />
        <Route path="/estimates" element={<EstimatesPage />} />
        <Route path="/invoices" element={<InvoicesPage />} />
        <Route path="/admin" element={<AdminPanel />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </Layout>
  );
}

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <Router>
          <AppContent />
          <Toaster />
        </Router>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
