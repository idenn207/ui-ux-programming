(function () {
  const storageKey = 'terab-applications-v1';
  const forceSaveFailure = new URLSearchParams(location.search).has('save-error');

  const themeButton = document.querySelector('#theme-button');

  function handleThemeClick() {
    const isDark = document.body.classList.toggle('dark');

    themeButton.setAttribute('aria-pressed', String(isDark));
  }
  themeButton.addEventListener('click', handleThemeClick);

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
    const currentHash = location.hash;
    let pageName = '서비스 소개';

    navLinks.forEach((link) => {
      const current = currentHash ? link.getAttribute('href') === currentHash : link === navLinks[0];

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

  document.addEventListener('click', (event) => {
    const closeButton = event.target.closest('[data-modal-close]');
    if (closeButton) closeButton.closest('dialog').close();
  });

  const agreeCheck = document.querySelector('#agreeCheck');
  const agreeMessage = document.querySelector('#agreeMessage');
  const startButton = document.querySelector('#startButton');
  const recordingDialog = document.querySelector('#recording-dialog');
  const recordingCancel = document.querySelector('#recording-cancel');
  const recordingConfirm = document.querySelector('#recording-confirm');
  const trainingFlow = document.querySelector('#training-flow');

  function handleAgreeChange() {
    agreeCheck.removeAttribute('aria-invalid');
    agreeMessage.textContent = '';
  }
  agreeCheck.addEventListener('change', handleAgreeChange);
  agreeCheck.addEventListener('change', () => {
    if (agreeCheck.checked) return;
    trainingFlow.hidden = true;
    clearDraft();
  });

  function revokeAgreement() {
    agreeCheck.checked = false;
    trainingFlow.hidden = true;
    clearDraft();
    handleAgreeChange();
    agreeCheck.focus();
  }

  startButton.addEventListener('click', () => {
    if (!agreeCheck.checked) {
      agreeCheck.setAttribute('aria-invalid', 'true');
      agreeMessage.textContent = '개인정보 수집에 동의해 주세요.';
      agreeCheck.focus();
      return;
    }
    recordingDialog.showModal();
  });

  recordingCancel.addEventListener('click', () => {
    recordingDialog.close();
    revokeAgreement();
  });

  recordingDialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    recordingDialog.close();
    revokeAgreement();
  });

  recordingConfirm.addEventListener('click', () => {
    recordingDialog.close();
    trainingFlow.hidden = false;
    showStep(1);
  });

  const form = document.querySelector('#apply-form');
  const steps = [...form.querySelectorAll('.step')];
  const progressItems = [...trainingFlow.querySelectorAll('.progress__item')];
  const nameInput = document.querySelector('#storage-name');
  const nameCount = document.querySelector('#name-count');
  const nameError = document.querySelector('#name-error');
  const nicknameInput = document.querySelector('#nickname');
  const nicknameCount = document.querySelector('#nickname-count');
  const shareOption = document.querySelector('#share-option');
  const shareOptions = document.querySelector('#share-options');
  const shareCountInputs = [...shareOptions.querySelectorAll('input')];
  const saveButton = document.querySelector('#save-button');
  const editInfoButton = document.querySelector('#edit-info');
  const editOptionsButton = document.querySelector('#edit-options');
  const submitStatus = document.querySelector('#submit-status');
  let currentStep = 1;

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

    const heading = steps[number - 1].querySelector('h4');
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
    trainingFlow.scrollIntoView({ block: 'start' });
    if (number <= 3) saveDraft();
  }

  function validateName() {
    const value = nameInput.value.trim();
    let message = '';

    if (!value) message = '저장 공간 이름을 입력해 주세요.';
    else if (value.length < 2) message = '저장 공간 이름을 2자 이상 입력해 주세요.';

    nameError.textContent = message;
    if (message) nameInput.setAttribute('aria-invalid', 'true');
    else nameInput.removeAttribute('aria-invalid');
    return !message;
  }

  nameInput.addEventListener('input', () => {
    nameCount.textContent = nameInput.value.length + ' / 20자';
    if (nameInput.getAttribute('aria-invalid') === 'true') validateName();
  });

  nicknameInput.addEventListener('input', () => {
    nicknameCount.textContent = nicknameInput.value.length + ' / 10자';
  });

  function syncShareFields() {
    const open = shareOption.checked;
    shareOptions.hidden = !open;
    shareCountInputs.forEach((input) => {
      input.disabled = !open;
    });
  }
  shareOption.addEventListener('change', syncShareFields);

  function shareText(item) {
    return item.share ? '링크 ' + item.shareCount + '개 포함' : '포함 안 함';
  }

  function getFormValues() {
    const data = new FormData(form);

    return {
      name: String(data.get('name') || '').trim(),
      nickname: String(data.get('nickname') || '').trim(),
      capacity: String(data.get('capacity') || '5'),
      share: data.get('share') === 'included',
      shareCount: form.elements.namedItem('share-count').value || '2',
    };
  }

  function goToInfoNext() {
    if (validateName()) {
      showStep(2);
      return;
    }
    nameInput.focus();
  }

  document.querySelector('#info-next').addEventListener('click', goToInfoNext);
  document.querySelector('#option-prev').addEventListener('click', () => showStep(1));
  function updateSummary() {
    const values = getFormValues();
    document.querySelector('#summary-name').textContent = values.name;
    document.querySelector('#summary-nickname').textContent = values.nickname || '입력 안 함';
    document.querySelector('#summary-capacity').textContent = values.capacity + 'TB';
    document.querySelector('#summary-share').textContent = shareText(values);
  }

  document.querySelector('#option-next').addEventListener('click', () => {
    updateSummary();
    showStep(3);
  });
  editInfoButton.addEventListener('click', () => showStep(1));
  editOptionsButton.addEventListener('click', () => showStep(2));

  function setSubmitState(loading, message, type) {
    form.setAttribute('aria-busy', String(loading));
    saveButton.disabled = loading;
    draftDiscard.disabled = loading;
    startButton.disabled = loading;
    editInfoButton.disabled = loading;
    editOptionsButton.disabled = loading;
    saveButton.textContent = loading ? '저장하는 중…' : '신청 저장하기';
    submitStatus.textContent = message;
    submitStatus.classList.toggle('is-error', type === 'error');
  }

  function wait(milliseconds) {
    return new Promise((resolve) => setTimeout(resolve, milliseconds));
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    if (currentStep === 1) {
      goToInfoNext();
      return;
    }
    if (currentStep !== 3 || saveButton.disabled) return;

    const values = getFormValues();
    const item = Object.assign({ id: String(Date.now()), cancelled: false }, values);

    setSubmitState(true, '신청을 저장하고 있습니다.');
    await wait(600);

    if (forceSaveFailure || !saveItems([item].concat(items))) {
      setSubmitState(false, '저장하지 못했습니다. 다시 시도해 주세요.', 'error');
      saveButton.focus();
      return;
    }

    items.unshift(item);
    clearDraft();
    setFilter('active');
    archiveStatus.textContent = '';
    renderItems();
    setSubmitState(false, '');
    document.querySelector('#complete-message').textContent = '‘' + item.name + '’ 신청은 내 신청에서 다시 볼 수 있습니다.';
    showStep(4);
  });

  function resetForm() {
    form.reset();
    syncShareFields();
    nameCount.textContent = '0 / 20자';
    nicknameCount.textContent = '0 / 10자';
    nameError.textContent = '';
    nameInput.removeAttribute('aria-invalid');
    showStep(1);
  }

  document.querySelector('#restart-button').addEventListener('click', () => {
    clearDraft();
    resetForm();
    nameInput.focus();
  });

  const draftKey = 'terab-application-draft-v1';
  const draftStatus = document.querySelector('#draft-status');
  const draftDiscard = document.querySelector('#draft-discard');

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
    const draft = Object.assign(getFormValues(), { step: currentStep });

    if (!draft.name && !draft.nickname && draft.capacity === '5' && !draft.share) {
      clearDraft();
      return;
    }
    try {
      sessionStorage.setItem(draftKey, JSON.stringify(draft));
      setDraftStatus('');
    } catch {
      setDraftStatus('임시 보관하지 못했어요. 새로고침하면 작성한 내용이 사라질 수 있어요.', 'error');
    }
  }

  form.addEventListener('input', saveDraft);
  form.addEventListener('change', saveDraft);

  function readDraft() {
    try {
      const draft = JSON.parse(sessionStorage.getItem(draftKey));
      return draft && typeof draft.name === 'string' ? draft : null;
    } catch {
      return null;
    }
  }

  function restoreDraft() {
    const draft = readDraft();
    if (!draft) return;

    nameInput.value = draft.name.slice(0, 20);
    nicknameInput.value = String(draft.nickname || '').slice(0, 10);
    nameCount.textContent = nameInput.value.length + ' / 20자';
    nicknameCount.textContent = nicknameInput.value.length + ' / 10자';
    form.elements.namedItem('capacity').value = ['1', '5', '10'].includes(draft.capacity) ? draft.capacity : '5';
    shareOption.checked = draft.share === true;
    form.elements.namedItem('share-count').value = ['1', '2', '3'].includes(draft.shareCount) ? draft.shareCount : '2';
    syncShareFields();

    const validStep = Number.isInteger(draft.step) && draft.step >= 1 && draft.step <= 3;
    const step = validStep && nameInput.value.trim().length >= 2 ? draft.step : 1;
    agreeCheck.checked = true;
    trainingFlow.hidden = false;
    if (step === 3) updateSummary();
    showStep(step);
    if (!draftStatus.classList.contains('is-error')) {
      setDraftStatus('작성하던 내용을 불러왔어요. ' + step + '단계부터 이어서 작성해요.');
    }
    draftDiscard.hidden = false;
  }

  draftDiscard.addEventListener('click', () => {
    clearDraft();
    resetForm();
    setDraftStatus('처음부터 입력할 수 있어요.');
    nameInput.focus();
  });

  restoreDraft();

  const planList = document.querySelector('#plan-list');
  const emptyState = document.querySelector('#empty-state');
  const emptyTitle = emptyState.querySelector('h3');
  const emptyAction = emptyState.querySelector('a');
  const planCount = document.querySelector('#plan-count');
  const archiveStatus = document.querySelector('#archive-status');
  const filterButtons = document.querySelectorAll('.filter-button');
  const planDialog = document.querySelector('#plan-dialog');
  let currentFilter = 'all';

  function readItems() {
    try {
      const stored = JSON.parse(localStorage.getItem(storageKey) || '[]');
      if (!Array.isArray(stored)) return [];
      return stored.filter((item) => item && typeof item.id === 'string' && typeof item.name === 'string');
    } catch {
      return [];
    }
  }

  function saveItems(nextItems) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(nextItems));
      return true;
    } catch {
      return false;
    }
  }

  let items = readItems();

  function getVisibleItems() {
    return items.filter((item) => {
      if (currentFilter === 'all') return true;
      if (currentFilter === 'cancelled') return item.cancelled;
      return !item.cancelled;
    });
  }

  function createText(tag, className, content) {
    const element = document.createElement(tag);
    element.className = className;
    element.textContent = content;
    return element;
  }

  function createActionButton(text, action, item) {
    const button = createText('button', 'button-secondary', text);
    button.type = 'button';
    button.dataset.action = action;
    button.dataset.id = item.id;
    button.setAttribute('aria-label', '‘' + item.name + '’ ' + text);
    return button;
  }

  function renderItems() {
    const visibleItems = getVisibleItems();
    const filtered = currentFilter !== 'all';

    planList.replaceChildren();
    planList.hidden = visibleItems.length === 0;
    emptyState.hidden = visibleItems.length !== 0;
    emptyTitle.textContent = filtered ? '선택한 상태의 신청이 없습니다.' : '아직 저장한 신청이 없습니다.';
    emptyAction.textContent = filtered ? '전체 보기' : '신청하러 가기';
    emptyAction.href = filtered ? '#archive' : '#apply';
    planCount.textContent = String(visibleItems.length);

    visibleItems.forEach((item) => {
      const card = document.createElement('li');
      card.className = 'card plan-card' + (item.cancelled ? ' is-cancelled' : '');
      card.append(createText('span', 'plan-state', item.cancelled ? '취소됨' : '사용 중'));
      card.append(createText('h3', '', item.name));
      card.append(createText('p', '', item.capacity + 'TB · 공유 ' + shareText(item)));

      const actions = document.createElement('div');
      actions.className = 'plan-actions';
      actions.append(
        createActionButton('내용 보기', 'open', item),
        createActionButton(item.cancelled ? '취소 되돌리기' : '신청 취소하기', 'toggle', item),
      );
      card.append(actions);
      planList.append(card);
    });
  }

  function setFilter(value) {
    currentFilter = value;
    filterButtons.forEach((item) => {
      const selected = item.dataset.filter === value;
      item.classList.toggle('is-active', selected);
      item.setAttribute('aria-pressed', String(selected));
    });
  }

  filterButtons.forEach((button) => {
    button.addEventListener('click', () => {
      setFilter(button.dataset.filter);
      renderItems();
      archiveStatus.className = 'status-message';
      archiveStatus.textContent = button.textContent.trim() + ' 신청 ' + getVisibleItems().length + '건';
    });
  });

  emptyAction.addEventListener('click', (event) => {
    if (currentFilter === 'all') return;
    event.preventDefault();
    const allButton = document.querySelector('[data-filter="all"]');
    allButton.click();
    allButton.focus();
  });

  planList.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-action]');
    if (!button) return;
    const item = items.find((entry) => entry.id === button.dataset.id);
    if (!item) return;

    if (button.dataset.action === 'open') {
      document.querySelector('#dialog-title').textContent = item.name;
      document.querySelector('#dialog-status').textContent = item.cancelled ? '취소된 신청입니다.' : '사용 중인 신청입니다.';
      document.querySelector('#dialog-nickname').textContent = item.nickname || '입력 안 함';
      document.querySelector('#dialog-capacity').textContent = item.capacity + 'TB';
      document.querySelector('#dialog-share').textContent = shareText(item);
      planDialog.showModal();
      return;
    }

    item.cancelled = !item.cancelled;
    const persisted = saveItems(items);
    renderItems();
    archiveStatus.className = 'status-message ' + (persisted ? 'is-success' : 'is-error');
    archiveStatus.textContent = persisted
      ? '‘' + item.name + '’ 신청을 ' + (item.cancelled ? '취소했습니다.' : '되돌렸습니다.')
      : '저장하지 못해 새로고침하면 변경이 사라집니다.';

    const nextButton = planList.querySelector('button[data-action="toggle"][data-id="' + item.id + '"]');
    (nextButton || document.querySelector('.filter-button[aria-pressed="true"]')).focus();
  });


  renderItems();

  const subscribeForm = document.querySelector('#subscribe-form');
  const emailInput = document.querySelector('#email');
  const subscribeButton = document.querySelector('#subscribeButton');
  const subscribeMessage = document.querySelector('#subscribeMessage');

  function handleSubscribe(event) {
    event.preventDefault();

    const subscriberEmail = emailInput.value.trim();
    let error = '';

    if (subscriberEmail === '') error = '이메일을 입력해 주세요.';
    else if (emailInput.validity.typeMismatch) error = '이메일 형식이 맞지 않습니다. 예: name@example.com';

    if (error) {
      emailInput.setAttribute('aria-invalid', 'true');
      subscribeMessage.className = 'status-message is-error';
      subscribeMessage.textContent = error;
      emailInput.focus();
      return;
    }

    emailInput.removeAttribute('aria-invalid');
    subscribeMessage.className = 'status-message is-success';
    subscribeMessage.textContent = subscriberEmail + '로 문의가 접수되었습니다.';
    subscribeButton.textContent = '문의 완료';
    subscribeButton.disabled = true;
  }

  subscribeForm.addEventListener('submit', handleSubscribe);
})();
