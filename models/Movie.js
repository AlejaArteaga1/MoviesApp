const mongoose = require('mongoose');

// Movie Schema
const movieSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Movie name is required'],
        trim: true
    },
    description: {
        type: String,
        required: [true, 'Description is required'],
        trim: true
    },
    year: {
        type: Number,
        required: [true, 'Release year is required'],
        min: [1888, 'Year must be after 1888'],
        max: [new Date().getFullYear() + 2, 'Year cannot be in the distant future']
    },
    genres: [{
        type: String,
        trim: true
    }],
    rating: {
        type: Number,
        min: [0, 'Rating must be at least 0'],
        max: [10, 'Rating cannot exceed 10'],
        default: 0
    },
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('Movie', movieSchema);