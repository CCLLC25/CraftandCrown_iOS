import * as z from "zod";
import { format } from "date-fns";
import { CalendarIcon, Plus, Sparkles, FileText, User as UserIcon, Calendar as CalendarIcon2, DollarSign, MapPin, Target, Zap } from "lucide-react";
import { useForm, type SubmitHandler, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import React from "react";

import { Project, User } from "@/types";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";

import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { UserSelector } from "./UserSelector";

/* ------------------------------- Schema -------------------------------- */
const getProjectSchema = (isAdmin: boolean) => z.object({
  name: z.string().min(3, "Project name must be at least 3 characters."),
  description: z.string().optional(),
  client_id: z.string().min(1, "Please select a client."),
  start_date: z.date().optional(),
  end_date: z.date().optional(),
  budget: z.number().positive("Budget must be a positive number.").optional(),
  address: z.string().optional(),
});

export type ProjectFormValues = z.infer<ReturnType<typeof getProjectSchema>>;

interface ProjectFormProps {
  project?: Project;
  users: User[];
  onSubmit: (data: ProjectFormValues) => void | Promise<void>;
  onCancel: () => void;
}

export function ProjectForm({ project, users, onSubmit, onCancel }: ProjectFormProps) {
  const { isAdmin } = useAuth();
  const projectSchema = getProjectSchema(isAdmin);

  const form = useForm<ProjectFormValues>({
    resolver: zodResolver(projectSchema) as unknown as Resolver<ProjectFormValues>,
    defaultValues: {
      name: project?.name ?? "",
      description: project?.description ?? "",
      client_id: project?.client_id || "",
      start_date: project?.start_date ? new Date(project?.start_date) : undefined,
      end_date: project?.end_date ? new Date(project?.end_date) : undefined,
      budget: typeof project?.budget === "number" ? project.budget : undefined,
      address: project?.address ?? "",
    },
  });

  const handleFormSubmit: SubmitHandler<ProjectFormValues> = async (values) => {
    await onSubmit({ ...values });
  };

  return (
    <div className="bg-white rounded-lg overflow-hidden">
      {/* Hero Header with animated gradient */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 animate-pulse"></div>
        <div className="absolute inset-0 bg-gradient-to-r from-slate-900 to-slate-800"></div>
        
        {/* Floating particles effect */}
        <div className="absolute inset-0 opacity-20">
          <div className="absolute top-4 left-4 w-2 h-2 bg-white rounded-full animate-bounce"></div>
          <div className="absolute top-8 right-8 w-1 h-1 bg-blue-400 rounded-full animate-ping"></div>
          <div className="absolute bottom-8 left-8 w-1.5 h-1.5 bg-purple-400 rounded-full animate-pulse"></div>
        </div>

        <div className="relative p-6 pb-4 text-white">
          <div className="flex items-start justify-between">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-3 mb-3">
                <div className="p-2 bg-white/10 rounded-lg backdrop-blur-sm">
                  <Plus className="h-6 w-6 text-white" />
                </div>
                <div className="text-sm font-medium text-white/80 bg-white/10 px-3 py-1 rounded-full backdrop-blur-sm">
                  {project ? 'Edit Project' : 'New Project'}
                </div>
              </div>
              
              <h2 className="text-xl sm:text-2xl font-bold mb-2 bg-gradient-to-r from-white to-blue-200 bg-clip-text text-transparent">
                {project ? 'Edit Project Details' : 'Create New Project'}
              </h2>
              
              <p className="text-slate-300 text-sm flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-yellow-400 animate-pulse" />
                {project ? 'Update project information and settings' : 'Set up a new project with all the details'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Enhanced Form Content */}
      <Form {...form}>
        <form onSubmit={form.handleSubmit(handleFormSubmit)} className="flex flex-col">
          <div className="overflow-y-auto max-h-[calc(95vh-200px)]">
            <div className="p-6 space-y-6 bg-gradient-to-b from-slate-50 to-white">
              
              {/* Project Name Card */}
              <div className="group border-0 shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300 bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 overflow-hidden rounded-xl">
                <div className="absolute inset-0 bg-gradient-to-r from-blue-600/5 to-purple-600/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                <div className="relative p-6">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="p-3 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl shadow-lg">
                      <FileText className="h-6 w-6 text-white" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-blue-900 uppercase tracking-wider">Project Details</p>
                      <p className="text-xs text-blue-600">Basic Information</p>
                    </div>
                  </div>
                  
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-semibold text-blue-900">Project Name</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="e.g., Downtown Kitchen Renovation" 
                            {...field}
                            className="border-blue-200 focus:border-blue-500 focus:ring-blue-500 bg-white/80 backdrop-blur-sm"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>

              {/* Client Selection Card */}
              <div className="group border-0 shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300 bg-gradient-to-br from-emerald-50 via-green-50 to-teal-50 overflow-hidden rounded-xl">
                <div className="absolute inset-0 bg-gradient-to-r from-emerald-600/5 to-green-600/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                <div className="relative p-6">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="p-3 bg-gradient-to-br from-emerald-500 to-green-600 rounded-xl shadow-lg">
                      <UserIcon className="h-6 w-6 text-white" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-emerald-900 uppercase tracking-wider">Client Assignment</p>
                      <p className="text-xs text-emerald-600">Select Project Owner</p>
                    </div>
                  </div>
                  
                  <FormField
                    control={form.control}
                    name="client_id"
                    render={({ field }) => (
                      <FormItem className="flex flex-col">
                        <FormLabel className="text-sm font-semibold text-emerald-900">Client</FormLabel>
                        <UserSelector
                          users={users}
                          value={field.value || ""}
                          onChange={field.onChange}
                          placeholder="Select a client"
                        />
                        {isAdmin && (
                          <div className="mt-3 p-4 bg-amber-50 border border-amber-200 rounded-lg">
                            <div className="flex items-center gap-2 mb-2">
                              <Target className="h-4 w-4 text-amber-600" />
                              <p className="text-sm font-semibold text-amber-800">⚠️ Important Note</p>
                            </div>
                            <p className="text-xs text-amber-700 leading-relaxed">
                              You must create a user profile in the Admin Panel before creating a project. 
                              Projects cannot be created without an assigned client.
                            </p>
                          </div>
                        )}
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>

              {/* Description Card */}
              <div className="group border-0 shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300 bg-gradient-to-br from-purple-50 via-pink-50 to-rose-50 overflow-hidden rounded-xl">
                <div className="absolute inset-0 bg-gradient-to-r from-purple-600/5 to-pink-600/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                <div className="relative p-6">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="p-3 bg-gradient-to-br from-purple-500 to-pink-600 rounded-xl shadow-lg">
                      <FileText className="h-6 w-6 text-white" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-purple-900 uppercase tracking-wider">Project Scope</p>
                      <p className="text-xs text-purple-600">Description & Details</p>
                    </div>
                  </div>
                  
                  <FormField
                    control={form.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-semibold text-purple-900">Description</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="Describe the project scope, goals, and key deliverables..." 
                            {...field}
                            className="border-purple-200 focus:border-purple-500 focus:ring-purple-500 bg-white/80 backdrop-blur-sm min-h-[100px]"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>

              {/* Timeline & Budget Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                
                {/* Timeline Card */}
                <div className="group border-0 shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300 bg-gradient-to-br from-orange-50 via-amber-50 to-yellow-50 overflow-hidden rounded-xl">
                  <div className="absolute inset-0 bg-gradient-to-r from-orange-600/5 to-amber-600/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                  <div className="relative p-6">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="p-3 bg-gradient-to-br from-orange-500 to-amber-600 rounded-xl shadow-lg">
                        <CalendarIcon2 className="h-6 w-6 text-white" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-orange-900 uppercase tracking-wider">Timeline</p>
                        <p className="text-xs text-orange-600">Project Schedule</p>
                      </div>
                    </div>
                    
                    <div className="space-y-4">
                      <FormField
                        control={form.control}
                        name="start_date"
                        render={({ field }) => (
                          <FormItem className="flex flex-col">
                            <FormLabel className="text-sm font-semibold text-orange-900">Start Date</FormLabel>
                            <Popover>
                              <PopoverTrigger asChild>
                                <FormControl>
                                  <Button
                                    variant="outline"
                                    className={cn(
                                      "w-full pl-3 text-left font-normal border-orange-200 focus:border-orange-500 focus:ring-orange-500 bg-white/80 backdrop-blur-sm",
                                      !field.value && "text-muted-foreground"
                                    )}
                                  >
                                    {field.value ? format(field.value, "PPP") : <span>Pick a date</span>}
                                    <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                  </Button>
                                </FormControl>
                              </PopoverTrigger>
                              <PopoverContent className="w-auto p-0" align="start">
                                <Calendar mode="single" selected={field.value} onSelect={field.onChange} />
                              </PopoverContent>
                            </Popover>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="end_date"
                        render={({ field }) => (
                          <FormItem className="flex flex-col">
                            <FormLabel className="text-sm font-semibold text-orange-900">End Date</FormLabel>
                            <Popover>
                              <PopoverTrigger asChild>
                                <FormControl>
                                  <Button
                                    variant="outline"
                                    className={cn(
                                      "w-full pl-3 text-left font-normal border-orange-200 focus:border-orange-500 focus:ring-orange-500 bg-white/80 backdrop-blur-sm",
                                      !field.value && "text-muted-foreground"
                                    )}
                                  >
                                    {field.value ? format(field.value, "PPP") : <span>Pick a date</span>}
                                    <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                  </Button>
                                </FormControl>
                              </PopoverTrigger>
                              <PopoverContent className="w-auto p-0" align="start">
                                <Calendar mode="single" selected={field.value} onSelect={field.onChange} />
                              </PopoverContent>
                            </Popover>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>
                </div>

                {/* Budget & Address Card */}
                <div className="group border-0 shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300 bg-gradient-to-br from-teal-50 via-cyan-50 to-blue-50 overflow-hidden rounded-xl">
                  <div className="absolute inset-0 bg-gradient-to-r from-teal-600/5 to-cyan-600/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                  <div className="relative p-6">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="p-3 bg-gradient-to-br from-teal-500 to-cyan-600 rounded-xl shadow-lg">
                        <DollarSign className="h-6 w-6 text-white" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-teal-900 uppercase tracking-wider">Financial & Location</p>
                        <p className="text-xs text-teal-600">Budget & Address</p>
                      </div>
                    </div>
                    
                    <div className="space-y-4">
                      <FormField
                        control={form.control}
                        name="budget"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-sm font-semibold text-teal-900">Budget</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                placeholder="e.g., 50000"
                                {...field}
                                onChange={(e) => field.onChange(parseFloat(e.target.value) || undefined)}
                                className="border-teal-200 focus:border-teal-500 focus:ring-teal-500 bg-white/80 backdrop-blur-sm"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="address"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-sm font-semibold text-teal-900">Address</FormLabel>
                            <FormControl>
                              <Input 
                                placeholder="e.g., 123 Main St, Anytown, USA" 
                                {...field}
                                className="border-purple-200 focus:border-purple-500 focus:ring-purple-500 bg-white/80 backdrop-blur-sm"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>
                </div>
              </div>
              
              {/* Bottom padding to ensure footer is visible */}
              <div className="h-6"></div>
            </div>
          </div>
          
          {/* Enhanced Footer */}
          <div className="border-t border-slate-200 bg-gradient-to-r from-slate-50 to-slate-100 p-6 flex justify-end gap-3 flex-shrink-0">
            <Button 
              type="button"
              variant="outline" 
              onClick={onCancel}
              className="px-8 py-2 border-slate-300 hover:border-slate-400 hover:bg-slate-100 transition-all duration-200"
            >
              Cancel
            </Button>
            <Button 
              type="submit"
              className="px-8 py-2 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200 border-0"
            >
              <Zap className="h-4 w-4 mr-2" />
              {project ? 'Update Project' : 'Create Project'}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
