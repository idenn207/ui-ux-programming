# TeraB 서비스 소개 페이지

- **GitHub Repository URL**: <https://github.com/idenn207/ui-ux-programming/>
- **Published Website URL**: <https://idenn207.github.io/ui-ux-programming/step12/>

## 12주차 UI 컴포넌트

| 종류 | 사용 위치 | 사용 목적 | 동작 방법 |
| --- | --- | --- | --- |
| 탭 | 주요 기능 | 기능 설명을 하나씩 골라 보기 | 클릭 또는 방향키로 탭 이동, 선택한 탭은 글자와 밑줄 색으로 표시 |
| 아코디언 | 자주 묻는 질문 | 필요한 답만 펼쳐 보기 | 클릭 또는 Enter로 열기 / 닫기, 위아래 방향키로 질문 이동, 열린 질문은 색과 화살표 방향으로 표시 |
| 모달 | 개인정보 수집 안내, 신청 상세 | 확인이 필요한 내용을 화면 위에 띄워 보기 | 버튼으로 열기, 닫기 버튼이나 Esc로 닫기 |

## 재사용 구조

- 탭은 `setupTabs()`, 아코디언은 `setupAccordion()` 함수 하나로 같은 구조의 컴포넌트에 모두 적용
- 탭과 아코디언의 방향키 이동은 `getKeyIndex()` 함수를 같이 사용
- 신청 상세 모달의 닫기 버튼은 `data-modal-close` 속성만 붙이면 공통 클릭 처리로 닫힘
- 공통 스타일은 `.tab`, `.accordion__*`, `.modal`, `.card` 클래스로 정리

## 접근성

- 탭은 `aria-selected`, 아코디언은 `aria-expanded`로 현재 상태 전달
- 모든 버튼에 초점 표시, 닫기 아이콘 버튼은 `aria-label`로 이름 지정
