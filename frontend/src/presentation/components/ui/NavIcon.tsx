import type { IconName } from '@/presentation/roles/roleConfig';
import {
  IconBell,
  IconChat,
  IconClock,
  IconFile,
  IconHeart,
  IconHome,
  IconList,
  IconPlus,
  IconShield,
  IconStore,
  IconUser,
  IconUsers,
} from './Icons';

const MAP = {
  bell: IconBell,
  user: IconUser,
  plus: IconPlus,
  heart: IconHeart,
  chat: IconChat,
  store: IconStore,
  list: IconList,
  shield: IconShield,
  file: IconFile,
  users: IconUsers,
  clock: IconClock,
  home: IconHome,
} satisfies Record<IconName, (p: { size?: number }) => React.ReactNode>;

export function NavIcon({ name, size = 16 }: { name?: IconName; size?: number }) {
  if (!name) return null;
  const Icon = MAP[name];
  return <Icon size={size} />;
}
