/**
 * Chat Socket Service - DISABLED
 * WebSocket functionality is disabled. Using HTTP polling instead.
 * This file provides stub methods for backward compatibility.
 */

class ChatSocketService {
  // Stub - WebSocket is disabled
  connect(): void {
    // Disabled - using HTTP polling
  }

  disconnect(): void {
    // Disabled
  }

  joinConversation(_conversationId: number): void {
    // Disabled
  }

  leaveConversation(_conversationId: number): void {
    // Disabled
  }

  isUserOnline(_userId: number): boolean {
    return false;
  }

  getOnlineUsers(): number[] {
    return [];
  }

  get connected(): boolean {
    return false;
  }
}

// Singleton instance
export const chatSocketService = new ChatSocketService();
export default chatSocketService;
