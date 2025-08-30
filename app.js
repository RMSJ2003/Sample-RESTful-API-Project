const express = require('express');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit'); // rateLimit is a function which receives an obj or options
const helmet = require('helmet'); // Helmet docs is on github (Helment is a collection of multiple middleweare)
const mongoSanitize = require('express-mongo-sanitize'); 
const xss = require('xss-clean');
const hpp = require('hpp');

const AppError = require('./utils/appError');   
const globalErrorHandler = require('./controllers/errorController');
const tourRouter = require('./routes/tourRoutes');
const userRouter = require('./routes/userRoutes');
const reviewRouter = require('./routes/reviewRoutes');

const app = express();  


// 1) GLOBAL MIDDLEWARES 
// - All middleware applies to all routes that is written after the middleware code.
// - app.use is a middleware

// 1.1) SET SECURITY HTTP HEADERS
// It is best to use this helment NPM in early middleware stack so these headers are really sure to be set.
app.use(helmet()); //helmet() will call a function that will be sitting here until it's called


// 1.2) DEVELOPMENT LOGGING
console.log(process.env.NODE_ENV);
// This morgan('dev') logs something like GET /api/v1/tours 200 4.563 ms - 8618
// in requests
// If NODE_ENV is a development then log requests
if (process.env.NODE_ENV === 'development') app.use(morgan('dev'));

// 1.3) LIMIT REQUEST FROM SAME API
// This limiter that we just declared is basically a middleware function
const limiter = rateLimit({
    // Rule Allow 100 requests from the same IP in one hour
    max: 100, // requests (depends on the application)
    windowMs: 60 * 60 * 1000, // 1h
    // message for when user violates the rule
    message: 'Too many requests from this IP, please try again in an hour!' // It automatically sets the status code to 429 (too many requests)
});

// Try to request, Get All Tours in postman then click the Headers and you will see something like x-ratelimit
// If you restart the server then x-ratelimit-remaining will go back to 100
app.use('/api', limiter); // We specified api in the route cuz we only want to apply limiter in /api

// 1.4) BODY PARSER, READING DATA FROM THE BODY INTO REQ.BODY
// express.json() is the middleware which is a function that modifies the incoming request data.
// It's called middleware cuz it stands between req and res data.
app.use(express.json({
    limit: '10kb' // We set size for body so when the body is over 10kb, it will not be accepted.
}));

// 1.5) DATA SANITIZATION 
// - The perfect place for data sanitization is after the bodyparser, after reading the data and turning it into req.body

// 1.5.1) AGAINST NOSQL QUERY INJECTION
// mongoSanitize() will return a function
// What the middleware does is to look at the req.body, the request query string, and request.params, then filter out all the $ signs and dots.
app.use(mongoSanitize());

// 1.5.2) AGAINST XSS SCRIPTING ATTACKS
app.use(xss()); // This will clean any user input from malicious HTML code. e.g. malicious user inserts some malicious HTML code with some JS
// code attached to it
// Try signup wit this credentials and user info:
// {
//     "name": "<div id='bad-code'>Name</div>",
//     "email": "testxss@gmail.com",
//     "password": "pass1234",
//     "passwordConfirm": "pass1234"
// } and xss-clean will modify it so the malicious code won't work

// Mongoose alone is very good to defend against XSS to prevenet malicious users to insert HTML code in our database. 
// As much as possible, add validtors for your schema 

// 1.5.3) HPP (HTTP Parameter Pollution)
app.use(hpp({
    // whitelist is an array of properties which we allow duplicates in the query string.
    whitelist: [ // NOTE: We could get whitelist's data from the model but to keep the project simple, we manually put it here
        'duration', // e.g. ?duration=5&duration=9
        'ratingsQuantity',
        'ratingsAverage',
        'maxGroupSize',
        'difficulty',
        'price'
    ] 
})); //Prevens parameter pollution. Should be used in the end cuz it clears up the query string
// In apiFeatures.js this.queryString.sort will return an array if user typed this in the request: 127.0.0.1:3000/api/v1/tours?sort=duration&sort=price
// which is not good cuz in the next code (sortBy) we will split the value by ',' and it will not work with an array
// So what hpp does is only take price value cuz it is the last one assigned to sort parameter


// 1.6) Serving Static Files
// - Now try entering http://127.0.0.1:3000/overview.html, it should work!
// all images in that html will make requests. Use morgan and u'll see many of this:
// GET /img/logo-green.png 200 7.473 ms - 19764
app.use(express.static(`${__dirname}/public`));

// TEST MIDDLEWARE - NOT INCLUDED IN THE WEBAPP
app.use((req, res, next) => {
    // Adding our own property to the req object.
    req.requestTime = new Date().toISOString();

    // Error will occur then a request is in process cuz this is a middleware function.
    // When we run this in prod
    // In errorController.js, there is multiple error checking condition and this code
    // is neither CastError, 11000, etc. so it goes straight to sendErrorProd function.]
    // uncomment to test  // console.log(x);

    // NOTE ON SENDING TOKEN IN HEADER: 
    // Set the key to Authorization and value to this format: Bearer <value of token> 
    // console.log(req.headers);

    next();
});

// Mounting Routers
// These routes become the root of the assigned routers
app.use('/api/v1/tours', tourRouter);
app.use('/api/v1/users', userRouter);
app.use('/api/v1/reviews', reviewRouter);


// If req.originalUrl equals to the previus code (either of these):
// /api/v1/tours
// /api/v1/users
// Then app.all('*'something will not be executed. 


// HANDLING OPERATIONAL ERROR
// This should be the last part after all the other routes. 
// Handle ALL http requests (get, post, patch, delete, etc.)
// * stands for everything.
// GLOBAL ERROR HANDLER - Handle all errors
app.all('*', (req, res, next) => {
    // res.status(404).json({
    //     status: 'fail',
    //     // Example, user entered 127.0.0.1:3000/api/tours
    //     // req.orginalUrl will be /api/tours
    //     message: `Can't find ${req.originalUrl} on this server!`
    // });

    // Creating an error with message
    // These error values will then be read by the error handling middleware
    // const err = new Error(`Can't find ${req.originalUrl} on this server!`);
    // err.status = 'fail';
    // err.statusCode = 404;

    // Passing error values to the next. When the next function receives an argument, express will 
    // automatiicaly know that there was an error.
    // This will call the error handling (2nd?) middleware.
    next(new AppError(`Can't find ${req.originalUrl} on this server!`, 404));
});

// Error handling middleware.
app.use(globalErrorHandler);

// Just an example to test if this will trigger the uncaughtException event handler. 
// If you put this in the async function then it will not trigger uncaughtException event handler.
// console.log(x);

module.exports = app;
