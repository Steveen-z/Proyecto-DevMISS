import { redirect } from 'next/navigation';

/** La entrada de cada rol es su panel en /perfil. */
export default function RoleIndex() {
  redirect('/perfil');
}
