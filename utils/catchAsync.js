// The goal of this function is to catch async errors.
// The parameter is a function.
module.exports = fn => {
    return (req, res, next) => {
        // This is same
        // fn(req, res, next).catch(err => next(err));
        // as this
        fn(req, res, next).catch(next); //.catch(next) will call our error handling middleware.

    }
};