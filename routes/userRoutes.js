const express = require('express');
const userController = require('../controllers/userController');
const authController = require('../controllers/authController');

const router = express.Router();

// The structure is different from tourRoutes.js
// This signup is a special endpoint. It doesn't fit the REST architecture
// cuz the name of the route is signup.
// But we can create endpoints that don't 100% fit the REST philosophy.
router.post('/signup', authController.signup);

router.post('/login', authController.login);

// Password Reset functionality
router.post('/forgotPassword', authController.forgotPassword);
router.patch('/resetPassword/:token', authController.resetPassword); // we used patch cuz we are updating certain fields from doc in this route

// Since authController.protect is used everywhere after this line of code
// We will do something like this:
router.use(authController.protect); // This will protect all the routes after this line of code cuz middleware runs in sequence.
// So we don't have to chain authController.protect middlware before each routes in the codes below
// To test in getMe route, Try to remove the bearer token in the postman in GEt Current User and the getMe route will not work

// We used patch cuz we're manipulating a user document
router.patch('/updateMyPassword',
    authController.updatePassword
);

// authcontroller will get the current logged in user's info INCLUDING ID
// Then userController.getMe will RETRIEVE THE ID
router.get('/me', userController.getMe, userController.getUser)

// Update user info 
router.patch('/updateMe',
    userController.updateMe
);

// 
router.delete('/deleteMe',
    userController.deleteMe
);

// The routes after this line of code will be restricted to only admin
router.use(authController.restrictTo('admin'));

// But these follow the REST philosophy where name of the URL
// has nothing to do with the action that is actually performed.
router
    .route('/')
    .get(userController.getAllUsers)
    .post(userController.createUser);

router
    .route('/:id')
    .get(userController.getUser)
    .patch(userController.updateUser)
    .delete(userController.deleteUser);

module.exports = router;
