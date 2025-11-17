/**
 * Client WebSocket pour Arena Live avec reconnexion automatique
 */

import type { WSMessage, WSMessageType } from '@arena/shared';
import { TIMEOUTS } from '@arena/shared';
import { ReconnectManager } from './reconnect-manager';
import { MessageQueue } from './message-queue';

export type WSEventListener<T = any> = (payload: T) => void;

export interface ArenaWSClientOptions {
  url: string;
  autoConnect?: boolean;
  reconnect?: boolean;
  maxReconnectAttempts?: number;
  reconnectDelay?: number;
  pingInterval?: number;
  debug?: boolean;
}

export class ArenaWSClient {
  private ws: WebSocket | null = null;
  private url: string;
  private listeners = new Map<WSMessageType, Set<WSEventListener>>();
  private reconnectManager: ReconnectManager;
  private messageQueue: MessageQueue;
  private pingInterval: number;
  private pingTimer?: NodeJS.Timeout;
  private pongTimeout?: NodeJS.Timeout;
  private debug: boolean;
  private isConnected = false;
  private isConnecting = false;

  constructor(options: ArenaWSClientOptions) {
    this.url = options.url;
    this.pingInterval = options.pingInterval ?? TIMEOUTS.WEBSOCKET_PING_INTERVAL;
    this.debug = options.debug ?? false;

    this.reconnectManager = new ReconnectManager({
      enabled: options.reconnect ?? true,
      maxAttempts: options.maxReconnectAttempts ?? TIMEOUTS.MAX_RECONNECT_ATTEMPTS,
      delay: options.reconnectDelay ?? TIMEOUTS.RECONNECT_DELAY,
    });

    this.messageQueue = new MessageQueue();

    if (options.autoConnect) {
      this.connect();
    }
  }

  /**
   * Connexion au serveur WebSocket
   */
  connect(): Promise<void> {
    if (this.isConnected || this.isConnecting) {
      this.log('Already connected or connecting');
      return Promise.resolve();
    }

    this.isConnecting = true;

    return new Promise((resolve, reject) => {
      try {
        this.ws = new WebSocket(this.url);

        this.ws.onopen = () => {
          this.log('Connected');
          this.isConnected = true;
          this.isConnecting = false;
          this.reconnectManager.reset();
          this.startPing();
          this.messageQueue.flush(msg => this.sendMessage(msg));
          resolve();
        };

        this.ws.onmessage = event => {
          this.handleMessage(event.data);
        };

        this.ws.onerror = error => {
          this.log('Error:', error);
          this.isConnecting = false;
        };

        this.ws.onclose = event => {
          this.log('Connection closed:', event.code, event.reason);
          this.isConnected = false;
          this.isConnecting = false;
          this.stopPing();

          if (this.reconnectManager.shouldReconnect()) {
            const delay = this.reconnectManager.getNextDelay();
            this.log(`Reconnecting in ${delay}ms...`);
            setTimeout(() => this.connect(), delay);
          }
        };
      } catch (error) {
        this.isConnecting = false;
        reject(error);
      }
    });
  }

  /**
   * Déconnexion
   */
  disconnect(): void {
    this.reconnectManager.disable();
    this.stopPing();
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.isConnected = false;
  }

  /**
   * Envoie un message
   */
  send<T = any>(type: WSMessageType, payload: T, gameSessionId?: string): void {
    const message: WSMessage<T> = {
      type,
      payload,
      timestamp: Date.now(),
      gameSessionId,
    };

    if (!this.isConnected) {
      this.log('Not connected, queueing message:', type);
      this.messageQueue.enqueue(message);
      return;
    }

    this.sendMessage(message);
  }

  /**
   * Envoie un message directement
   */
  private sendMessage(message: WSMessage): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      this.messageQueue.enqueue(message);
      return;
    }

    try {
      this.ws.send(JSON.stringify(message));
      this.log('Sent:', message.type);
    } catch (error) {
      this.log('Failed to send message:', error);
      this.messageQueue.enqueue(message);
    }
  }

  /**
   * Écoute un type de message
   */
  on<T = any>(type: WSMessageType, listener: WSEventListener<T>): () => void {
    if (!this.listeners.has(type)) {
      this.listeners.set(type, new Set());
    }
    this.listeners.get(type)!.add(listener);

    // Retourne une fonction pour unsubscribe
    return () => this.off(type, listener);
  }

  /**
   * Arrête d'écouter un type de message
   */
  off<T = any>(type: WSMessageType, listener: WSEventListener<T>): void {
    const listeners = this.listeners.get(type);
    if (listeners) {
      listeners.delete(listener);
    }
  }

  /**
   * Écoute un message une seule fois
   */
  once<T = any>(type: WSMessageType, listener: WSEventListener<T>): void {
    const onceListener: WSEventListener<T> = (payload: T) => {
      listener(payload);
      this.off(type, onceListener);
    };
    this.on(type, onceListener);
  }

  /**
   * Gestion des messages reçus
   */
  private handleMessage(data: string): void {
    try {
      const message: WSMessage = JSON.parse(data);
      this.log('Received:', message.type);

      // Gestion des pongs
      if (message.type === 'pong') {
        this.handlePong();
        return;
      }

      // Dispatch aux listeners
      const listeners = this.listeners.get(message.type);
      if (listeners) {
        listeners.forEach(listener => {
          try {
            listener(message.payload);
          } catch (error) {
            this.log('Error in listener:', error);
          }
        });
      }
    } catch (error) {
      this.log('Failed to parse message:', error);
    }
  }

  /**
   * Démarre le ping keepalive
   */
  private startPing(): void {
    this.stopPing();
    this.pingTimer = setInterval(() => {
      this.send('ping', {});
      this.schedulePongTimeout();
    }, this.pingInterval);
  }

  /**
   * Arrête le ping keepalive
   */
  private stopPing(): void {
    if (this.pingTimer) {
      clearInterval(this.pingTimer);
      this.pingTimer = undefined;
    }
    if (this.pongTimeout) {
      clearTimeout(this.pongTimeout);
      this.pongTimeout = undefined;
    }
  }

  /**
   * Programme le timeout du pong
   */
  private schedulePongTimeout(): void {
    if (this.pongTimeout) {
      clearTimeout(this.pongTimeout);
    }
    this.pongTimeout = setTimeout(() => {
      this.log('Pong timeout, disconnecting');
      this.disconnect();
      this.connect();
    }, TIMEOUTS.WEBSOCKET_PONG_TIMEOUT);
  }

  /**
   * Gère la réception d'un pong
   */
  private handlePong(): void {
    if (this.pongTimeout) {
      clearTimeout(this.pongTimeout);
      this.pongTimeout = undefined;
    }
  }

  /**
   * Vérifie si le client est connecté
   */
  isConnectedToServer(): boolean {
    return this.isConnected;
  }

  /**
   * Log debug
   */
  private log(...args: any[]): void {
    if (this.debug) {
      console.log('[ArenaWS]', ...args);
    }
  }
}
