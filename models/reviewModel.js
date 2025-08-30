// review / rating / createdAt / ref to tour / ref to user 

const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
    review: {
        type: String,
        required: [true, 'A tour must have review'],
    },
    rating: {
        type: Number,
        min: 1,
        max: 5
    },
    createdAt: {
        type: Date,
        default: Date.now
    },
    tour: {
        type: mongoose.Schema.ObjectId,
        ref: 'Tour',
        required: [true, 'Review must belong to a tour.']
    },
    user: {
        type: mongoose.Schema.ObjectId,
        ref: 'User',
        required: [true, 'Review must belong to a user.']
    }
}, {
    // Options
    // When we get data to JSON/Object then virtuals (properties) will also be outputed

    toJSON: { virtuals: true },
    toObject: { virtuals: true },
});

reviewSchema.pre(/^find/, function (next) {
    // The problem with parent referencing in review is that how can we access reviews on the tours.
    // We only make the reviews point to the tour but tour don't point to the reviews. (The tours don't know their reviews)
    // Let's say I queried for a specific tour and then how will I get access to all the reviews for that tour?
    // Solution is "virtual populate", with that, we can actually populate the tours with reviews but we without
    // keeping this array of ID's on the tour. Think of Virtual Populate like a way of keeping that array of reviews ID's
    // on a tour, but without actually persisting it to the database.

    // populate the tour  and user  with their corresponding details (selected properties only as specified in the code).
    // populating can increase req duration especially when scaled
    // this
    //     .populate({ path: 'tour', select: 'name' })
    //     .populate({ path: 'user', select: 'name photo'});

    // We only need the user's details not the tour's details that's why we commented the previous code
    // With this, we can ony see the IDs of the tour instead of their 
    this.populate({ path: 'user', select: 'name photo'});

    next();
});

const Review = mongoose.model('Review', reviewSchema);

module.exports = Review;

// This is how posting a reviw on a specific tour looks like. The 234 something is the ID of the tour. JUST TO SHOWCASE
// This wll be imlpemented in the tourRoutes at first so you can check it out in there

// NESTED ROUTE - cuz reviews is a child of tours. We called it nested cuz its purpose is to access the reviews resource
// on the tour's resource
// POST /tour/23454fdfsa/reviews

// To get a reviews from a specific tour
// GET /tour/23454fdfsa/reviews

// To get a specific review from a a tour - the last 232 something is the ID of the review
// GET /tour/23454fdfsa/reviews/2323dasfsa