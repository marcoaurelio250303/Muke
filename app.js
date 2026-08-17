const STORAGE_KEYS = {
  trainings: 'muke-trainings',
  records: 'muke-records'
};

const state = {
  trainings: [],
  records: []
};

const elements = {
  screens: document.querySelectorAll('.app-screen'),
  navButtons: document.querySelectorAll('[data-target]'),
  trainingForm: document.getElementById('trainingForm'),
  trainingName: document.getElementById('trainingName'),
  addExerciseButton: document.getElementById('addExerciseButton'),
  exerciseList: document.getElementById('exerciseList'),
  recordForm: document.getElementById('recordForm'),
  recordDate: document.getElementById('recordDate'),
  trainingSelect: document.getElementById('trainingSelect'),
  recordExercises: document.getElementById('recordExercises'),
  trainingList: document.getElementById('trainingList'),
  historyDate: document.getElementById('historyDate'),
  historyList: document.getElementById('historyList'),
  installButton: document.getElementById('installButton'),
  trainingDetailName: document.getElementById('trainingDetailName'),
  trainingDetailExercises: document.getElementById('trainingDetailExercises'),
  editTrainingButton: document.getElementById('editTrainingButton'),
  closeDetailButton: document.getElementById('closeDetailButton'),
  viewTrainingExercisesButton: document.getElementById('viewTrainingExercisesButton'),
  recordDetailName: document.getElementById('recordDetailName'),
  recordDetailExercises: document.getElementById('recordDetailExercises'),
  closeRecordDetailButton: document.getElementById('closeRecordDetailButton')
};

let selectedTrainingIdForDetail = null;

let deferredPrompt = null;

function loadData() {
  try {
    state.trainings = JSON.parse(localStorage.getItem(STORAGE_KEYS.trainings) || '[]');
    state.records = JSON.parse(localStorage.getItem(STORAGE_KEYS.records) || '[]');
  } catch (error) {
    console.error('Erro ao carregar dados', error);
    state.trainings = [];
    state.records = [];
  }
}

function saveData() {
  localStorage.setItem(STORAGE_KEYS.trainings, JSON.stringify(state.trainings));
  localStorage.setItem(STORAGE_KEYS.records, JSON.stringify(state.records));
}

function showScreen(screenId) {
  elements.screens.forEach((screen) => {
    screen.classList.toggle('active', screen.id === screenId);
  });
}

function createExerciseCard(exercise = {}) {
  const card = document.createElement('div');
  card.className = 'exercise-card';

  const imageSrc = exercise.image || '';
  card.innerHTML = `
    <div class="exercise-grid">
      <label class="field">
        <span>Nome do exercício</span>
        <input class="exercise-name" type="text" value="${escapeHtml(exercise.name || '')}" placeholder="Ex.: Supino" required />
      </label>
      <label class="field">
        <span>Séries</span>
        <input class="exercise-series" type="number" min="1" value="${exercise.series || 3}" required />
      </label>
    </div>

    <div class="exercise-grid">
      <label class="field">
        <span>Repetições</span>
        <input class="exercise-reps" type="number" min="1" value="${exercise.reps || 10}" required />
      </label>
      <label class="field">
        <span>Imagem</span>
        <input class="exercise-image-url" type="url" value="${escapeHtml(exercise.image || '')}" placeholder="https://... ou URL local" />
      </label>
    </div>

    <div class="exercise-image-wrap">
      <input class="exercise-image-file" type="file" accept="image/*" />
      <img class="exercise-preview" src="${imageSrc}" alt="Prévia do exercício" ${imageSrc ? '' : 'style="display:none;"'} />
    </div>

    <button type="button" class="delete-button remove-exercise">Remover</button>
  `;

  const fileInput = card.querySelector('.exercise-image-file');
  const imageUrlInput = card.querySelector('.exercise-image-url');
  const preview = card.querySelector('.exercise-preview');

  fileInput.addEventListener('change', async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result;
      card.dataset.imageData = result;
      preview.src = result;
      preview.style.display = 'block';
      imageUrlInput.value = '';
    };
    reader.readAsDataURL(file);
  });

  imageUrlInput.addEventListener('input', () => {
    const url = imageUrlInput.value.trim();
    if (!url) {
      preview.style.display = 'none';
      preview.src = '';
      delete card.dataset.imageData;
      return;
    }

    preview.src = url;
    preview.style.display = 'block';
    delete card.dataset.imageData;
  });

  card.querySelector('.remove-exercise').addEventListener('click', () => {
    card.remove();
  });

  return card;
}

function addExerciseCard(exercise = {}) {
  elements.exerciseList.appendChild(createExerciseCard(exercise));
}

function formatDate(dateString) {
  if (!dateString) return 'Sem data';
  const date = new Date(dateString + 'T00:00:00');
  if (Number.isNaN(date.getTime())) return dateString;
  return new Intl.DateTimeFormat('pt-BR').format(date);
}

function renderTrainingSelect() {
  const currentValue = elements.trainingSelect.value;
  elements.trainingSelect.innerHTML = '<option value="">Selecione um treino</option>';

  state.trainings.forEach((training) => {
    const option = document.createElement('option');
    option.value = training.id;
    option.textContent = training.name;
    elements.trainingSelect.appendChild(option);
  });

  if (state.trainings.length > 0) {
    const hasCurrent = state.trainings.some((training) => training.id === currentValue);
    elements.trainingSelect.value = hasCurrent ? currentValue : state.trainings[0].id;
  }

  renderRecordExercises();
}

function renderRecordExercises() {
  const selectedTrainingId = elements.trainingSelect.value;
  const selectedTraining = state.trainings.find((training) => training.id === selectedTrainingId);

  if (!selectedTraining || !selectedTraining.exercises.length) {
    elements.recordExercises.innerHTML = '<div class="empty-state">Selecione um treino com pelo menos um exercício.</div>';
    return;
  }

  elements.recordExercises.innerHTML = selectedTraining.exercises
    .map(
      (exercise) => `
        <div class="record-row">
          <label>
            <span>${escapeHtml(exercise.name)}</span>
            <input type="number" step="0.5" min="0" placeholder="kg" data-exercise-id="${exercise.id || exercise.name}" />
          </label>
          <div class="badge">${exercise.series}x${exercise.reps}</div>
        </div>
      `
    )
    .join('');
}

function renderTrainingList() {
  if (!state.trainings.length) {
    elements.trainingList.innerHTML = '<div class="empty-state">Nenhum treino cadastrado ainda.</div>';
    return;
  }

  elements.trainingList.innerHTML = state.trainings
    .map(
      (training) => `
        <article class="training-card">
          <div class="training-meta">
            <h3>${escapeHtml(training.name)}</h3>
            <div class="card-actions">
              <button type="button" class="secondary-button view-training-button" data-training-id="${training.id}">Ver</button>
              <button type="button" class="delete-button" data-training-id="${training.id}">Excluir</button>
            </div>
          </div>

          <div class="exercise-list-item">
            ${training.exercises
              .map(
                (exercise) => `
                  <div>
                    <strong>${escapeHtml(exercise.name)}</strong>
                    <div class="exercise-badges">
                      <span class="badge">${exercise.series} séries</span>
                      <span class="badge">${exercise.reps} rep.</span>
                    </div>
                    ${exercise.image ? `<img src="${exercise.image}" alt="${escapeHtml(exercise.name)}" />` : ''}
                  </div>
                `
              )
              .join('')}
          </div>
        </article>
      `
    )
    .join('');

  elements.trainingList.querySelectorAll('.delete-button[data-training-id]').forEach((button) => {
    button.addEventListener('click', () => {
      const trainingId = button.dataset.trainingId;
      state.trainings = state.trainings.filter((training) => training.id !== trainingId);
      state.records = state.records.filter((record) => record.trainingId !== trainingId);
      saveData();
      renderAll();
    });
  });

  elements.trainingList.querySelectorAll('.view-training-button[data-training-id]').forEach((button) => {
    button.addEventListener('click', () => {
      const trainingId = button.dataset.trainingId;
      showTrainingDetail(trainingId);
    });
  });
}

function showTrainingDetail(trainingId) {
  const training = state.trainings.find((t) => t.id === trainingId);
  if (!training) return;

  selectedTrainingIdForDetail = trainingId;
  elements.trainingDetailName.textContent = training.name;
  elements.trainingDetailExercises.innerHTML = training.exercises
    .map(
      (exercise) => `
        <div class="exercise-card">
          <div class="exercise-grid">
            <label class="field">
              <span>Nome do exercício</span>
              <input type="text" value="${escapeHtml(exercise.name)}" disabled />
            </label>
            <label class="field">
              <span>Séries</span>
              <input type="number" value="${exercise.series}" disabled />
            </label>
          </div>

          <div class="exercise-grid">
            <label class="field">
              <span>Repetições</span>
              <input type="number" value="${exercise.reps}" disabled />
            </label>
          </div>

          ${exercise.image ? `<div class="exercise-image-wrap"><img class="exercise-preview" src="${exercise.image}" alt="Prévia do exercício" style="display: block;" /></div>` : ''}
        </div>
      `
    )
    .join('');

  showScreen('trainingDetailScreen');
}

function showRecordTrainingDetail(trainingId) {
  const training = state.trainings.find((t) => t.id === trainingId);
  if (!training) return;

  elements.recordDetailName.textContent = training.name;
  elements.recordDetailExercises.innerHTML = training.exercises
    .map(
      (exercise) => `
        <div class="exercise-card">
          <div class="exercise-grid">
            <label class="field">
              <span>Nome do exercício</span>
              <input type="text" value="${escapeHtml(exercise.name)}" disabled />
            </label>
            <label class="field">
              <span>Séries</span>
              <input type="number" value="${exercise.series}" disabled />
            </label>
          </div>

          <div class="exercise-grid">
            <label class="field">
              <span>Repetições</span>
              <input type="number" value="${exercise.reps}" disabled />
            </label>
          </div>

          ${exercise.image ? `<div class="exercise-image-wrap"><img class="exercise-preview" src="${exercise.image}" alt="Prévia do exercício" style="display: block;" /></div>` : ''}
        </div>
      `
    )
    .join('');

  showScreen('recordTrainingDetailScreen');
}

function renderHistoryList() {
  const dateValue = elements.historyDate.value || new Date().toISOString().split('T')[0];
  const records = state.records.filter((record) => record.date === dateValue);

  if (!records.length) {
    elements.historyList.innerHTML = '<div class="empty-state">Nenhum exercício registrado para essa data.</div>';
    return;
  }

  elements.historyList.innerHTML = records
    .map((record) => {
      const training = state.trainings.find((item) => item.id === record.trainingId);
      return `
        <article class="history-card">
          <div class="history-header">
            <h3>${training ? escapeHtml(training.name) : 'Treino removido'}</h3>
            <span class="badge">${formatDate(record.date)}</span>
          </div>
          <div class="exercise-list-item">
            ${record.weights
              .map(
                (weight) => `
                  <div>
                    <strong>${escapeHtml(weight.name)}</strong>
                    <div class="exercise-badges">
                      <span class="badge">${Number(weight.kg).toFixed(1)} kg</span>
                    </div>
                  </div>
                `
              )
              .join('')}
          </div>
        </article>
      `;
    })
    .join('');
}

function renderAll() {
  renderTrainingSelect();
  renderTrainingList();
  renderHistoryList();
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function buildTrainingFromForm() {
  const name = elements.trainingName.value.trim();
  const exerciseCards = [...elements.exerciseList.querySelectorAll('.exercise-card')];

  const exercises = exerciseCards
    .map((card) => {
      const exerciseName = card.querySelector('.exercise-name').value.trim();
      const series = Number(card.querySelector('.exercise-series').value || 0);
      const reps = Number(card.querySelector('.exercise-reps').value || 0);
      const urlValue = card.querySelector('.exercise-image-url').value.trim();
      const fileValue = card.dataset.imageData || '';

      if (!exerciseName || !series || !reps) {
        return null;
      }

      return {
        id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
        name: exerciseName,
        series,
        reps,
        image: fileValue || urlValue || ''
      };
    })
    .filter(Boolean);

  if (!name || !exercises.length) {
    alert('Preencha o nome do treino e pelo menos um exercício válido.');
    return null;
  }

  return {
    id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    name,
    exercises
  };
}

function handleTrainingSubmit(event) {
  event.preventDefault();
  const training = buildTrainingFromForm();
  if (!training) return;

  state.trainings.push(training);
  saveData();
  elements.trainingForm.reset();
  elements.exerciseList.innerHTML = '';
  addExerciseCard();
  renderAll();
}

function handleRecordSubmit(event) {
  event.preventDefault();
  const selectedTrainingId = elements.trainingSelect.value;
  if (!selectedTrainingId) {
    alert('Selecione um treino antes de salvar o registro.');
    return;
  }

  const selectedTraining = state.trainings.find((training) => training.id === selectedTrainingId);
  if (!selectedTraining) {
    alert('Treino não encontrado.');
    return;
  }

  const date = elements.recordDate.value;
  if (!date) {
    alert('Informe a data do treino.');
    return;
  }

  const weights = selectedTraining.exercises
    .map((exercise) => {
      const weightInput = document.querySelector(`input[data-exercise-id="${exercise.id || exercise.name}"]`);
      const kgValue = Number(weightInput?.value || 0);
      return {
        name: exercise.name,
        kg: kgValue
      };
    })
    .filter((item) => item.kg > 0);

  if (!weights.length) {
    alert('Informe pelo menos um peso em kg para salvar o registro.');
    return;
  }

  state.records.push({
    id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    trainingId: selectedTrainingId,
    date,
    weights
  });

  saveData();
  elements.recordForm.reset();
  elements.recordDate.value = new Date().toISOString().split('T')[0];
  elements.historyDate.value = elements.recordDate.value;
  renderAll();
}

function maybeEnableInstallPrompt() {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredPrompt = event;
    elements.installButton.classList.remove('hidden');
  });

  elements.installButton.addEventListener('click', async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    deferredPrompt = null;
    elements.installButton.classList.add('hidden');
  });
}

function registerServiceWorker() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch((error) => {
      console.error('Erro ao registrar service worker:', error);
    });
  }
}

function setupInitialState() {
  loadData();
  const today = new Date().toISOString().split('T')[0];
  elements.historyDate.value = today;
  elements.recordDate.value = today;
  addExerciseCard();
  renderAll();
}

function bootstrap() {
  setupInitialState();
  elements.navButtons.forEach((button) => {
    button.addEventListener('click', () => {
      const target = button.dataset.target;
      if (target) showScreen(target);
    });
  });
  elements.addExerciseButton.addEventListener('click', () => addExerciseCard());
  elements.trainingForm.addEventListener('submit', handleTrainingSubmit);
  elements.recordForm.addEventListener('submit', handleRecordSubmit);
  elements.trainingSelect.addEventListener('change', renderRecordExercises);
  elements.historyDate.addEventListener('change', renderHistoryList);
  elements.closeDetailButton.addEventListener('click', () => showScreen('trainingScreen'));
  elements.closeRecordDetailButton.addEventListener('click', () => showScreen('recordScreen'));
  elements.viewTrainingExercisesButton.addEventListener('click', () => {
    const trainingId = elements.trainingSelect.value;
    if (!trainingId) {
      alert('Selecione um treino primeiro.');
      return;
    }
    showRecordTrainingDetail(trainingId);
  });
  maybeEnableInstallPrompt();
  registerServiceWorker();
  showScreen('homeScreen');
}

bootstrap();
