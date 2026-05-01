const fs = require('fs');
const path = require('path');

const dataPath = path.join(__dirname, 'data', 'db.json');

function readData() {
    try {
        const data = fs.readFileSync(dataPath, 'utf8');
        return JSON.parse(data);
    } catch (err) {
        console.error('Ошибка чтения файла:', err);
        return { trainings: [] };
    }
}

function saveData(data) {
    try {
        fs.writeFileSync(dataPath, JSON.stringify(data, null, 2));
        return true;
    } catch (err) {
        console.error('Ошибка сохранения файла:', err);
        return false;
    }
}

function getAllTrainings() {
    const data = readData();
    return data.trainings;
}

function getTrainingById(id) {
    const trainings = getAllTrainings();
    return trainings.find(t => t.id === parseInt(id));
}

function createTraining(trainingData) {
    const trainings = getAllTrainings();
    const newId = trainings.length > 0 ? Math.max(...trainings.map(t => t.id)) + 1 : 1;
    
    const newTraining = {
        id: newId,
        ...trainingData
    };
    
    trainings.push(newTraining);
    const data = { trainings };
    saveData(data);
    
    return newTraining;
}

function updateTraining(id, trainingData) {
    const trainings = getAllTrainings();
    const index = trainings.findIndex(t => t.id === parseInt(id));
    
    if (index === -1) {
        return null;
    }
    
    trainings[index] = {
        ...trainings[index],
        ...trainingData,
        id: parseInt(id)
    };
    
    const data = { trainings };
    saveData(data);
    
    return trainings[index];
}

function deleteTraining(id) {
    const trainings = getAllTrainings();
    const index = trainings.findIndex(t => t.id === parseInt(id));
    
    if (index === -1) {
        return false;
    }
    
    trainings.splice(index, 1);
    const data = { trainings };
    saveData(data);
    
    return true;
}

module.exports = {
    getAllTrainings,
    getTrainingById,
    createTraining,
    updateTraining,
    deleteTraining
};