// 부품 패널 자리. 실제 패널은 다른 작업자가 만든다 (합칠 때 이 파일을 그쪽 파일로 바꾼다).
// 계약: getFigcraft() 가 편집기 명령 실행기(figcraft)를 돌려준다. 아직 편집기가 안 떴으면 null.
export default function PartsPanel({ getFigcraft }: { getFigcraft: () => { execute(cmd: string, params?: unknown): Promise<any> } | null }) {
  void getFigcraft;
  return (
    <aside aria-label="부품" className="flex h-full w-full items-center justify-center p-4 text-center text-sm text-neutral-500">
      부품 패널 자리
    </aside>
  );
}
