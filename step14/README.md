# TeraB 서비스 소개 페이지

- **GitHub Repository URL**: <https://github.com/idenn207/ui-ux-programming/>
- **Published Website URL**: <https://idenn207.github.io/ui-ux-programming/step14/>

## 14주차 · 사용성 개선

1. **처음부터 입력하기 뒤 커서**: 양식만 비워지고 커서가 이름 칸에 오지 않아 입력칸을 다시 눌러야 함 → 비운 직후 이름 칸으로 초점 이동 → 누른 직후 입력한 첫 글자가 이름 칸에 들어감
2. **저장한 신청이 가려짐**: ‘취소됨’을 고른 채 저장하면 새 카드가 안 보이고 ‘전체’를 눌러야 보임 → 저장에 성공하면 목록을 ‘사용 중’으로 전환 → 같은 순서로 저장하자 새 카드가 바로 보임
3. **전체 점검**: 390px 가로 넘침 없음, Tab 순서와 초점 테두리, 오류 안내, 메뉴·테마·탭·FAQ·내 신청·도입 문의 동작 확인

| 수정 전 | 수정 후 |
| --- | --- |
| ![수정 전 내 신청: 취소됨 선택, 새 신청 없음](assets/images/before-archive.png) | ![수정 후 내 신청: 사용 중 선택, 새 신청 표시](assets/images/after-archive.png) |
