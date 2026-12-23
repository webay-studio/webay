// 예전 시험 주소. 새 편집 화면은 /my 하나다 (화면 코드는 app/_area/SiteEditor.area.tsx).
import { redirect } from 'next/navigation';

export default function Editor3Page() {
  redirect('/my');
}
