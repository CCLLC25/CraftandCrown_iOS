import { cn, getAvatarColor } from '@/lib/utils';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Plus, Clock, MessageSquare, TrendingUp, AlertCircle } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { motion, AnimatePresence } from 'framer-motion';
import { type ProjectWithMessages } from '@/lib/messaging-service';
import { useIsMobile } from '@/hooks/use-mobile';

interface ProjectChatListProps {
  projects: ProjectWithMessages[];
  selectedProjectId?: string;
  onSelectProject: (project: ProjectWithMessages) => void;
  onNewChat: () => void;
}

export function ProjectChatList({ projects, selectedProjectId, onSelectProject, onNewChat }: ProjectChatListProps) {
  const isMobile = useIsMobile();
  
  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'in_progress':
        return <TrendingUp className="h-3 w-3 text-green-500" />;
      case 'planning':
        return <Clock className="h-3 w-3 text-blue-500" />;
      case 'on_hold':
        return <AlertCircle className="h-3 w-3 text-yellow-500" />;
      default:
        return <Clock className="h-3 w-3 text-muted-foreground" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'planning': return 'border-blue-500/20 bg-blue-500/10 text-blue-700 dark:text-blue-300';
      case 'in_progress': return 'border-green-500/20 bg-green-500/10 text-green-700 dark:text-green-300';
      case 'on_hold': return 'border-yellow-500/20 bg-yellow-500/10 text-yellow-700 dark:text-yellow-300';
      case 'completed': return 'border-gray-500/20 bg-gray-500/10 text-gray-700 dark:text-gray-300';
      case 'cancelled': return 'border-red-500/20 bg-red-500/10 text-red-700 dark:text-red-300';
      default: return 'border-gray-500/20 bg-gray-500/10 text-gray-700 dark:text-gray-300';
    }
  };

  return (
    <aside className="w-full flex flex-col h-full">
      <ScrollArea className="flex-1">
        <div className={cn(
          "space-y-3",
          isMobile ? "p-2" : "p-4"
        )}>
          {/* New Chat Button */}
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={onNewChat}
            className={cn(
              "w-full rounded-xl border-2 border-dashed border-primary/30 hover:border-primary/50 hover:bg-primary/5 transition-all duration-200 text-center group bg-gradient-to-r from-primary/5 to-primary/10",
              isMobile ? "p-4" : "p-4"
            )}
          >
            <div className="flex items-center justify-center gap-2 lg:gap-3 text-primary group-hover:text-primary/80">
              <div className="p-2 rounded-full bg-primary/20 group-hover:bg-primary/30 transition-colors">
                <Plus className="h-4 w-4 lg:h-5 lg:w-5" />
              </div>
              <span className="font-semibold text-base lg:text-lg">Start New Chat</span>
            </div>
          </motion.button>
          
          <div className="h-2" />
          
          {/* Projects List */}
          <AnimatePresence>
            {projects.map((project, index) => (
              <motion.button
                key={project.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ 
                  duration: 0.3, 
                  delay: index * 0.05,
                  type: 'spring',
                  stiffness: 100
                }}
                whileHover={{ 
                  scale: isMobile ? 1.01 : 1.02,
                  y: isMobile ? -1 : -2,
                  transition: { duration: 0.2 }
                }}
                whileTap={{ scale: 0.98 }}
                className={cn(
                  'w-full text-left flex gap-3 lg:gap-4 items-start transition-all duration-200 group relative overflow-hidden rounded-xl border-2',
                  isMobile ? 'p-3' : 'p-4',
                  selectedProjectId === project.id
                    ? 'bg-primary/10 border-primary/30 shadow-lg shadow-primary/10'
                    : 'hover:bg-muted/50 border-transparent hover:border-muted/200'
                )}
                onClick={() => onSelectProject(project)}
              >
                {/* Selection Indicator */}
                {selectedProjectId === project.id && (
                  <motion.div
                    layoutId="selectedIndicator"
                    className="absolute left-0 top-0 bottom-0 w-1 bg-primary rounded-r-full"
                    initial={false}
                    transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                  />
                )}
                
                {/* Avatar */}
                <div className="relative flex-shrink-0">
                  <Avatar className={cn(
                    "ring-2 ring-background shadow-lg",
                    isMobile ? "h-10 w-10" : "h-12 w-12"
                  )}>
                    <AvatarFallback className={cn(
                      "bg-gradient-to-br font-semibold text-xs lg:text-sm",
                      getAvatarColor(project.client_name)
                    )}>
                      {project.client_name.substring(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  
                  {/* Status Indicator */}
                  <div className={cn(
                    "absolute -bottom-1 -right-1 bg-background rounded-full border-2 border-background flex items-center justify-center",
                    isMobile ? "w-3 h-3" : "w-4 h-4"
                  )}>
                    {getStatusIcon(project.status)}
                  </div>
                </div>
                
                {/* Content */}
                <div className="flex-1 overflow-hidden min-w-0">
                  <div className="flex justify-between items-start mb-2">
                    <h3 className={cn(
                      "font-semibold text-foreground truncate group-hover:text-primary transition-colors",
                      isMobile ? "text-sm" : "text-base"
                    )}>
                      {project.name}
                    </h3>
                    
                    <div className="flex items-center gap-2 flex-shrink-0">
                      {/* Unread Badge */}
                      {project.unread_count && project.unread_count > 0 && (
                        <motion.div
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                        >
                          <Badge 
                            variant="destructive" 
                            className={cn(
                              "font-bold animate-pulse",
                              isMobile ? "h-5 min-w-5 text-xs px-1.5" : "h-6 min-w-6 text-xs px-2"
                            )}
                          >
                            {project.unread_count > 99 ? '99+' : project.unread_count}
                          </Badge>
                        </motion.div>
                      )}
                      
                      {/* Time */}
                      {project.last_message_at && (
                        <div className={cn(
                          "text-muted-foreground whitespace-nowrap flex items-center gap-1",
                          isMobile ? "text-xs" : "text-xs"
                        )}>
                          <Clock className="h-3 w-3" />
                          <span className="hidden sm:inline">
                            {formatDistanceToNow(new Date(project.last_message_at), { addSuffix: true })}
                          </span>
                          <span className="sm:hidden">
                            {formatDistanceToNow(new Date(project.last_message_at), { addSuffix: true, includeSeconds: false })}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                  
                  {/* Client Name */}
                  <div className={cn(
                    "text-muted-foreground mb-2 flex items-center gap-2",
                    isMobile ? "text-xs" : "text-sm"
                  )}>
                    <span className="font-medium">{project.client_name}</span>
                    <Badge 
                      variant="outline" 
                      className={cn(
                        "border rounded-full",
                        isMobile ? "text-xs px-1.5 py-0" : "text-xs px-2 py-0.5",
                        getStatusColor(project.status)
                      )}
                    >
                      {project.status.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                    </Badge>
                  </div>
                  
                  {/* Last Message */}
                  <div className="flex items-center gap-2">
                    <MessageSquare className="h-3 w-3 text-muted-foreground flex-shrink-0" />
                    <span className={cn(
                      "text-muted-foreground truncate",
                      isMobile ? "text-xs" : "text-sm"
                    )}>
                      {project.last_message_snippet || 'No messages yet'}
                    </span>
                  </div>
                </div>
                
                {/* Hover Effect */}
                <div className="absolute inset-0 bg-gradient-to-r from-primary/0 via-primary/0 to-primary/0 group-hover:from-primary/5 group-hover:via-primary/2 group-hover:to-primary/0 transition-all duration-300 rounded-xl" />
              </motion.button>
            ))}
          </AnimatePresence>
          
          {/* Empty State */}
          {projects.length === 0 && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5 }}
              className="text-center py-8 lg:py-12"
            >
              <div className={cn(
                "bg-muted/30 rounded-full mx-auto mb-4 flex items-center justify-center",
                isMobile ? "p-4 w-16 h-16" : "p-6 w-20 h-20"
              )}>
                <MessageSquare className={cn(
                  "text-muted-foreground",
                  isMobile ? "h-8 w-8" : "h-10 w-10"
                )} />
              </div>
              <p className={cn(
                "text-muted-foreground",
                isMobile ? "text-sm" : "text-sm"
              )}>No projects found</p>
              <p className={cn(
                "text-muted-foreground",
                isMobile ? "text-xs" : "text-xs"
              )}>Try adjusting your search or filters</p>
            </motion.div>
          )}
        </div>
      </ScrollArea>
    </aside>
  );
}
