import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useState } from 'react';
import { Loader2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/lib/supabase';
import { UserRole } from '@/types';
import { Alert, AlertDescription, AlertTitle } from '../ui/alert';

const userSchema = z.object({
  name: z.string().min(2, { message: "Name must be at least 2 characters." }),
  email: z.string().email({ message: "Please enter a valid email." }),
  role: z.enum(['admin', 'staff', 'client', 'subcontractor']),
});

type UserFormValues = z.infer<typeof userSchema>;

interface UserFormProps {
  onSubmitSuccess: () => void;
  onCancel: () => void;
}

export function UserForm({ onSubmitSuccess, onCancel }: UserFormProps) {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [showTempPassword, setShowTempPassword] = useState(false);
  const [tempPassword, setTempPassword] = useState('');

  const form = useForm<UserFormValues>({
    resolver: zodResolver(userSchema),
    defaultValues: {
      name: '',
      email: '',
      role: 'client',
    },
  });

  const generateTempPassword = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*';
    let password = '';
    for (let i = 0; i < 12; i++) {
      password += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return password;
  };

  const handleFormSubmit = async (values: UserFormValues) => {
    setIsLoading(true);
    setFormError(null);

    // Generate a temporary password for admin-created users
    const tempPass = generateTempPassword();
    setTempPassword(tempPass);

    // Create the user in Supabase Auth with temporary password
    const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
      email: values.email,
      password: tempPass,
      options: {
        data: {
          full_name: values.name,
          role: values.role,
        },
      },
    });

    if (signUpError) {
      setFormError(signUpError.message);
      setIsLoading(false);
      return;
    }

    if (signUpData.user) {
      // Also insert into the public 'profiles' table
      const { error: profileError } = await supabase.from('profiles').insert({
        id: signUpData.user.id,
        full_name: values.name,
        email: values.email,
        role: values.role,
      });

      if (profileError) {
        // This is a tricky state. The auth user was created but the profile failed.
        // In a real app, you'd want to handle this more gracefully (e.g., with an Edge Function transaction).
        setFormError(`User was created in Auth, but failed to create profile: ${profileError.message}`);
        setIsLoading(false);
        return;
      }

      toast({
        title: 'User Created',
        description: `Successfully created user: ${values.name}. Temporary password generated.`,
      });
      
      // Show the temporary password to the admin
      setShowTempPassword(true);
      
      // Don't call onSubmitSuccess yet, wait for admin to acknowledge the password
    }
    setIsLoading(false);
  };

  return (
    <Form {...form}>
      {showTempPassword ? (
        <div className="space-y-6 py-4">
          <Alert>
            <AlertTitle>User Created Successfully!</AlertTitle>
            <AlertDescription>
              User <strong>{form.getValues('name')}</strong> has been created with email <strong>{form.getValues('email')}</strong>.
            </AlertDescription>
          </Alert>
          
          <div className="p-4 bg-muted rounded-lg">
            <h3 className="font-semibold mb-2">Temporary Password</h3>
            <p className="text-sm text-muted-foreground mb-3">
              Share this temporary password with the user. They should change it on their first login.
            </p>
            <div className="p-3 bg-background border rounded font-mono text-lg text-center">
              {tempPassword}
            </div>
            <p className="text-xs text-muted-foreground mt-2 text-center">
              Copy this password and send it to the user securely
            </p>
          </div>
          
          <div className="flex justify-end gap-2 pt-4">
            <Button onClick={() => {
              setShowTempPassword(false);
              form.reset();
              onSubmitSuccess();
            }}>
              Done
            </Button>
          </div>
        </div>
      ) : (
        <form onSubmit={form.handleSubmit(handleFormSubmit)} className="space-y-6 py-4">
          {formError && (
            <Alert variant="destructive">
              <AlertTitle>Error</AlertTitle>
              <AlertDescription>{formError}</AlertDescription>
            </Alert>
          )}
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Full Name</FormLabel>
                <FormControl>
                  <Input placeholder="John Smith" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Email Address</FormLabel>
                <FormControl>
                  <Input type="email" placeholder="john.smith@example.com" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="role"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Role</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a role" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {(['admin', 'staff', 'client', 'subcontractor'] as UserRole[]).map(role => (
                      <SelectItem key={role} value={role} className="capitalize">
                        {role}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="outline" onClick={onCancel} disabled={isLoading}>
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Create User
            </Button>
          </div>
        </form>
      )}
    </Form>
  );
}
