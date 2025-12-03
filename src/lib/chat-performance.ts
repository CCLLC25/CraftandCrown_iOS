import { supabase } from './supabase';

// Performance monitoring for chat system
export class ChatPerformanceMonitor {
  private messageCache = new Map<string, any[]>();
  private lastFetchTime = new Map<string, number>();
  private cacheExpiry = 5 * 60 * 1000; // 5 minutes
  private maxCacheSize = 100;
  private performanceMetrics = {
    messageLoadTime: [] as number[],
    cacheHitRate: 0,
    totalRequests: 0,
    cachedRequests: 0,
  };

  // Debounced message sending to prevent spam
  private sendQueue = new Map<string, NodeJS.Timeout>();
  private sendDelay = 300; // 300ms delay

  // Real-time connection management
  private activeChannels = new Map<string, any>();
  private reconnectAttempts = new Map<string, number>();
  private maxReconnectAttempts = 5;

  // Message batching for better performance
  private messageBatch = new Map<string, any[]>();
  private batchTimeout = new Map<string, NodeJS.Timeout>();
  private batchDelay = 100; // 100ms batch delay

  constructor() {
    this.setupPerformanceObserver();
    this.setupServiceWorker();
  }

  // Performance monitoring
  private setupPerformanceObserver() {
    if ('PerformanceObserver' in window) {
      try {
        const observer = new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            if (entry.name.includes('chat') || entry.name.includes('message')) {
              this.performanceMetrics.messageLoadTime.push(entry.duration);
              // Keep only last 100 measurements
              if (this.performanceMetrics.messageLoadTime.length > 100) {
                this.performanceMetrics.messageLoadTime.shift();
              }
            }
          }
        });
        observer.observe({ entryTypes: ['measure'] });
      } catch (error) {
        console.warn('PerformanceObserver not supported:', error);
      }
    }
  }

  // Service Worker setup for offline support
  private async setupServiceWorker() {
    if ('serviceWorker' in navigator) {
      try {
        const registration = await navigator.serviceWorker.register('/sw.js');
        console.log('Service Worker registered:', registration);
        
        // Handle offline message queue
        navigator.serviceWorker.addEventListener('message', (event) => {
          if (event.data.type === 'OFFLINE_MESSAGE_QUEUE') {
            this.processOfflineMessages(event.data.messages);
          }
        });
      } catch (error) {
        console.warn('Service Worker registration failed:', error);
      }
    }
  }

  // Smart message caching with LRU eviction
  async getMessages(projectId: string, forceRefresh = false): Promise<any[]> {
    const cacheKey = `messages_${projectId}`;
    const now = Date.now();
    
    // Check cache first
    if (!forceRefresh && this.messageCache.has(cacheKey)) {
      const cached = this.messageCache.get(cacheKey);
      const lastFetch = this.lastFetchTime.get(cacheKey) || 0;
      
      if (now - lastFetch < this.cacheExpiry && cached) {
        this.performanceMetrics.cachedRequests++;
        this.performanceMetrics.totalRequests++;
        this.updateCacheHitRate();
        return cached;
      }
    }

    // Fetch from database
    const startTime = performance.now();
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

      const loadTime = performance.now() - startTime;
      this.performanceMetrics.messageLoadTime.push(loadTime);

      // Cache the results
      this.setCache(cacheKey, messages || []);
      this.lastFetchTime.set(cacheKey, now);

      this.performanceMetrics.totalRequests++;
      this.updateCacheHitRate();

      return messages || [];
    } catch (error) {
      console.error('Error fetching messages:', error);
      // Return cached data if available, even if expired
      const cached = this.messageCache.get(cacheKey);
      if (cached) return cached;
      throw error;
    }
  }

  // Smart caching with LRU eviction
  private setCache(key: string, data: any[]) {
    // Remove oldest entries if cache is full
    if (this.messageCache.size >= this.maxCacheSize) {
      const oldestKey = this.messageCache.keys().next().value;
      if (oldestKey) {
        this.messageCache.delete(oldestKey);
        this.lastFetchTime.delete(oldestKey);
      }
    }

    this.messageCache.set(key, data);
  }

  // Debounced message sending
  async sendMessage(projectId: string, messageData: any): Promise<any> {
    const queueKey = `send_${projectId}`;
    
    // Clear existing timeout
    if (this.sendQueue.has(queueKey)) {
      clearTimeout(this.sendQueue.get(queueKey)!);
    }

    return new Promise((resolve, reject) => {
      const timeout = setTimeout(async () => {
        try {
          // Add to batch for better performance
          this.addToBatch(projectId, messageData);
          
          // Send immediately if batch is full
          const batch = this.messageBatch.get(projectId) || [];
          if (batch.length >= 5) {
            await this.flushBatch(projectId);
          }
          
          resolve({ success: true, batched: true });
        } catch (error) {
          reject(error);
        }
      }, this.sendDelay);

      this.sendQueue.set(queueKey, timeout);
    });
  }

  // Message batching for better performance
  private addToBatch(projectId: string, messageData: any) {
    if (!this.messageBatch.has(projectId)) {
      this.messageBatch.set(projectId, []);
    }

    const batch = this.messageBatch.get(projectId)!;
    batch.push(messageData);

    // Set timeout to flush batch
    if (this.batchTimeout.has(projectId)) {
      clearTimeout(this.batchTimeout.get(projectId)!);
    }

    const timeout = setTimeout(() => {
      this.flushBatch(projectId);
    }, this.batchDelay);

    this.batchTimeout.set(projectId, timeout);
  }

  // Flush message batch
  private async flushBatch(projectId: string) {
    const batch = this.messageBatch.get(projectId) || [];
    if (batch.length === 0) return;

    try {
      // Send batch to database
      const { data, error } = await supabase
        .from('messages')
        .insert(batch)
        .select();

      if (error) throw error;

      // Clear batch
      this.messageBatch.set(projectId, []);
      this.batchTimeout.delete(projectId);

      // Update cache
      const cacheKey = `messages_${projectId}`;
      const cached = this.messageCache.get(cacheKey) || [];
      this.setCache(cacheKey, [...cached, ...data]);

      console.log(`Sent ${batch.length} messages in batch`);
    } catch (error) {
      console.error('Error flushing message batch:', error);
      // Queue for retry
      this.queueForRetry(projectId, batch);
    }
  }

  // Retry mechanism for failed messages
  private retryQueue = new Map<string, any[]>();
  private async queueForRetry(projectId: string, messages: any[]) {
    if (!this.retryQueue.has(projectId)) {
      this.retryQueue.set(projectId, []);
    }

    const queue = this.retryQueue.get(projectId)!;
    queue.push(...messages);

    // Retry after 5 seconds
    setTimeout(() => {
      this.retryFailedMessages(projectId);
    }, 5000);
  }

  private async retryFailedMessages(projectId: string) {
    const queue = this.retryQueue.get(projectId) || [];
    if (queue.length === 0) return;

    try {
      const { error } = await supabase
        .from('messages')
        .insert(queue)
        .select();

      if (!error) {
        this.retryQueue.delete(projectId);
        console.log(`Retried ${queue.length} messages successfully`);
      }
    } catch (error) {
      console.error('Retry failed:', error);
    }
  }

  // Real-time connection management
  async subscribeToMessages(projectId: string, onMessage: (message: any) => void) {
    const channelKey = `messages_${projectId}`;
    
    // Clean up existing channel
    if (this.activeChannels.has(channelKey)) {
      this.activeChannels.get(channelKey)?.unsubscribe();
    }

    try {
      const channel = supabase
        .channel(channelKey)
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'messages',
            filter: `project_id=eq.${projectId}`,
          },
          (payload) => {
            onMessage(payload.new);
            this.updateCache(`messages_${projectId}`, payload.new);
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
            this.updateCache(`messages_${projectId}`, payload.new);
          }
        )
        .subscribe((status) => {
          if (status === 'CHANNEL_ERROR') {
            this.handleChannelError(projectId);
          }
        });

      this.activeChannels.set(channelKey, channel);
    } catch (error) {
      console.error('Error subscribing to messages:', error);
      this.handleChannelError(projectId);
    }
  }

  // Handle channel errors with exponential backoff
  private async handleChannelError(projectId: string) {
    const attempts = this.reconnectAttempts.get(projectId) || 0;
    
    if (attempts < this.maxReconnectAttempts) {
      const delay = Math.pow(2, attempts) * 1000; // Exponential backoff
      
      this.reconnectAttempts.set(projectId, attempts + 1);
      
      setTimeout(() => {
        this.reconnectToChannel(projectId);
      }, delay);
    } else {
      console.error(`Max reconnection attempts reached for project ${projectId}`);
      this.reconnectAttempts.delete(projectId);
    }
  }

  private async reconnectToChannel(projectId: string) {
    try {
      const channel = this.activeChannels.get(`messages_${projectId}`);
      if (channel) {
        await channel.subscribe();
        this.reconnectAttempts.delete(projectId);
      }
    } catch (error) {
      console.error('Reconnection failed:', error);
    }
  }

  // Update cache with new message
  private updateCache(cacheKey: string, newMessage: any) {
    const cached = this.messageCache.get(cacheKey) || [];
    const updated = [...cached, newMessage];
    
    // Sort by creation time
    updated.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
    
    this.setCache(cacheKey, updated);
  }

  // Update cache hit rate
  private updateCacheHitRate() {
    this.performanceMetrics.cacheHitRate = 
      (this.performanceMetrics.cachedRequests / this.performanceMetrics.totalRequests) * 100;
  }

  // Get performance metrics
  getPerformanceMetrics() {
    const avgLoadTime = this.performanceMetrics.messageLoadTime.length > 0
      ? this.performanceMetrics.messageLoadTime.reduce((a, b) => a + b, 0) / this.performanceMetrics.messageLoadTime.length
      : 0;

    return {
      averageMessageLoadTime: avgLoadTime.toFixed(2),
      cacheHitRate: this.performanceMetrics.cacheHitRate.toFixed(2),
      totalRequests: this.performanceMetrics.totalRequests,
      cachedRequests: this.performanceMetrics.cachedRequests,
      cacheSize: this.messageCache.size,
      activeChannels: this.activeChannels.size,
    };
  }

  // Cleanup
  cleanup() {
    // Clear all timeouts
    this.sendQueue.forEach(timeout => clearTimeout(timeout));
    this.batchTimeout.forEach(timeout => clearTimeout(timeout));
    
    // Unsubscribe from all channels
    this.activeChannels.forEach(channel => channel.unsubscribe());
    
    // Clear caches
    this.messageCache.clear();
    this.lastFetchTime.clear();
    this.messageBatch.clear();
    this.retryQueue.clear();
    this.reconnectAttempts.clear();
  }

  // Process offline messages
  private async processOfflineMessages(messages: any[]) {
    try {
      const { error } = await supabase
        .from('messages')
        .insert(messages)
        .select();

      if (!error) {
        console.log(`Processed ${messages.length} offline messages`);
      }
    } catch (error) {
      console.error('Error processing offline messages:', error);
    }
  }
}

// Export singleton instance
export const chatPerformanceMonitor = new ChatPerformanceMonitor();

// Cleanup on page unload
if (typeof window !== 'undefined') {
  window.addEventListener('beforeunload', () => {
    chatPerformanceMonitor.cleanup();
  });
}
