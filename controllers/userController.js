const User = require('../models/userModel');
const AppError = require('../utils/appError');
const catchAsync = require('../utils/catchAsync');
const factory = require('./handlerFactory');

// ...allowedFields will create an array containing the arguments that we passed in.
const filterObj = (obj, ...allowedFields) => {
    const newObj = {};

    // Object.keys will be looping through an object in javascript and return an array of keys of the object.
    Object.keys(obj).forEach(fieldName => {
        if (allowedFields.includes(fieldName)) newObj[fieldName] = obj[fieldName];
    });

    return newObj;
}

// THESE ARE CALLED HANDLER FUNCTIONS

// We don't have to pass in the ID as a URL parameter. We will pass the current logged in user instead
exports.getMe = (req, res, next) => {
    req.params.id = req.user.id; // There is a authController.protect in the userRoutes so we still have access of ID in req.user
    next();
};

// This updates the currently authenticated user
exports.updateMe = catchAsync(async (req, res, next) => {
    // 1) Create error if user POSTs password data
    if (req.body.password || req.body.passwordConfirm) {
        return next(new AppError(
            'This route is not for password updates. Please use /updateMyPassword',
            400
        ));
        /* Try entering in the body of the request and this if statement will be triggered
            {
             "password": "newpassword",
             "name": "Hoy"
            }
             BUT try Setting the authorization type to "No Auth" from the Authorization tab of /updateMe in Postman
            IT WILL TRIGGER THE authController.protect error cuz look at the userRoutes's updateMe, it has 2 middleware,
            including authController.protect
        */
    }

    // 2) Update user document
    // We could do something like this but this will give us an error: "please confirm your password" (from userModel.js) cuz password confirm is a
    // required field and we didn't specify it in this route
    // const user = await User.findById(req.user.id);
    // user.name = 'Richard';
    // await user.save();
    // Instead, we do this:
    // NOte: we didn't put req.body in the second param of findidandupdate cuz users can simply put the role property set to admin in req.body, etc.
    // Those are not allowed. Instead, the 2nd param should only contains the name and email so we filter the req.body
    const filteredBody = filterObj(req.body, 'name', 'email'); // only keep the name and email 
    const updatedUser = await User.findByIdAndUpdate(req.user.id, filteredBody, {
        new: true, // Setting new to true will make this function return the updated object instead of the old one
        runValidators: true
    });

    res.status(200).json({
        status: 'success',
        data: {
            user: updatedUser
        }
    });
});

exports.createUser = (req, res) => {
    // 500 means internal server error
    res.status(500).json({
        status: 'error',
        message: 'This route is not yet defined! Please use /signup instead.'
    });
};

// We will not actually delete a user from the database. But as long as the user is no longer accessible anywhere
// , then it's still ok to use the http method in userRoutes called deleteMe - parang post deletion ata
exports.deleteMe = catchAsync(async (req, res) => {
    

    await User.findByIdAndUpdate(req.user.id, { active: false });
    // 204 means deleted
    res.status(204).json({
        status: 'success',
        data: null
    });
});

// From this:
/*
exports.getAllUsers = catchAsync(async (req, res, next) => {
    const users = await User.find();

    res.status(200).json({
        status: 'success',
        results: users.length,
        data: { users },
    });
});
*/
// To this:
exports.getAllUsers = factory.getAll(User);

exports.getUser = factory.getOne(User);

// this is also for administrator
// using findbyidandupdate will not run the save middleware
// So do not attempt to change passwords using this updateUser Controller !!!!
exports.updateUser = factory.updateOne(User);

// THIS ONE IS FOR ADMINISTRATOR THIS IS DIFDFERENT FROM THE DELETE CURRENTLY LOGIN USER ROUTE
exports.deleteUser = factory.deleteOne(User);
