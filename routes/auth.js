const express = require('express');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const router = express.Router();

// Registration form
router.get('/register', (req, res) => {
    res.render('auth/register');
});

// Register user
router.post('/register', [
    body('username')
        .isLength({ min: 5 }).withMessage('Username must be at least 5 characters')
        .trim(),
    body('email')
        .isEmail().withMessage('Valid email is required')
        .normalizeEmail(),
    body('password')
        .isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    body('confirmPassword').custom((value, { req }) => {
        if (value !== req.body.password) {
            throw new Error('Passwords do not match');
        }
        return true;
    })
], async (req, res) => {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
        return res.render('auth/register', {
            errors: errors.array(),
            formData: req.body
        });
    }

    try {
        const user = new User({
            username: req.body.username,
            email: req.body.email,
            password: req.body.password
        });

        await user.save();
        res.redirect('/auth/login');
    } catch (error) {
        let errorMsg = 'Registration failed';
        if (error.code === 11000) { // Duplicate key error
            errorMsg = 'Username or email already exists';
        }
        res.render('auth/register', {
            errors: [{ msg: errorMsg }],
            formData: req.body
        });
    }
});

// Login form
router.get('/login', (req, res) => {
    res.render('auth/login');
});

// Login user
router.post('/login', [
    body('username').notEmpty().withMessage('Username is required'),
    body('password').notEmpty().withMessage('Password is required')
], async (req, res) => {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
        return res.render('auth/login', {
            errors: errors.array(),
            formData: req.body
        });
    }

    try {
        const user = await User.findOne({
            $or: [
                { username: req.body.username },
                { email: req.body.username }
            ]
        });

        if (!user || !(await user.correctPassword(req.body.password, user.password))) {
            return res.render('auth/login', {
                errors: [{ msg: 'Invalid credentials' }],
                formData: req.body
            });
        }

        req.session.user = {
            id: user._id,
            username: user.username,
            email: user.email
        };

        res.redirect('/');
    } catch (error) {
        res.render('auth/login', {
            errors: [{ msg: 'Login failed' }],
            formData: req.body
        });
    }
});

// Logout
router.post('/logout', (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            return res.redirect('/');
        }
        res.redirect('/');
    });
});


module.exports = router;