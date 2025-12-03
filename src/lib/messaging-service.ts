import { supabase } from './supabase';
import { Project } from '@/types';

export interface Message {
  id: string;
  project_id: string;
  sender_id: string | null;
  content: string;
  message_type: 'text' | 'image' | 'file' | 'system';
  attachment_url?: string;
  is_read: boolean;
  created_at: Date;
  sender?: {
    id: string;
    name: string;
    email: string;
    role: string;
  };
}

export interface ProjectWithMessages extends Project {
  last_message_at?: Date;
  last_message_snippet?: string;
  unread_count?: number;
}

export const getProjectsWithMessages = async (userId?: string, isAdmin?: boolean): Promise<ProjectWithMessages[]> => {
  try {
    // Get projects with their latest message info
    let projectsQuery = supabase
      .from('projects')
      .select(`
        *,
        client:profiles(full_name, email),
        messages(
          id,
          content,
          created_at,
          is_read,
          sender:profiles(full_name)
        )
      `)
      .order('updated_at', { ascending: false });

    // For clients, only show their own projects
    if (!isAdmin && userId) {
      projectsQuery = projectsQuery.eq('client_id', userId);
    }

    const { data: projects, error } = await projectsQuery;

    if (error) throw error;

    // Process projects to get last message info
    const processedProjects: ProjectWithMessages[] = projects?.map((project: any) => {
      const messages = project.messages || [];
      const lastMessage = messages.length > 0 ? messages[messages.length - 1] : null;
      const unreadCount = messages.filter((msg: any) => !msg.is_read).length;

      return {
        id: project.id,
        name: project.name,
        description: project.description,
        status: project.status,
        client_id: project.client_id,
        client_name: project.client?.full_name || (project.client_id ? 'Unknown Client' : 'No Client Assigned'),
        start_date: project.start_date ? new Date(project.start_date) : undefined,
        end_date: project.end_date ? new Date(project.end_date) : undefined,
        budget: project.budget,
        address: project.address,
        created_at: new Date(project.created_at),
        updated_at: new Date(project.updated_at),
        progress_percentage: getProgressFromStatus(project.status),
        unpaid_balance: project.budget ? Math.floor(project.budget * 0.2) : 0,
        last_message_at: lastMessage ? new Date(lastMessage.created_at) : undefined,
        last_message_snippet: lastMessage ? lastMessage.content : 'No messages yet',
        unread_count: unreadCount,
      };
    }) || [];

    // Sort by last message time
    return processedProjects.sort((a, b) => {
      const aTime = a.last_message_at?.getTime() || 0;
      const bTime = b.last_message_at?.getTime() || 0;
      return bTime - aTime;
    });

  } catch (error) {
    console.error('Error fetching projects with messages:', error);
    return [];
  }
};

export const getMessagesForProject = async (projectId: string): Promise<Message[]> => {
  try {
    const { data: messages, error } = await supabase
      .from('messages')
      .select(`
        *,
        sender:profiles(id, full_name, email, role)
      `)
      .eq('project_id', projectId)
      .order('created_at', { ascending: true });

    if (error) throw error;

    // Debug logging
    console.log('Raw messages from database:', messages);
    console.log('First message sender data:', messages?.[0]?.sender);

    return messages?.map((message: any) => {
      const processedMessage = {
        id: message.id,
        project_id: message.project_id,
        sender_id: message.sender_id,
        content: message.content,
        message_type: message.message_type,
        attachment_url: message.attachment_url,
        is_read: message.is_read,
        created_at: new Date(message.created_at),
        sender: message.sender ? {
          id: message.sender.id,
          name: message.sender.full_name || 'Unknown User',
          email: message.sender.email || '',
          role: message.sender.role || 'client',
        } : undefined,
      };
      
      // Debug logging for processed message
      console.log('Processed message:', processedMessage);
      console.log('Message sender role:', processedMessage.sender?.role);
      
      return processedMessage;
    }) || [];

  } catch (error) {
    console.error('Error fetching messages:', error);
    return [];
  }
};

export const sendMessage = async (
  projectId: string,
  senderId: string,
  content: string,
  messageType: 'text' | 'image' | 'file' | 'system' = 'text',
  attachmentUrl?: string
): Promise<Message | null> => {
  try {
    // Validate inputs
    if (!projectId || !senderId || !content) {
      throw new Error('Missing required fields: projectId, senderId, or content');
    }

    const { data: message, error } = await supabase
      .from('messages')
      .insert({
        project_id: projectId,
        sender_id: senderId,
        content: content.trim(),
        message_type: messageType,
        attachment_url: attachmentUrl,
        is_read: false,
      })
      .select(`
        *,
        sender:profiles(id, full_name, email, role)
      `)
      .single();

    if (error) {
      console.error('Supabase error sending message:', error);
      throw error;
    }

    // Debug logging
    console.log('Raw message from database after insert:', message);
    console.log('Message sender data after insert:', message.sender);

    // Also update project activity log
    await supabase
      .from('project_activities')
      .insert({
        project_id: projectId,
        user_id: senderId,
        activity_type: 'message_sent',
        description: `New message: ${content.substring(0, 50)}${content.length > 50 ? '...' : ''}`,
      });

    return {
      id: message.id,
      project_id: message.project_id,
      sender_id: message.sender_id,
      content: message.content,
      message_type: message.message_type,
      attachment_url: message.attachment_url,
      is_read: message.is_read,
      created_at: new Date(message.created_at),
      sender: message.sender ? {
        id: message.sender.id,
        name: message.sender.full_name || 'Unknown User',
        email: message.sender.email || '',
        role: message.sender.role || 'client',
      } : undefined,
    };

  } catch (error) {
    console.error('Error sending message:', error);
    return null;
  }
};

export const markMessagesAsRead = async (projectId: string, userId: string): Promise<void> => {
  try {
    // Only mark messages as read if they're not from the current user
    // and if the current user has access to the project
    const { error } = await supabase
      .from('messages')
      .update({ is_read: true })
      .eq('project_id', projectId)
      .neq('sender_id', userId)
      .is('is_read', false); // Only update unread messages

    if (error) {
      console.error('Error marking messages as read:', error);
      throw error;
    }

  } catch (error) {
    console.error('Error marking messages as read:', error);
    // Don't throw here to prevent breaking the UI
  }
};

// Helper function
function getProgressFromStatus(status: string): number {
  switch (status) {
    case 'planning':
      return 10;
    case 'in_progress':
      return 50;
    case 'on_hold':
      return 35;
    case 'completed':
      return 100;
    case 'cancelled':
      return 0;
    default:
      return 0;
  }
}

// Set up realtime subscription for messages
export const subscribeToMessages = (
  projectId: string,
  onNewMessage: (message: Message) => void,
  onMessageUpdated: (message: Message) => void
) => {
  return supabase
    .channel(`messages_${projectId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
        filter: `project_id=eq.${projectId}`,
      },
      (payload) => {
        // Fetch full message with sender info
        getMessagesForProject(projectId).then((messages) => {
          const newMessage = messages.find(msg => msg.id === payload.new.id);
          if (newMessage) {
            onNewMessage(newMessage);
          }
        });
      }
    )
    .on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'messages',
        filter: `project_id=eq.${projectId}`,
      },
      (payload) => {
        // Fetch updated message with sender info
        getMessagesForProject(projectId).then((messages) => {
          const updatedMessage = messages.find(msg => msg.id === payload.new.id);
          if (updatedMessage) {
            onMessageUpdated(updatedMessage);
          }
        });
      }
    )
    .subscribe();
};
