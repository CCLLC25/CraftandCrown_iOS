import { cn } from '@/lib/utils';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { formatDistanceToNow } from 'date-fns';
import { type ProjectWithMessages } from '@/lib/messaging-service';

interface ProjectChatListProps {
  projects: ProjectWithMessages[];
  selectedProjectId?: string;
  onSelectProject: (project: ProjectWithMessages) => void;
}

export function ProjectChatList({ projects, selectedProjectId, onSelectProject }: ProjectChatListProps) {
  return (
    <aside className="w-full max-w-xs border-r flex flex-col">
      <div className="p-4 border-b">
        <h2 className="text-xl font-semibold tracking-tight">Conversations</h2>
      </div>
      <ScrollArea className="flex-1">
        <div className="p-2 space-y-1">
          {projects.map((project) => (
            <button
              key={project.id}
              className={cn(
                'w-full text-left p-3 rounded-lg flex gap-3 items-start transition-colors',
                selectedProjectId === project.id
                  ? 'bg-primary/10'
                  : 'hover:bg-muted'
              )}
              onClick={() => onSelectProject(project)}
            >
              <Avatar>
                <AvatarImage src={`https://avatar.vercel.sh/${project.client_name}.png`} />
                <AvatarFallback>{project.client_name.substring(0, 2)}</AvatarFallback>
              </Avatar>
              <div className="flex-1 overflow-hidden">
                <div className="flex justify-between items-baseline">
                  <h3 className="font-semibold truncate">{project.name}</h3>
                  <div className="flex items-center gap-2">
                    {project.unread_count && project.unread_count > 0 && (
                      <Badge variant="destructive" className="h-5 min-w-5 text-xs px-1.5">
                        {project.unread_count > 99 ? '99+' : project.unread_count}
                      </Badge>
                    )}
                    {project.last_message_at && (
                      <p className="text-xs text-muted-foreground whitespace-nowrap">
                        {formatDistanceToNow(new Date(project.last_message_at), { addSuffix: true })}
                      </p>
                    )}
                  </div>
                </div>
                <p className="text-sm text-muted-foreground truncate">
                  {project.last_message_snippet}
                </p>
              </div>
            </button>
          ))}
        </div>
      </ScrollArea>
    </aside>
  );
}
