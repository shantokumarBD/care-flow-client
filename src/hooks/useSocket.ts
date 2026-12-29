'use client';

import { useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { PublicQueueState } from '@/lib/types';

interface UseSocketOptions {
  authenticated: boolean;
  queueTarget?: { branchId: string; doctorId: string; clinicDate: string } | null;
  onQueueUpdated?: (queue: PublicQueueState) => void;
  onNotification?: () => void;
}

export function useSocket({
  authenticated,
  queueTarget,
  onQueueUpdated,
  onNotification,
}: UseSocketOptions) {
  const queueCbRef = useRef(onQueueUpdated);
  const notifCbRef = useRef(onNotification);
  queueCbRef.current = onQueueUpdated;
  notifCbRef.current = onNotification;

  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    const socketUrl = process.env.NEXT_PUBLIC_SOCKET_URL;
    if (!socketUrl) return;

    const socket = io(socketUrl, {
      transports: ['websocket', 'polling'],
      // Fetch a fresh 60s token on every connect and reconnect
      auth: async (cb) => {
        if (!authenticated) {
          cb({});
          return;
        }
        try {
          const res = await fetch('/api/auth/socket-token', { credentials: 'include' });
          const json = (await res.json()) as { success?: boolean; data?: { token?: string } };
          cb(json.data?.token ? { token: json.data.token } : {});
        } catch {
          cb({});
        }
      },
    });

    socket.on('queue:updated', (queue: PublicQueueState) => {
      queueCbRef.current?.(queue);
    });

    socket.on('notification:new', () => {
      notifCbRef.current?.();
    });

    socketRef.current = socket;

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [authenticated]);

  useEffect(() => {
    const socket = socketRef.current;
    if (!socket || !queueTarget) return;

    socket.emit('queue:join', queueTarget);
    return () => {
      socket.emit('queue:leave', queueTarget);
    };
  }, [queueTarget]);
}