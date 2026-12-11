// 가입은 따로 없다: 구글로 처음 들어오면 그때 계정이 된다. /signup 은 /login 으로 보낸다.
import { redirect } from 'next/navigation';

export default function SignupPage() {
  redirect('/login');
}
