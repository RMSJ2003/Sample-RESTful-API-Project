const Review = require('../models/reviewModel');
// const catchAsync = require('../utils/catchAsync');
const factory = require('./handlerFactory');

exports.setTourUserIds = (req, res, next) => {
    // ALLOW NESTED ROUTES
    // If we didn't specify in the body the tour id then we want to defined that as the one comming from the URL (params)
    if (!req.body.tour) req.body.tour = req.params.tourId;
    // Same for the user
    if (!req.body.user) req.body.user = req.user.id; // Remember that we got the req.user from the protect middleware.

    next();
};

// From this:
/*
exports.getAllReviews = catchAsync(async (req, res, next) => {
    // Checking if there is the tour id, if there is then we are only going to search for reviews where
    // the tour is equal to the that tour id
    let filter = {};
    if (req.params.tourId) filter = { tour: req.params.tourId }; // If the filter is empty then the URL is for Get All Reviews
    // Otherwise, it is for Checking the reviews of a certain tour (tour id is specified)

    const reviews = await Review.find(filter);

    res.status(200).json({
        status: 'success',
        results: reviews.length,
        data: { reviews }
    })
});
*/
// To this:
exports.getAllReviews = factory.getAll(Review); // with query string {{URL}}api/v1/reviews?rating=3 can now work

exports.getReview = factory.getOne(Review);

exports.createReview = factory.createOne(Review);

exports.updateReview = factory.updateOne(Review);

exports.deleteReview = factory.deleteOne(Review);
