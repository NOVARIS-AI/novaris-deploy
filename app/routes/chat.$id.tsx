import { ClientOnly } from 'remix-utils/client-only';
import { BaseChat } from '~/components/chat/BaseChat';
import { Chat } from '~/components/chat/Chat.client';

export default function ChatRoute() {
  return <ClientOnly fallback={<BaseChat showSidebar={false} />}>{() => <Chat />}</ClientOnly>;
}
