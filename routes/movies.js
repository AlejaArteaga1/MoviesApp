const express = require('express');
const { body, validationResult } = require('express-validator');
const Movie = require('../models/Movie');
const router = express.Router();

// Middleware to check if user is authenticated
const requireAuth = (req, res, next) => {
  if (!req.session.user) {
    return res.redirect('/auth/login');
  }
  next();
};

// Middleware to check if user owns the movie
const checkMovieOwnership = async (req, res, next) => {
  try {
    const movie = await Movie.findById(req.params.id);
    if (!movie) {
      return res.status(404).render('error', { message: 'Movie not found' });
    }
    if (movie.createdBy.toString() !== req.session.user.id) {
      return res.status(403).render('error', { message: 'Access denied' });
    }
    req.movie = movie;
    next();
  } catch (error) {
    res.status(500).render('error', { message: 'Server error' });
  }
};

// Add movie form
router.get('/add', requireAuth, (req, res) => {
  res.render('movies/add');
});

// Add movie - POST
router.post('/add', requireAuth, [
  body('name').notEmpty().withMessage('Movie name is required'),
  body('description').notEmpty().withMessage('Description is required'),
  body('year').isInt({ min: 1888, max: new Date().getFullYear() + 5 }).withMessage('Valid year is required'),
  body('rating').isFloat({ min: 0, max: 10 }).withMessage('Rating must be between 0 and 10')
], async (req, res) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    return res.render('movies/add', {
      errors: errors.array(),
      formData: req.body
    });
  }

  try {
    const genres = req.body.genres ? req.body.genres.split(',').map(genre => genre.trim()) : [];
    
    const movie = new Movie({
      ...req.body,
      genres,
      createdBy: req.session.user.id
    });
    
    await movie.save();
    res.redirect('/');
  } catch (error) {
    res.render('movies/add', {
      errors: [{ msg: 'Error creating movie' }],
      formData: req.body
    });
  }
});

// Movie details
router.get('/:id', async (req, res) => {
  try {
    const movie = await Movie.findById(req.params.id).populate('createdBy', 'username');
    if (!movie) {
      return res.status(404).render('error', { message: 'Movie not found' });
    }
    res.render('movies/details', { movie });
  } catch (error) {
    res.status(500).render('error', { message: 'Server error' });
  }
});

// Edit movie form
router.get('/:id/edit', requireAuth, checkMovieOwnership, (req, res) => {
  res.render('movies/edit', { movie: req.movie });
});

// Update movie
router.post('/:id/edit', requireAuth, checkMovieOwnership, [
  body('name').notEmpty().withMessage('Movie name is required'),
  body('description').notEmpty().withMessage('Description is required'),
  body('year').isInt({ min: 1888, max: new Date().getFullYear() + 5 }).withMessage('Valid year is required'),
  body('rating').isFloat({ min: 0, max: 10 }).withMessage('Rating must be between 0 and 10')
], async (req, res) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    return res.render('movies/edit', {
      errors: errors.array(),
      movie: req.movie
    });
  }

  try {
    const genres = req.body.genres ? req.body.genres.split(',').map(genre => genre.trim()) : [];
    
    await Movie.findByIdAndUpdate(req.params.id, {
      ...req.body,
      genres
    });
    
    res.redirect(`/movies/${req.params.id}`);
  } catch (error) {
    res.render('movies/edit', {
      errors: [{ msg: 'Error updating movie' }],
      movie: req.movie
    });
  }
});

// Delete movie
router.post('/:id/delete', requireAuth, checkMovieOwnership, async (req, res) => {
  try {
    await Movie.findByIdAndDelete(req.params.id);
    res.redirect('/');
  } catch (error) {
    res.status(500).render('error', { message: 'Error deleting movie' });
  }
});

module.exports = router;