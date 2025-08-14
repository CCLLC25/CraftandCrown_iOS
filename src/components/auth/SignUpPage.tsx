import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Loader2 } from 'lucide-react';

import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';

const signUpSchema = z.object({
  fullName: z.string().min(2, { message: "Name must be at least 2 characters." }),
  email: z.string().email({ message: "Please enter a valid email address." }),
  password: z.string().min(8, { message: "Password must be at least 8 characters." }),
});

type SignUpFormValues = z.infer<typeof signUpSchema>;

export function SignUpPage() {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const form = useForm<SignUpFormValues>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { fullName: '', email: '', password: '' },
  });

  const onSubmit = async (data: SignUpFormValues) => {
    setIsLoading(true);
    setError(null);
    
    const { error: signUpError } = await supabase.auth.signUp({
      email: data.email,
      password: data.password,
      options: {
        data: {
          full_name: data.fullName,
          role: 'client', // Default role for public sign-ups
        },
      },
    });

    if (signUpError) {
      setError(signUpError.message);
    } else {
      setIsSuccess(true);
      toast({
        title: "Account Created!",
        description: "Please check your email to verify your account.",
      });
    }
    setIsLoading(false);
  };

  return (
    <div className="min-h-screen relative bg-login-background-mobile lg:bg-login-background-desktop bg-cover bg-center">
      <main className="relative z-10 min-h-screen flex items-center justify-center p-4">
        <motion.div 
          className="w-full max-w-sm space-y-6"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
        >
          <div className="bg-black/20 backdrop-blur-xl p-8 rounded-xl border border-white/20 shadow-2xl text-white">
            <h2 className="text-2xl font-semibold mb-4 text-center text-white">Join Craft & Crown</h2>
            {isSuccess ? (
              <div className="text-center">
                <Alert variant="default" className="bg-green-900/40 border-green-500/50 text-white">
                  <AlertTitle>Verification Email Sent</AlertTitle>
                  <AlertDescription>Please check your inbox to complete your registration.</AlertDescription>
                </Alert>
                <Button onClick={() => navigate('/login')} className="mt-4 w-full">Back to Login</Button>
              </div>
            ) : (
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  {error && (
                    <Alert variant="destructive" className="bg-red-900/40 border-red-500/50 text-white">
                      <AlertTitle>Sign Up Failed</AlertTitle>
                      <AlertDescription>{error}</AlertDescription>
                    </Alert>
                  )}
                  <FormField control={form.control} name="fullName" render={({ field }) => (
                    <FormItem><FormLabel className="text-gray-300">Full Name</FormLabel><FormControl><Input placeholder="John Smith" {...field} className="placeholder:text-gray-400 text-white" /></FormControl><FormMessage /></FormItem>
                  )} />
                  <FormField control={form.control} name="email" render={({ field }) => (
                    <FormItem><FormLabel className="text-gray-300">Email</FormLabel><FormControl><Input placeholder="john.smith@example.com" {...field} className="placeholder:text-gray-400 text-white" /></FormControl><FormMessage /></FormItem>
                  )} />
                  <FormField control={form.control} name="password" render={({ field }) => (
                    <FormItem><FormLabel className="text-gray-300">Password</FormLabel><FormControl><Input type="password" placeholder="••••••••" {...field} className="placeholder:text-gray-400 text-white" /></FormControl><FormMessage /></FormItem>
                  )} />
                  <Button type="submit" className="w-full" disabled={isLoading}>{isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Create Account</Button>
                </form>
              </Form>
            )}
            <div className="text-center text-xs text-gray-300 pt-4 mt-4 border-t border-white/20">
              Already have an account? <Link to="/login" className="font-semibold text-white hover:underline">Sign in here</Link>
            </div>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
