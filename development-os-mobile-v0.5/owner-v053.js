/* AION Development OS v0.5.3 — 95/5 owner layer.
   Reuses the v0.5.2 runtime and changes only owner-facing presentation/state repair. */
(() => {
  const OWNER_VERSION = 3;

  function repairOwnerState() {
    if (!Array.isArray(state.tasks) || state.tasks.length === 0) {
      state = fresh();
    }
    const existing = new Set(state.tasks.map(t => t.id));
    for (const base of seedTasks) {
      if (!existing.has(base.id)) state.tasks.push(structuredClone(base));
    }
    state.evidence = Array.isArray(state.evidence) ? state.evidence : [];
    state.history = Array.isArray(state.history) ? state.history : [];
    state.v = OWNER_VERSION;
    localStorage.setItem(KEY, JSON.stringify(state));
  }

  const friendlyStatus = s => ({
    VERIFIED: 'Готово', EXECUTING: 'В работе', QUEUED: 'В очереди',
    VERIFYING: 'Проверяется', REVIEW: 'Нужно решение', READY: 'Готово к старту',
    HOLD: 'Стоп', BLOCKED: 'Ждёт', REWORK: 'На доработке', DRAFT: 'Черновик', PAUSED: 'Пауза'
  }[s] || s);

  function ownerActions(t) {
    if (t.status === 'REVIEW') {
      return `<div class="actions"><button class="btn good" data-a="accept" data-id="${t.id}">✓ Принять</button><button class="btn danger" data-a="return" data-id="${t.id}">↩ Вернуть</button></div>`;
    }
    if (t.status === 'READY') {
      const [ok] = canStart(t);
      return `<div class="actions one"><button class="btn primary" data-a="start" data-id="${t.id}" ${ok ? '' : 'disabled'}>▶ Продолжить работу</button></div>`;
    }
    if (['QUEUED','EXECUTING','VERIFYING'].includes(t.status)) {
      return `<div class="actions one"><button class="btn primary" data-a="refresh" data-id="${t.id}">↻ Обновить результат</button></div>`;
    }
    return `<div class="actions one"><button class="btn" data-open="${t.id}">Почему остановлено?</button></div>`;
  }

  renderCurrent = function renderCurrentOwner() {
    const t = current();
    const whyNow = t.status === 'REVIEW'
      ? 'Работа подготовлена. Нужна твоя проверка перед следующим шагом.'
      : t.status === 'READY'
        ? 'Все обязательные условия проверяются автоматически. Если всё готово — можно продолжить.'
        : t.why;
    $('#currentCard').innerHTML = `
      <div class="row"><div><div class="taskid">${esc(t.id)}</div><div class="taskname">${esc(t.name)}</div></div><span class="status ${cls(t.status)}">${friendlyStatus(t.status)}</span></div>
      <div class="sub ownerwhy">${esc(whyNow)}</div>
      <div class="owneroutcome"><span>Результат этого шага</span><b>${esc(t.outcome)}</b></div>
      ${ownerActions(t)}
      <button class="btn ghost full" data-open="${t.id}">Подробнее</button>`;
    bind();
  };

  renderTasks = function renderTasksOwner() {
    $('#taskList').innerHTML = state.tasks.map(t => `
      <button class="task ${['QUEUED','EXECUTING','VERIFYING','REVIEW'].includes(t.status) ? 'current' : ''}" data-open="${t.id}">
        <div class="tasktop"><div><span class="taskid">${esc(t.id)}</span><br><b>${esc(t.name)}</b></div><span class="status ${cls(t.status)}">${friendlyStatus(t.status)}</span></div>
        <p>${esc(t.outcome)}</p>
      </button>`).join('');
    $('#voiceTaskList').innerHTML = voice.map(v => `
      <div class="task"><div class="tasktop"><div><span class="taskid">${esc(v[0])}</span><br><b>${esc(v[1])}</b></div><span class="status ${cls(v[2])}">${friendlyStatus(v[2])}</span></div></div>`).join('');
    bind();
  };

  function renderOwnerLayer() {
    const currentTask = current();
    const ownerTask = state.tasks.find(t => t.status === 'REVIEW') || state.tasks.find(t => t.status === 'HOLD' && t.risk === 'HIGH');
    const nextTask = state.tasks.find(t => t.id !== currentTask?.id && t.status === 'READY') || state.tasks.find(t => t.id !== currentTask?.id && t.status === 'BLOCKED');

    const ownerBox = $('#ownerAttention');
    if (ownerBox) {
      if (ownerTask) {
        ownerBox.className = 'card attentioncard';
        ownerBox.innerHTML = `<div class="eyebrow">Нужно от тебя</div><div class="attentiontitle">${esc(ownerTask.name)}</div><p>${ownerTask.status === 'REVIEW' ? 'Посмотри результат и выбери: принять или вернуть.' : 'Работа остановлена до твоего решения. Автоматически она не продолжится.'}</p><button class="btn primary full" data-open="${ownerTask.id}">Открыть решение</button>`;
      } else {
        ownerBox.className = 'card attentioncard calm';
        ownerBox.innerHTML = `<div class="eyebrow">Нужно от тебя</div><div class="attentiontitle">Ничего</div><p>Система может продолжать разрешённую работу без твоего вмешательства.</p>`;
      }
    }

    const nextBox = $('#nextRequired');
    if (nextBox) {
      nextBox.innerHTML = nextTask
        ? `<div class="eyebrow">Следующий шаг</div><div class="attentiontitle">${esc(nextTask.name)}</div><p>${nextTask.status === 'READY' ? 'Запустится только когда текущий обязательный шаг завершён.' : 'Пока ждёт обязательную зависимость.'}</p><button class="btn ghost full" data-open="${nextTask.id}">Посмотреть</button>`
        : `<div class="eyebrow">Следующий шаг</div><div class="attentiontitle">Очередь завершена</div><p>Нужна новая цель владельца.</p>`;
    }

    const version = $('.version'); if (version) version.textContent = 'v0.5.3';
    const notice = $('.notice'); if (notice) notice.innerHTML = '<b>95/5:</b> готовые инструменты делают работу. Здесь только цель, решение владельца и проверяемый результат.';
    bind();
  }

  repairOwnerState();
  const baseRender = render;
  render = function renderOwnerFirst() {
    baseRender();
    renderOwnerLayer();
  };
  render();
})();
