import { useState } from "react";
import { createMockGateway } from "../integrations/gatewayMock";
import {
  attemptSend,
  canSend,
  enqueueMessages,
  recoverInterrupted,
  replaceMessage,
  type MessageDraft,
  type OutboxMessage,
} from "../integrations/notifications";

/** Ilmoitusjonon tila ja lähetys. Gateway on mock, joten mitään ei lähetetä oikeasti. */
export function useOutbox(initial: OutboxMessage[]) {
  const [messages, setMessages] = useState<OutboxMessage[]>(() =>
    recoverInterrupted(initial),
  );
  const [autoSend, setAutoSend] = useState(true);
  const [outage, setOutage] = useState(false);
  const [gateway] = useState(() =>
    createMockGateway({ failEvery: 3, delayMs: 500 }),
  );

  const deliver = async (message: OutboxMessage) => {
    setMessages((prev) =>
      replaceMessage(prev, { ...message, status: "sending" }),
    );
    const result = await attemptSend(message, gateway);
    // Jos jono on tällä välin nollattu, päivitys ei osu mihinkään
    setMessages((prev) => replaceMessage(prev, result));
  };

  const enqueue = (drafts: MessageDraft[]) => {
    const { queue, added } = enqueueMessages(messages, drafts);
    setMessages(queue);
    if (autoSend) {
      for (const message of added) void deliver(message);
    }
  };

  const sendPending = () => {
    for (const message of messages.filter(canSend)) void deliver(message);
  };

  const updateOutage = (value: boolean) => {
    gateway.setOutage(value);
    setOutage(value);
  };

  const reset = () => setMessages([]);

  return {
    messages,
    autoSend,
    setAutoSend,
    outage,
    setOutage: updateOutage,
    enqueue,
    sendOne: deliver,
    sendPending,
    reset,
  };
}
