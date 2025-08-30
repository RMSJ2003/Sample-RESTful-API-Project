const crypto = require('crypto');
const { promisify } = require('util'); // util is built-in. We will only get the promisify from util so we destructured it.
// jwt = json web token
const jwt = require('jsonwebtoken');
const User = require('../models/userModel');
const catchAsync = require('../utils/catchAsync');
const AppError = require('../utils/appError');
const sendEmail = require('../utils/email');

// Creating a token
const signToken = id => {
    // .sign(<payload>, <secret>, <options>)
    return jwt.sign({ id }, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRES_IN
    });
}

const createSendToken = (user, statusCode, res) => {
    const token = signToken(user._id);

    const cookieOptions = {
        // converting the jwt_cookie_expires_in into a ms (this is 90days)
        expires: new Date(Date.now() + process.env.JWT_COOKIE_EXPIRES_IN * 24 * 60 * 60 * 100),
        httpOnly: true // The cookie can't be access or modified in anyway by the browser (important for xss attacks)
    };

    // If start the project as a production then add this property
    if (process.env.NODE_ENV === 'production') cookieOptions.secure = true; // true means cookie will only be sent into an encrypted connection (https)

    res.cookie('jwt', token, cookieOptions);

    // Since the password of user shows up in the json (in data) we set it to undefined
    // The password shows up even the select property in the schema is false. It  shows up only in the creation but 
    // this is the solution btw (removing the password): 
    user.password = undefined;

    res.status(statusCode).json({
        status: 'success',
        token,
        data: {
            user
        }
    });

};

// We can't really replace signup function with factory.createOne cuz the functionality is different (factory is too generic)
exports.signup = catchAsync(async (req, res, next) => {
    // This is bad for security
    // const newUser = await User.create(req.body);
    // Do this instead. What this does is we only allow the data
    // that we actually need to be put in the new user. So user 
    // can't manually input a role in the new user (they could set their role to admin)
    // same for photo

    const newUser = await User.create({
        name: req.body.name,
        email: req.body.email,
        password: req.body.password,
        passwordConfirm: req.body.passwordConfirm,

        // Just to test userSchema.methods.changedPasswordAfter from the userModel
        // Basically when the user logged in and changed his password - The token will be unverified.
        // passwordChangedAt: req.body.passwordChangedAt

        role: req.body.role
    });

    // Instead of this
    /*
    const token = signToken(newUser._id);
    res.status(201).json({
        status: 'success',
        // debug jwt token in jwt.io
        // That could be unverified cuz we added expires in and issued at is a built-in? when we create a token
        // Just remove iat (issued at) and exp (expires in) properties from jwt.io after decoding
        // then it will be verified
        token,
        data: {
            user: newUser
        }
    });
    */
    // We do this, for reusability (same for other middleware functions in this file that uses the commented code)
    createSendToken(newUser, 201, res);
});


exports.login = catchAsync(async (req, res, next) => {
    const { email, password } = req.body;

    // 1) Check if email and password exists
    if (!email || !password) {
        // After calling the next, we want the login function to finish right away
        // Cuz this is an error
        return next(new AppError('Please provide email and password!', 400));
    }

    // 2) Check if the user exists && password is correct
    // If we want a field (password) that select property set to false (in schema)
    // we add .select(+<name of field>)
    const user = await User.findOne({ email }).select('+password');

    // user is an object .correctPassword is in the userModel.js (check for details)
    if (!user || !await user.correctPassword(password, user.password)) {
        // 401 = unauthorized
        return next(new AppError('Incorrect email or password', 401));
    }

    // 3) If everything is ok, send the token to client

    createSendToken(user, 200, res);
});

exports.protect = catchAsync(async (req, res, next) => {
    // 1) Getting token and check if it exists (read NOTE ON SENDING TOKEN IN HEADER comment in app.js)
    let token;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        token = req.headers.authorization.split(' ')[1]; // Getting the value of token
    }
    // console.log(token);

    // To test this, try removing the authorization in the header (try in postman)
    if (!token) return next(new AppError('Your are not logged in! Please log in to get access.', 401)); // 401 means unauthorized

    // 2) Validate the token (Verification token)
    // The payload in this case is the ID.

    // Decoding the token
    // Promisifying .verify function 
    // The promisify(jwt.verify) part will promisify the jwt.verify
    // The (token, process.env.JWT_SECRET) part will call the promisified jwt.verify
    const decoded = await promisify(jwt.verify)(token, process.env.JWT_SECRET);
    // console.log(decoded);

    // 3) Check if user still exists
    // This is why we have the id in the payload. 
    const currentUser = await User.findById(decoded.id);

    if (!currentUser) return next(new AppError('The user belonging to this token does no longer exist.', 401));

    // 4) Check if user changed password after the JWT (token) was issued
    if (currentUser.changedPasswordAfter(decoded.iat))
        return next(new AppError('User recently changed password! Please log in again.', 401));

    // Grant access to the protected route.
    req.user = currentUser;
    next();
});

//NOTE:  Authorization - Authorizing only certain types of users to perform certain actions (CRUD? yeah).

// Restrict certain routes - Authorized users only
// Since we can't pass arguments in middleware function so we just do this (returns a middleware function from a function with ...roles):
exports.restrictTo = (...roles) => {
    return (req, res, next) => {
        // roles is an array: ['admin', 'lead-guide']. if roles='user'then it's not included in the roles
        if (!roles.includes(req.user.role)) // req.user is created at .protect function
            return next(new AppError('You do not have permission to perform this action', 403)); //403 = forbidden

        next();
    }
};

// First Step: Pasword Reset functionality
// Will receive the email address
exports.forgotPassword = catchAsync(async (req, res, next) => {
    // 1) Get user based on POSTED email
    const user = await User.findOne({ email: req.body.email });

    // 2) Generate the random token
    const resetToken = user.createPasswordResetToken();

    // This will not work cuz we didn't specify the required fields in the body (in postman)
    // await user.save();
    // So we do this instead:

    // We edited certain values from the user doc using the createPasswordResetToken function.
    await user.save({ validateBeforeSave: false }); // this will deactivate all the validators in the schema

    // 3) Send it back as an email
    // req.protocol is https/http
    const resetURL = `${req.protocol}://${req.get('host')}/api/v1/users/resetPassword/${resetToken}`; // In here we will send the original reset token, not the encrypted one

    const message = `Forgot your password? Submit a PATCH request with your new password and passwordConfirm to: ${resetURL}\n
    If you didn't forget your password, please ignore this email!`;

    try {
        await sendEmail({
            email: user.email,
            subject: 'Your password reset token (valid for 10 minutes)',
            message
        });

        // We can't send the resetToken here it's dangerous - anyone can see it
        // We send it via email cuz email is safe
        res.status(200).json({
            status: 'success',
            message: 'Token sent to email!'
        });
    } catch (err) {
        user.passwordResetToken = undefined;
        user.passwordResetExpires = undefined;
        await user.save({ validateBeforeSave: false });

        return next(new AppError('There was an error sending an email. Try again later!', 500));
    }
});

// Second Step: Pasword Reset functionality
// will receive the token as well as the new password
exports.resetPassword = catchAsync(async (req, res, next) => {
    // 1) Get user based on the token 

    // req.params comes from the URL

    const hashedToken = crypto.createHash('sha256').update(req.params.token).digest('hex');

    const user = await User.findOne({ passwordResetToken: hashedToken, passwordResetExpires: { $gt: Date.now() } });

    // 2) If token has not expired, and there is a user, set the new password
    if (!user) next(new AppError('Token is invalid or has expired', 400));
    user.password = req.body.password;
    user.passwordConfirm = req.body.passwordConfirm;

    // We removed the reset fields cuz we already reset the password
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    await user.save(); // we need the validators so we don't turn off the validator 

    // 3) Update changedPasswordAt property for the user


    // 4) Log the user in, send JWT

    createSendToken(user, 200, res);
});

// This only works for logged in users.
exports.updatePassword = catchAsync(async (req, res, next) => {
    // 1) Get user from the collection
    const user = await User.findById(req.user.id).select('+password');

    // 2) Check if POSTED current password is correct
    if (!(await user.correctPassword(req.body.passwordCurrent, user.password))) {
        return next(new AppError('Your current password is wrong.', 401)); //401 means unauthorized
    }

    // 3) If so, update password
    user.password = req.body.password;
    user.passwordConfirm = req.body.passwordConfirm;

    await user.save();

    // Why we didn't do User.findByIdAndUpdate? Cuz for 2 reasons: the validators in schema will not work and
    // the pre.save middlewares in the model will not work too



    // 4) Log in user, send JWT
    createSendToken(user, 200, res);

});