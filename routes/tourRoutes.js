const express = require('express');
const tourController = require('../controllers/tourController');
const authController = require('../controllers/authController');
const reviewRouter = require('./../routes/reviewRoutes');

const router = express.Router();

// Param Middleware - a middleware that runs for certain parameter
// .param(<certain param>, <middleware function>)
// val arg is the value of the certain param
// router.param('id', tourController.checkID);


// This is how posting a reviw on a specific tour looks like. The 234 something is the ID of the tour. JUST TO SHOWCASE
// This wll be imlpemented in the tourRoutes at first so you can check it out in there

// NESTED ROUTE - cuz reviews is a child of tours. We called it nested cuz its purpose is to access the reviews resource
// on the tour's resource
// POST /tour/23454fdfsa/reviews

// To get a reviews from a specific tour
// GET /tour/23454fdfsa/reviews

// To get a specific review from a a tour - the last 232 something is the ID of the review
// GET /tour/23454fdfsa/reviews/2323dasfsa

// This don't really belong to the tourRouter so this is not ideal, we will use merge param instead.
// We will import review router (as you can see in the top)
/*
router
    .route('/:tourId/reviews')
    .post(
        authController.protect,
        authController.restrictTo('user'),
        reviewController.createReview
    );
*/

// This router should use the review router it case it ever encounters a route like this (specifid in '' below in .use).
// Keep in mind that a router itself is really just a middleware.
// This is just basically MOUNTING A ROUTER, just like what we did in the app.js
// The problem is that the reviewtouer don't have access to the :tourId parameter so we now we need to enable the reviewRotuer
// to actually get access to it as well (we will use merge params in the reviewRouter).
router.use('/:tourId/reviews', reviewRouter);

router
    .route('/top-5-cheap')
    // Before getAllTours we need aliasTopTours middleware function
    .get(tourController.aliasTopTours, tourController.getAllTours)

router
    .route('/tour-stats')
    .get(tourController.getTourStats);

router
    .route('/monthly-plan/:year')
    .get(
        authController.protect,
        authController.restrictTo('admin', 'lead-guide', 'guide'),
        tourController.getMonthlyPlan
    );

router
    .route('/')
    // We don't need to protect the GET requests for tour because our purpose is to expose them (only for GET requests)
    // So other websites can use our API requests as well so we will not use authController.protect anymore
    // But the EDIT , delete or creating tours should be only accessed by admins or lead guides (no normal guides, just lead guides)
    .get(tourController.getAllTours)
    // Chained middleware functions
    // .post(tourController.checkBody, tourController.createTour);
    .post(
        authController.protect,
        authController.restrictTo('admin', 'lead-guide'),
        tourController.createTour
    );


router
    .route('/:id')
    .get(tourController.getTour)
    .patch(
        authController.protect,
        authController.restrictTo('admin', 'lead-guide'),
        tourController.updateTour
    )
    // Check if the user is actually logged in ->
    // Check authorization of the user (if user is authorized for certain routes) ->
    // actually delete tour
    .delete(
        authController.protect,
        authController.restrictTo('admin', 'lead-guide'),
        tourController.deleteTour
    );

module.exports = router;
