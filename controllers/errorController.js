const AppError = require("../utils/appError");

const handleCastErrorDB = (err) => {
    const message = `Invalid ${err.path}: ${err.value}.`;
    return new AppError(message, 400);
};

const handleDuplicateFieldDB = (err) => {
    // RegularExpression (RegEx)
    // Example: errmsg: "E11000 duplicate key error collection: natours.tours index: name_1 dup key: { : \"The Forest Hiker\" }"
    // This code will get the "The Forest Hiker"
    // .match still works but errmsg property no longer exist in MongodDB
    // const value = err.errmsg.match(/(["'])(\\?.)*?\1/);
    // console.log(value);

    const message = `Duplicate field value: ${err.keyValue.name}. Please use another value!`;
    return new AppError(message, 400);
};

const handleJWTError = () => new AppError('Invalid token. Please log in again!', 401);

const handleJWTExpiredError = () => new AppError('Your token has expired! Please log in again!', 401);

// We need the res object cuz we will use that to send our actual response.
const sendErrorDev = (err, res) => {
    res.status(err.statusCode).json({
        status: err.status,
        error: err,
        message: err.message,
        stack: err.stack
    });
};

const handleValidationErroDB = err => {
    // An array of all error messages.
    const errors = Object.values(err.errors).map(el => el.message);

    const message = `Invalid input data. ${errors.join('. ')}`;
    return new AppError(message, 400);
};

const sendErrorProd = (err, res) => {
    // Operational, trusted error: send message to the client
    if (err.isOperational) {
        res.status(err.statusCode).json({
            status: err.status,
            message: err.message
        });

        // Programming or other uknown error: don't want to leak the details to the client. 
        // Only send details to the developers.
    } else {
        // 1) Log error
        console.error('ERROR 💥', err);


        // 2) Send generic message - Sending NON-OPERATIONAL ERROR
        res.status(500).json({
            status: 'error',
            message: 'Something went very wrong!'
        });
    }
};

module.exports = (err, req, res, next) => {
    // err.stack will show us where the error has happened.
    // console.log(err.stack);

    err.statusCode = err.statusCode || 500; // 500 means internal server error
    err.status = err.status || 'error';

    if (process.env.NODE_ENV === 'development') sendErrorDev(err, res);
    if (process.env.NODE_ENV === 'production') {
        // Correction to the course: we separately include err.name cuz it is the constructor of CastError that creates the name property
        let error = { ...err, name: err.name }; // Destructuring

        // CastError and ValidationError is created by Mongoose.

        // CastError will come from example: we update a tour with invalid ratingsAverage or difficulty, etc.
        if (error.name === 'CastError') error = handleCastErrorDB(error); //we put DB cuz CastError is from mongoDB.

        if (error.code === 11000) error = handleDuplicateFieldDB(error);

        if (error.name === 'ValidationError') error = handleValidationErroDB(error);

        if (error.name === 'JsonWebTokenError') error = handleJWTError();

        if (error.name ==='TokenExpiredError') error = handleJWTExpiredError();

        sendErrorProd(error, res);
    };

    // NOTE: Can be further improved by error severity, email abilities, etc.
}