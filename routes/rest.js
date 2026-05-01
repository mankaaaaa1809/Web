const express = require('express');
const router = express.Router();
const store = require('../store');

router.get('/items', (req, res) => {
    const trainings = store.getAllTrainings();
    res.json(trainings);
});

router.get('/items/:id', (req, res) => {
    const training = store.getTrainingById(req.params.id);
    if (training) {
        res.json(training);
    } else {
        res.status(404).json({ error: 'Тренировка не найдена' });
    }
});

router.post('/items', (req, res) => {
    const { name, muscleGroup, duration, description, intensity } = req.body;
    
    if (!name || !muscleGroup || !duration || !description) {
        return res.status(400).json({ error: 'Не все обязательные поля заполнены' });
    }
    
    const newTraining = store.createTraining({
        name,
        muscleGroup,
        duration: parseInt(duration),
        description,
        intensity: intensity || 'Средняя'
    });
    
    res.status(201).json(newTraining);
});

router.put('/items/:id', (req, res) => {
    const { name, muscleGroup, duration, description, intensity } = req.body;
    
    const updatedTraining = store.updateTraining(req.params.id, {
        name,
        muscleGroup,
        duration: duration ? parseInt(duration) : undefined,
        description,
        intensity
    });
    
    if (updatedTraining) {
        res.json(updatedTraining);
    } else {
        res.status(404).json({ error: 'Тренировка не найдена' });
    }
});

router.delete('/items/:id', (req, res) => {
    const deleted = store.deleteTraining(req.params.id);
    
    if (deleted) {
        res.status(204).send();
    } else {
        res.status(404).json({ error: 'Тренировка не найдена' });
    }
});

module.exports = router;