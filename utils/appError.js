
// Error is a built-in class.
// AppError class will ONLY HANDLE OPERATIONAL ERRORS, NOT PROGRAMMING ERRORS   
class AppError extends Error{
    constructor (message, statusCode) {
        // We passed in the message cuz it is the only parameter that the built-in error accepts.   
        super(message);

        this.statusCode = statusCode;

        // Converting the statusCode into string to check if it starts with 4.
        // Then if it starts with 4 then it is a fail otherwise it's an error.
        this.status =  `${statusCode}`.startsWith('4') ? 'fail' : 'error';

        // All the error that we create ourselves is operational errors.
        // We don't want to send programming errors to our clients.
        this.isOperational = true;

        // When an error occured, we don't want AppError to be involved in the stack track(trace)
        // So we write this code. This will exclude this object (and class?) in the stack trace.
        // First param = is the object, Second param = is the AppError class itself.
        Error.captureStackTrace(this, this.constructor);
    }
}   

module.exports = AppError;      