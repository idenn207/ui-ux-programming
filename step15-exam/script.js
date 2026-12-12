(function () {
  'use strict';

  const storageKey = 'terab-storages-v2';
  const draftKey = 'terab-storage-draft-v2';
  const themeKey = 'terab-theme';
  // 저장 실패 경로를 시험할 때 주소에 ?save-error 를 붙인다
  const forceSaveFailure = new URLSearchParams(location.search).has('save-error');

  /* ---------- 요금 ---------- */

  const capacityPrices = { 1: 4900, 5: 14900, 10: 24900 };
  const memberPrice = 2000;
  const linkPrice = 1000;
  const maxMembers = 6;

  function won(amount) {
    return amount.toLocaleString('ko-KR') + '원';
  }

  // 보관값(localStorage, sessionStorage)과 폼 값을 같은 규칙으로 고른다
  function sanitizePlan(raw) {
    // 문자열, 숫자가 아닌 보관값은 변환하다 예외가 날 수 있어 빈 값으로 본다
    const text = (value) => (typeof value === 'string' ? value : '');
    const number = (value) => (typeof value === 'string' || typeof value === 'number' ? Number(value) : NaN);
    const shareCount = number(raw.shareCount);

    return {
      name: text(raw.name).trim().slice(0, 20),
      nickname: text(raw.nickname).trim().slice(0, 10),
      capacity: Object.hasOwn(capacityPrices, String(number(raw.capacity))) ? number(raw.capacity) : 5,
      members: Math.min(maxMembers, Math.max(1, Math.round(number(raw.members)) || 1)),
      share: raw.share === true,
      shareCount: [1, 2, 3].includes(shareCount) ? shareCount : 2,
    };
  }

  function priceRows(plan) {
    const extraMembers = plan.members - 1;

    return [
      ['저장 용량 ' + plan.capacity + 'TB', capacityPrices[plan.capacity]],
      ['추가 멤버 ' + extraMembers + '명', extraMembers * memberPrice],
      [plan.share ? '공유 링크 ' + plan.shareCount + '개' : '공유 링크 없음', plan.share ? plan.shareCount * linkPrice : 0],
    ];
  }

  function monthlyTotal(plan) {
    return priceRows(plan).reduce((total, row) => total + row[1], 0);
  }

  function planRows(plan) {
    return [
      ['저장 용량', plan.capacity + 'TB'],
      ['멤버', plan.members + '명'],
      ['공유 링크', plan.share ? plan.shareCount + '개' : '없음'],
      ['월 요금', won(monthlyTotal(plan))],
    ];
  }

  console.assert(
    monthlyTotal(sanitizePlan({ capacity: 5, members: 3, share: true, shareCount: 2 })) === 20900,
    '월 요금 합계가 맞지 않습니다.',
  );
  console.assert(monthlyTotal(sanitizePlan({ capacity: 99, members: 99 })) === 24900, '잘못된 값 보정이 맞지 않습니다.');

  /* ---------- 공통 ---------- */

  function createText(tag, className, content) {
    const element = document.createElement(tag);
    element.className = className;
    element.textContent = content;
    return element;
  }

  function fillRows(list, rows) {
    list.replaceChildren(
      ...rows.map((row) => {
        const item = document.createElement('div');
        item.append(createText('dt', '', row[0]), createText('dd', '', row[1]));
        return item;
      }),
    );
  }

  function readStorage(storage, key) {
    try {
      return JSON.parse(storage.getItem(key));
    } catch {
      return null;
    }
  }

  function writeStorage(storage, key, value) {
    try {
      storage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  }

  /* ---------- 테마, 메뉴 ---------- */

  const themeButton = document.querySelector('#theme-button');
  const savedTheme = readStorage(localStorage, themeKey);

  function setTheme(isDark) {
    document.body.classList.toggle('dark', isDark);
    themeButton.setAttribute('aria-pressed', String(isDark));
  }

  setTheme(savedTheme === null ? matchMedia('(prefers-color-scheme: dark)').matches : savedTheme === 'dark');
  themeButton.addEventListener('click', () => {
    const isDark = !document.body.classList.contains('dark');
    setTheme(isDark);
    writeStorage(localStorage, themeKey, isDark ? 'dark' : 'light');
  });

  const menuToggle = document.querySelector('#menu-toggle');
  const mainNav = document.querySelector('#main-nav');
  const navLinks = mainNav.querySelectorAll('a');

  function setMenuOpen(isOpen) {
    mainNav.classList.toggle('is-open', isOpen);
    menuToggle.textContent = isOpen ? '메뉴 닫기' : '메뉴 열기';
    menuToggle.setAttribute('aria-expanded', String(isOpen));
  }

  menuToggle.addEventListener('click', () => {
    setMenuOpen(!mainNav.classList.contains('is-open'));
  });

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !mainNav.classList.contains('is-open') || document.querySelector('dialog[open]')) return;
    setMenuOpen(false);
    menuToggle.focus();
  });

  navLinks.forEach((link) => {
    link.addEventListener('click', () => setMenuOpen(false));
  });

  function updateCurrentNav() {
    let pageName = '서비스 소개';

    navLinks.forEach((link) => {
      const current = location.hash ? link.getAttribute('href') === location.hash : link === navLinks[0];

      if (current) {
        link.setAttribute('aria-current', 'location');
        pageName = link.textContent.trim();
      } else {
        link.removeAttribute('aria-current');
      }
    });

    document.title = 'TeraB | ' + pageName;
  }

  window.addEventListener('hashchange', updateCurrentNav);
  updateCurrentNav();

  /* ---------- 탭, 아코디언 ---------- */

  function getKeyIndex(key, index, length) {
    if (key === 'ArrowRight' || key === 'ArrowDown') return (index + 1) % length;
    if (key === 'ArrowLeft' || key === 'ArrowUp') return (index - 1 + length) % length;
    if (key === 'Home') return 0;
    if (key === 'End') return length - 1;
    return null;
  }

  function setupTabs(tablist) {
    const tabs = [...tablist.querySelectorAll('[role="tab"]')];

    function activateTab(nextTab) {
      tabs.forEach((tab) => {
        const selected = tab === nextTab;
        tab.setAttribute('aria-selected', String(selected));
        tab.tabIndex = selected ? 0 : -1;
        document.querySelector('#' + tab.getAttribute('aria-controls')).hidden = !selected;
      });
    }

    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => activateTab(tab));
      tab.addEventListener('keydown', (event) => {
        const nextIndex = getKeyIndex(event.key, index, tabs.length);
        if (nextIndex === null) return;
        event.preventDefault();
        activateTab(tabs[nextIndex]);
        tabs[nextIndex].focus();
      });
    });
  }

  function setupAccordion(accordion) {
    const buttons = [...accordion.querySelectorAll('.accordion__button')];

    buttons.forEach((button, index) => {
      button.addEventListener('click', () => {
        const open = button.getAttribute('aria-expanded') !== 'true';
        button.setAttribute('aria-expanded', String(open));
        document.querySelector('#' + button.getAttribute('aria-controls')).hidden = !open;
      });
      button.addEventListener('keydown', (event) => {
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') return;
        const nextIndex = getKeyIndex(event.key, index, buttons.length);
        if (nextIndex === null) return;
        event.preventDefault();
        buttons[nextIndex].focus();
      });
    });
  }

  document.querySelectorAll('[role="tablist"]').forEach(setupTabs);
  document.querySelectorAll('.accordion').forEach(setupAccordion);

  /* ---------- 저장한 구독 ---------- */

  function readItems() {
    const stored = readStorage(localStorage, storageKey);
    const ids = new Set();
    if (!Array.isArray(stored)) return [];

    return stored
      .filter((item) => item && typeof item.id === 'string' && typeof item.name === 'string' && item.name.trim())
      .filter((item) => !ids.has(item.id) && ids.add(item.id))
      .map((item) =>
        Object.assign(sanitizePlan(item), {
          id: item.id,
          cancelled: item.cancelled === true,
          createdAt: Number(item.createdAt) || 0,
        }),
      );
  }

  function saveItems(nextItems) {
    return !forceSaveFailure && writeStorage(localStorage, storageKey, nextItems);
  }

  let items = readItems();

  /* ---------- 신청 폼 ---------- */

  const flow = document.querySelector('#apply');
  const form = document.querySelector('#apply-form');
  const steps = [...form.querySelectorAll('.step')];
  const progressItems = [...flow.querySelectorAll('.progress__item')];
  const nameInput = document.querySelector('#storage-name');
  const nameCount = document.querySelector('#name-count');
  const nameError = document.querySelector('#name-error');
  const nicknameInput = document.querySelector('#nickname');
  const nicknameCount = document.querySelector('#nickname-count');
  const membersInput = document.querySelector('#members');
  const membersMinus = document.querySelector('#members-minus');
  const membersPlus = document.querySelector('#members-plus');
  const shareOption = document.querySelector('#share-option');
  const shareOptions = document.querySelector('#share-options');
  const agreeCheck = document.querySelector('#agree-check');
  const agreeError = document.querySelector('#agree-error');
  const saveButton = document.querySelector('#save-button');
  const editInfoButton = document.querySelector('#edit-info');
  const editOptionsButton = document.querySelector('#edit-options');
  const submitStatus = document.querySelector('#submit-status');
  const draftStatus = document.querySelector('#draft-status');
  const draftDiscard = document.querySelector('#draft-discard');
  let currentStep = 1;

  function getFormValues() {
    const data = new FormData(form);

    return sanitizePlan({
      name: data.get('name'),
      nickname: data.get('nickname'),
      capacity: data.get('capacity'),
      members: data.get('members'),
      share: data.get('share') === 'included',
      // 꺼진 fieldset 의 값은 FormData 에 없어서 직접 읽는다
      shareCount: form.elements.namedItem('share-count').value,
    });
  }

  // typing: 멤버 수를 입력하는 중에는 칸의 글자를 고치지 않고 요금만 맞춘다
  function syncFields(typing) {
    const plan = getFormValues();

    nameCount.textContent = nameInput.value.length + ' / 20자';
    nicknameCount.textContent = nicknameInput.value.length + ' / 10자';
    if (!typing) membersInput.value = plan.members;
    membersMinus.disabled = plan.members <= 1;
    membersPlus.disabled = plan.members >= maxMembers;
    shareOptions.disabled = !plan.share;

    form.querySelectorAll('[data-price-rows]').forEach((list) => {
      fillRows(list, priceRows(plan).map((row) => [row[0], won(row[1])]));
    });
    form.querySelectorAll('[data-price-total]').forEach((total) => {
      total.textContent = '월 ' + won(monthlyTotal(plan));
    });
    fillRows(document.querySelector('#summary-info'), [
      ['저장소 이름', plan.name],
      ['신청자', plan.nickname || '입력 안 함'],
    ]);
  }

  function nameProblem(value) {
    if (!value) return '저장소 이름을 입력해 주세요.';
    if (value.length < 2) return '저장소 이름을 2자 이상 입력해 주세요.';
    if (items.some((item) => !item.cancelled && item.name === value)) return '이미 쓰고 있는 이름이에요.';
    return '';
  }

  console.assert(nameProblem('') && nameProblem('가') && !nameProblem('새 이름 확인'), '이름 검사가 맞지 않습니다.');

  function validateName() {
    const message = nameProblem(nameInput.value.trim());

    nameError.textContent = message;
    if (message) nameInput.setAttribute('aria-invalid', 'true');
    else nameInput.removeAttribute('aria-invalid');
    return !message;
  }

  function setAgreeError(message) {
    agreeError.textContent = message;
    if (message) agreeCheck.setAttribute('aria-invalid', 'true');
    else agreeCheck.removeAttribute('aria-invalid');
  }

  function showStep(number) {
    currentStep = number;
    steps.forEach((step) => {
      step.hidden = Number(step.dataset.step) !== number;
    });
    progressItems.forEach((item, index) => {
      item.classList.toggle('is-done', index < number - 1);
      if (index === number - 1) item.setAttribute('aria-current', 'step');
      else item.removeAttribute('aria-current');
    });

    submitStatus.textContent = '';
    submitStatus.classList.remove('is-error');

    const heading = steps[number - 1].querySelector('h3');
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
    flow.scrollIntoView({ block: 'start' });
    saveDraft();
  }

  function setDraftStatus(message, type) {
    draftStatus.textContent = message;
    draftStatus.classList.toggle('is-error', type === 'error');
  }

  function clearDraft() {
    try {
      sessionStorage.removeItem(draftKey);
    } catch {
      // 지울 보관값을 읽지 못하는 경우라 복구 대상도 없다
    }
    draftDiscard.hidden = true;
    setDraftStatus('');
  }

  function saveDraft() {
    if (currentStep > 3) return;
    const plan = getFormValues();

    if (!plan.name && !plan.nickname && plan.capacity === 5 && plan.members === 1 && !plan.share) {
      clearDraft();
      return;
    }
    if (writeStorage(sessionStorage, draftKey, Object.assign(plan, { step: currentStep }))) setDraftStatus('');
    else setDraftStatus('임시 보관하지 못했어요.', 'error');
  }

  function handleFormChange(event) {
    syncFields(event && event.type === 'input');
    saveDraft();
  }

  form.addEventListener('input', handleFormChange);
  form.addEventListener('change', handleFormChange);

  nameInput.addEventListener('input', () => {
    if (nameInput.getAttribute('aria-invalid') === 'true') validateName();
  });

  function stepMembers(amount, pressed, other) {
    membersInput.value = Number(membersInput.value) + amount;
    handleFormChange();
    // 한도에 닿아 버튼이 꺼지면 초점이 사라지므로 반대쪽으로 옮긴다
    if (pressed.disabled) other.focus();
  }

  membersMinus.addEventListener('click', () => stepMembers(-1, membersMinus, membersPlus));
  membersPlus.addEventListener('click', () => stepMembers(1, membersPlus, membersMinus));
  agreeCheck.addEventListener('change', () => setAgreeError(''));

  function setSubmitState(loading, message, type) {
    form.setAttribute('aria-busy', String(loading));
    [saveButton, editInfoButton, editOptionsButton, draftDiscard, agreeCheck].forEach((control) => {
      control.disabled = loading;
    });
    saveButton.textContent = loading ? '저장하는 중…' : '구독 저장하기';
    submitStatus.textContent = message;
    submitStatus.classList.toggle('is-error', type === 'error');
  }

  function wait(milliseconds) {
    return new Promise((resolve) => setTimeout(resolve, milliseconds));
  }

  async function savePlan() {
    if (!validateName()) {
      showStep(1);
      nameInput.focus();
      return;
    }
    if (!agreeCheck.checked) {
      setAgreeError('동의하면 저장할 수 있어요.');
      agreeCheck.focus();
      return;
    }

    const item = Object.assign(getFormValues(), { id: String(Date.now()), cancelled: false, createdAt: Date.now() });

    setSubmitState(true, '구독을 저장하고 있어요.');
    await wait(600);

    if (!saveItems([item].concat(items))) {
      setSubmitState(false, '저장하지 못했어요. 다시 시도해 주세요.', 'error');
      saveButton.focus();
      return;
    }

    items.unshift(item);
    clearDraft();
    setFilter('active');
    archiveStatus.textContent = '';
    renderItems();
    setSubmitState(false, '');
    document.querySelector('#complete-title').textContent = '‘' + item.name + '’ 구독을 시작했어요';
    fillRows(document.querySelector('#complete-summary'), planRows(item));
    showStep(4);
  }

  function advance() {
    if (currentStep === 1) {
      if (validateName()) showStep(2);
      else nameInput.focus();
    } else if (currentStep === 2) {
      showStep(3);
    } else if (currentStep === 3 && !saveButton.disabled) {
      savePlan();
    }
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    advance();
  });
  document.querySelector('#info-next').addEventListener('click', advance);
  document.querySelector('#option-next').addEventListener('click', advance);
  document.querySelector('#option-prev').addEventListener('click', () => showStep(1));
  editInfoButton.addEventListener('click', () => showStep(1));
  editOptionsButton.addEventListener('click', () => showStep(2));

  function resetForm() {
    form.reset();
    nameError.textContent = '';
    nameInput.removeAttribute('aria-invalid');
    setAgreeError('');
    syncFields();
    showStep(1);
  }

  document.querySelector('#restart-button').addEventListener('click', () => {
    resetForm();
    nameInput.focus();
  });

  draftDiscard.addEventListener('click', () => {
    resetForm();
    nameInput.focus();
  });

  // 첫 화면, 빈 목록의 시작 버튼: 신청 구역으로 이동한 뒤 바로 입력할 수 있게 한다
  document.querySelectorAll('[data-start]').forEach((link) => {
    link.addEventListener('click', (event) => {
      if (link.getAttribute('href') !== '#apply') return;
      // 주소 이동이 초점을 지우므로 이동을 먼저 끝낸 뒤 이름 칸에 초점을 둔다
      event.preventDefault();
      location.hash = '#apply';
      if (currentStep === 4) resetForm();
      flow.scrollIntoView({ block: 'start' });
      if (currentStep === 1) nameInput.focus({ preventScroll: true });
      else steps[currentStep - 1].querySelector('h3').focus({ preventScroll: true });
    });
  });

  function restoreDraft() {
    const stored = readStorage(sessionStorage, draftKey);
    if (!stored || typeof stored !== 'object') return;
    const plan = sanitizePlan(stored);

    nameInput.value = plan.name;
    nicknameInput.value = plan.nickname;
    form.elements.namedItem('capacity').value = String(plan.capacity);
    membersInput.value = plan.members;
    shareOption.checked = plan.share;
    form.elements.namedItem('share-count').value = String(plan.shareCount);
    syncFields();

    const validStep = Number.isInteger(stored.step) && stored.step >= 1 && stored.step <= 3;
    showStep(validStep && !nameProblem(plan.name) ? stored.step : 1);
    if (!draftStatus.classList.contains('is-error')) setDraftStatus('작성하던 내용을 불러왔어요.');
    draftDiscard.hidden = false;
  }

  /* ---------- 내 저장소 ---------- */

  const planList = document.querySelector('#plan-list');
  const emptyState = document.querySelector('#empty-state');
  const emptyTitle = emptyState.querySelector('h3');
  const emptyAction = emptyState.querySelector('a');
  const planCount = document.querySelector('#plan-count');
  const archiveTotal = document.querySelector('#archive-total');
  const archiveStatus = document.querySelector('#archive-status');
  const filterButtons = document.querySelectorAll('.filter-button');
  const planDialog = document.querySelector('#plan-dialog');
  let currentFilter = 'all';

  function getVisibleItems() {
    return items.filter((item) => {
      if (currentFilter === 'all') return true;
      return currentFilter === 'cancelled' ? item.cancelled : !item.cancelled;
    });
  }

  function stateText(item) {
    return item.cancelled ? '해지됨' : '사용 중';
  }

  function createActionButton(text, action, item) {
    const button = createText('button', 'button-secondary', text);
    button.type = 'button';
    button.dataset.action = action;
    button.dataset.id = item.id;
    button.setAttribute('aria-label', '‘' + item.name + '’ ' + text);
    return button;
  }

  function createCard(item) {
    const card = createText('li', 'surface plan-card' + (item.cancelled ? ' is-cancelled' : ''), '');
    const rows = createText('dl', 'rows', '');
    const actions = createText('div', 'plan-actions', '');

    fillRows(rows, planRows(item));
    actions.append(
      createActionButton('자세히 보기', 'open', item),
      createActionButton(item.cancelled ? '해지 되돌리기' : '구독 해지하기', 'toggle', item),
    );
    card.append(createText('span', 'badge', stateText(item)), createText('h3', '', item.name), rows, actions);
    return card;
  }

  function activeTotal() {
    return won(items.filter((item) => !item.cancelled).reduce((total, item) => total + monthlyTotal(item), 0));
  }

  function renderItems() {
    const visibleItems = getVisibleItems();
    const filtered = currentFilter !== 'all';

    planList.hidden = visibleItems.length === 0;
    emptyState.hidden = visibleItems.length !== 0;
    emptyTitle.textContent = filtered ? '이 상태의 저장소가 없어요' : '아직 구독한 저장소가 없어요';
    emptyAction.textContent = filtered ? '전체 보기' : '저장소 구독 신청하기';
    emptyAction.setAttribute('href', filtered ? '#archive' : '#apply');
    planCount.textContent = String(visibleItems.length);
    archiveTotal.textContent = activeTotal();

    planList.replaceChildren(...visibleItems.map(createCard));
  }

  function setFilter(value) {
    currentFilter = value;
    filterButtons.forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.filter === value));
    });
  }

  filterButtons.forEach((button) => {
    button.addEventListener('click', () => {
      setFilter(button.dataset.filter);
      renderItems();
      archiveStatus.className = 'status-message';
      archiveStatus.textContent = button.textContent.trim() + ' 저장소 ' + getVisibleItems().length + '개';
    });
  });

  emptyAction.addEventListener('click', (event) => {
    if (currentFilter === 'all') return;
    event.preventDefault();
    const allButton = document.querySelector('[data-filter="all"]');
    allButton.click();
    allButton.focus();
  });

  function openDialog(item) {
    const state = document.querySelector('#dialog-state');

    state.textContent = stateText(item);
    state.classList.toggle('is-cancelled', item.cancelled);
    document.querySelector('#dialog-title').textContent = item.name;
    fillRows(document.querySelector('#dialog-info'), [
      ['신청자', item.nickname || '입력 안 함'],
      ['신청일', item.createdAt ? new Date(item.createdAt).toLocaleDateString('ko-KR') : '기록 없음'],
    ]);
    fillRows(planDialog.querySelector('[data-dialog-price]'), priceRows(item).map((row) => [row[0], won(row[1])]));
    document.querySelector('#dialog-total').textContent = '월 ' + won(monthlyTotal(item));
    planDialog.showModal();
  }

  document.querySelector('#dialog-close').addEventListener('click', () => planDialog.close());

  planList.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-action]');
    if (!button) return;
    const item = items.find((entry) => entry.id === button.dataset.id);
    if (!item) return;

    if (button.dataset.action === 'open') {
      openDialog(item);
      return;
    }

    if (item.cancelled && nameProblem(item.name)) {
      archiveStatus.className = 'status-message is-error';
      archiveStatus.textContent = '같은 이름의 저장소를 쓰고 있어서 되돌릴 수 없어요.';
      return;
    }

    // 저장에 성공한 뒤에만 화면을 바꾼다
    const nextItems = items.map((entry) => (entry === item ? Object.assign({}, item, { cancelled: !item.cancelled }) : entry));
    if (!saveItems(nextItems)) {
      archiveStatus.className = 'status-message is-error';
      archiveStatus.textContent = '저장하지 못했어요. 다시 시도해 주세요.';
      return;
    }
    items = nextItems;
    const changed = items.find((entry) => entry.id === item.id);
    // 필터를 다시 누르기 전까지 카드를 제자리에 둔다. 사라지면 같은 자리의 다음 클릭이 다른 저장소에 닿는다
    const card = createCard(changed);
    button.closest('li').replaceWith(card);
    archiveTotal.textContent = activeTotal();
    archiveStatus.className = 'status-message is-success';
    archiveStatus.textContent = '‘' + changed.name + '’ 구독을 ' + (changed.cancelled ? '해지했어요.' : '되돌렸어요.');

    card.querySelector('[data-action="toggle"]').focus();
  });

  /* ---------- 문의 ---------- */

  const emailInput = document.querySelector('#email');
  const contactButton = document.querySelector('#contact-button');
  const contactMessage = document.querySelector('#contact-message');

  document.querySelector('#contact-form').addEventListener('submit', (event) => {
    event.preventDefault();

    const email = emailInput.value.trim();
    let error = '';

    if (!email) error = '이메일을 입력해 주세요.';
    else if (!emailInput.validity.valid) error = '이메일 주소를 다시 확인해 주세요.';

    if (error) {
      emailInput.setAttribute('aria-invalid', 'true');
      contactMessage.className = 'status-message is-error';
      contactMessage.textContent = error;
      emailInput.focus();
      return;
    }

    emailInput.removeAttribute('aria-invalid');
    contactMessage.className = 'status-message is-success';
    contactMessage.textContent = email + '로 답변을 보낼게요.';
    contactButton.textContent = '문의를 보냈어요';
    contactButton.disabled = true;
  });

  emailInput.addEventListener('input', () => {
    contactButton.textContent = '문의 보내기';
    contactButton.disabled = false;
  });

  /* ---------- 시작 ---------- */

  syncFields();
  renderItems();
  restoreDraft();
})();
