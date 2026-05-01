const API_URL = '/api/items';
let allTrainings = [];
let currentPage = 1;
const itemsPerPage = 5;
let currentSort = 'name';
let currentSortOrder = 'asc';

async function loadTrainings() {
    const tbody = document.getElementById('trainings-tbody');
    tbody.innerHTML = '<tr><td colspan="6" class="loading">Загрузка...<\/td><\/tr>';
    
    try {
        const response = await fetch(API_URL);
        
        if (!response.ok) {
            throw new Error('Ошибка загрузки данных: ' + response.status);
        }
        
        allTrainings = await response.json();
        applySortAndRender();
    } catch (error) {
        console.error('Ошибка:', error);
        tbody.innerHTML = '<tr><td colspan="6" class="loading error">Ошибка загрузки данных. Убедитесь, что сервер запущен.<\/td><\/tr>';
        showMessage('Ошибка загрузки данных', 'error');
    }
}

function applySortAndRender() {
    let filtered = [...allTrainings];

    const searchTerm = document.getElementById('searchInput').value.toLowerCase().trim();
    if (searchTerm !== '') {
        filtered = filtered.filter(training => 
            training.name.toLowerCase().includes(searchTerm)
        );
    }

    filtered.sort((a, b) => {
        let valA = a[currentSort];
        let valB = b[currentSort];
        
        if (typeof valA === 'string') {
            valA = valA.toLowerCase();
            valB = valB.toLowerCase();
        }
        
        if (currentSortOrder === 'asc') {
            return valA > valB ? 1 : (valA < valB ? -1 : 0);
        } else {
            return valA < valB ? 1 : (valA > valB ? -1 : 0);
        }
    });

    window.filteredTrainings = filtered;

    updatePaginationControls();
    displayTrainingsForCurrentPage();
}

function displayTrainingsForCurrentPage() {
    const filtered = window.filteredTrainings || [];
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const pageTrainings = filtered.slice(startIndex, endIndex);
    
    displayTrainings(pageTrainings);
}

function displayTrainings(trainings) {
    const tbody = document.getElementById('trainings-tbody');
    
    if (!trainings || trainings.length === 0) {
        const filtered = window.filteredTrainings || [];
        if (filtered.length === 0) {
            tbody.innerHTML = '</table><td colspan="6" class="loading">Нет данных<\/td><\/tr>';
        } else {
            tbody.innerHTML = '<tr><td colspan="6" class="loading">Нет данных на этой странице<\/td><\/tr>';
        }
        return;
    }
    
    tbody.innerHTML = trainings.map(training => `
        <tr>
            <td><strong>${escapeHtml(training.name)}<\/strong><\/td>
            <td>${escapeHtml(training.muscleGroup)}<\/td>
            <td>${training.duration} мин<\/td>
            <td>${getIntensityBadge(training.intensity)}<\/td>
            <td>${escapeHtml(training.description.substring(0, 100))}${training.description.length > 100 ? '...' : ''}<\/td>
            <td>
                <button class="btn btn-edit" onclick="editTraining(${training.id})">Edit<\/button>
                <button class="btn btn-delete" onclick="deleteTraining(${training.id})">Delete<\/button>
            <\/td>
         <\/tr>
    `).join('');
}

function updatePaginationControls() {
    const filtered = window.filteredTrainings || [];
    const totalPages = Math.ceil(filtered.length / itemsPerPage);
    
    if (totalPages === 0) {
        document.getElementById('current-page').textContent = '0';
        document.getElementById('total-pages').textContent = '0';
    } else {
        document.getElementById('current-page').textContent = currentPage;
        document.getElementById('total-pages').textContent = totalPages;
    }
    
    const prevBtn = document.getElementById('prev-page');
    const nextBtn = document.getElementById('next-page');
    
    if (prevBtn) {
        prevBtn.disabled = (currentPage <= 1);
    }
    if (nextBtn) {
        nextBtn.disabled = (currentPage >= totalPages);
    }

    if (currentPage > totalPages && totalPages > 0) {
        currentPage = totalPages;
        displayTrainingsForCurrentPage();
        updatePaginationControls();
    }
}

function goToPrevPage() {
    if (currentPage > 1) {
        currentPage--;
        displayTrainingsForCurrentPage();
        updatePaginationControls();
    }
}

function goToNextPage() {
    const filtered = window.filteredTrainings || [];
    const totalPages = Math.ceil(filtered.length / itemsPerPage);
    if (currentPage < totalPages) {
        currentPage++;
        displayTrainingsForCurrentPage();
        updatePaginationControls();
    }
}

function setSort(field) {
    if (currentSort === field) {
        currentSortOrder = currentSortOrder === 'asc' ? 'desc' : 'asc';
    } else {
        currentSort = field;
        currentSortOrder = 'asc';
    }
    
    applySortAndRender();
    updateSortIcons();
}

function updateSortIcons() {
    const nameHeader = document.querySelector('.sort-header[data-sort="name"]');
    const muscleGroupHeader = document.querySelector('.sort-header[data-sort="muscleGroup"]');
    
    if (nameHeader) {
        const icon = nameHeader.querySelector('.sort-icon');
        if (icon) {
            icon.textContent = currentSort === 'name' ? (currentSortOrder === 'asc' ? '▲' : '▼') : '↕';
            icon.classList.toggle('active', currentSort === 'name');
        }
    }
    
    if (muscleGroupHeader) {
        const icon = muscleGroupHeader.querySelector('.sort-icon');
        if (icon) {
            icon.textContent = currentSort === 'muscleGroup' ? (currentSortOrder === 'asc' ? '▲' : '▼') : '↕';
            icon.classList.toggle('active', currentSort === 'muscleGroup');
        }
    }
}

function filterTrainings() {
    currentPage = 1;
    applySortAndRender();
}

function clearSearch() {
    document.getElementById('searchInput').value = '';
    currentPage = 1;
    applySortAndRender();
}

function getIntensityBadge(intensity) {
    switch(intensity) {
        case 'Высокая': return '<span style="color:#d32f2f; font-weight:bold;">Высокая<\/span>';
        case 'Средняя': return '<span style="color:#ff9800; font-weight:bold;">Средняя<\/span>';
        case 'Низкая': return '<span style="color:#4caf50; font-weight:bold;">Низкая<\/span>';
        default: return intensity || 'Средняя';
    }
}

function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function showMessage(message, type) {
    const messageDiv = document.getElementById('message');
    messageDiv.textContent = message;
    messageDiv.className = `message ${type}`;
    messageDiv.style.display = 'block';
    
    setTimeout(() => {
        messageDiv.style.display = 'none';
    }, 3000);
}

function showAddForm() {
    document.getElementById('modal-title').textContent = 'Добавить тренировку';
    document.getElementById('edit-id').value = '';
    document.getElementById('training-form').reset();
    document.getElementById('modal').style.display = 'flex';
}

async function editTraining(id) {
    try {
        const response = await fetch(`${API_URL}/${id}`);
        
        if (!response.ok) {
            throw new Error('Тренировка не найдена');
        }
        
        const training = await response.json();
        
        document.getElementById('modal-title').textContent = 'Редактировать тренировку';
        document.getElementById('edit-id').value = training.id;
        document.getElementById('name').value = training.name;
        document.getElementById('muscleGroup').value = training.muscleGroup;
        document.getElementById('duration').value = training.duration;
        document.getElementById('intensity').value = training.intensity || 'Средняя';
        document.getElementById('description').value = training.description;
        
        document.getElementById('modal').style.display = 'flex';
    } catch (error) {
        console.error('Ошибка:', error);
        showMessage('Ошибка загрузки тренировки', 'error');
    }
}

async function deleteTraining(id) {
    if (confirm('Вы уверены, что хотите удалить эту тренировку?')) {
        try {
            const response = await fetch(`${API_URL}/${id}`, {
                method: 'DELETE'
            });
            
            if (response.ok) {
                showMessage('Тренировка успешно удалена', 'success');
                loadTrainings();
            } else {
                throw new Error('Ошибка удаления');
            }
        } catch (error) {
            console.error('Ошибка:', error);
            showMessage('Ошибка удаления тренировки', 'error');
        }
    }
}

function closeModal() {
    document.getElementById('modal').style.display = 'none';
    document.getElementById('training-form').reset();
    document.getElementById('edit-id').value = '';
}

document.getElementById('training-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const id = document.getElementById('edit-id').value;
    const trainingData = {
        name: document.getElementById('name').value,
        muscleGroup: document.getElementById('muscleGroup').value,
        duration: parseInt(document.getElementById('duration').value),
        intensity: document.getElementById('intensity').value,
        description: document.getElementById('description').value
    };
    
    try {
        let response;
        
        if (id) {
            response = await fetch(`${API_URL}/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(trainingData)
            });
            
            if (response.ok) {
                showMessage('Тренировка успешно обновлена', 'success');
            } else {
                throw new Error('Ошибка обновления');
            }
        } else {
            response = await fetch(API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(trainingData)
            });
            
            if (response.ok) {
                showMessage('Тренировка успешно добавлена', 'success');
            } else {
                throw new Error('Ошибка добавления');
            }
        }
        
        closeModal();
        loadTrainings();
    } catch (error) {
        console.error('Ошибка:', error);
        showMessage('Ошибка сохранения тренировки', 'error');
    }
});

document.getElementById('searchInput').addEventListener('keyup', function(e) {
    if (e.key === 'Enter') {
        filterTrainings();
    }
});

document.addEventListener('click', (e) => {
    if (e.target === document.getElementById('modal')) {
        closeModal();
    }
});

document.getElementById('prev-page').addEventListener('click', goToPrevPage);
document.getElementById('next-page').addEventListener('click', goToNextPage);

document.addEventListener('DOMContentLoaded', () => {
    loadTrainings();
});