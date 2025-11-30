const express = require('express');
const Movie = require('../models/Movie');
const router = express.Router();

router.get('/', async (req, res) => {
    try {
        const movies = await Movie.find().populate('createdBy', 'username').sort({ createdAt: -1 });
        res.render('index', { movies });
    } catch (error) {
        res.render('index', { movies: [], error: 'Error fetching movies' });
    }
});

module.exports = router;