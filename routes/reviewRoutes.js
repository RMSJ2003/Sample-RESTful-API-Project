const express = require('express');
const reviewController = require('../controllers/reviewController');
const authController = require('../controllers/authController');


const router = express.Router({ mergeParams: true }); // MERGE PARAM
// We need merge param cuz by default, each router only have access to the parameters of their specific routes.
// But in this route, in this URL for the part of the post (look down) there's ofc no tour id. But we still want
// to get access to the tour id what was in the other router (tourRoutes)
// So no matter if we get a route like these:
// POST /tour/23454fdfsa/reviews 
// POST /reviews
// We will get access to the 2345 something in other routes
// They will all end up in the handler below

// Protect the routes after this line of code
router.use(authController.protect);

router
    .route('/')
    .get(reviewController.getAllReviews) // This will also get access to the tourd id as the post request below
    // look here
    .post(
        authController.restrictTo('user'),
        reviewController.setTourUserIds,
        reviewController.createReview
    );

router
    .route('/:id')
    .get(reviewController.getReview)
    .patch(
        authController.restrictTo('user', 'admin'),
        reviewController.updateReview
    )
    .delete(
        authController.restrictTo('user', 'admin'),
        reviewController.deleteReview
    );

module.exports = router; 