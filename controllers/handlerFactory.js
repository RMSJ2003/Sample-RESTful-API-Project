const catchAsync = require('./../utils/catchAsync');
const AppError = require('./../utils/appError');
const APIFeatures = require('../utils/apiFeatures');

///////// DELETE ONE
// The goal here is to basically to create a function which will then return a function
// not only for the tour but for every single model that we have in our application
// and that we might we might have in the future.

// We will pass the content of this function but more generic version
// So from this:
// exports.deleteTour = catchAsync(async (req, res, next) => {
//     const tour = await Tour.findByIdAndDelete(req.params.id);

//     // If there is no tour (tour = null, a falsy value)
//     if (!tour) {
//         // We said return cuz we don't want to continue this getTour function as
//         // there is no tour found.
//         return next(new AppError('No tour found with that ID', 404));
//     }

//     // Simple for learning only - not practical
//     res.status(204).json({
//         status: 'success',
//         data: null
//     });
// });

// To this (more generic version, this now can work on any model): 
exports.deleteOne = Model => catchAsync(async (req, res, next) => {

    const doc = await Model.findByIdAndDelete(req.params.id);

    if (!doc) {
        return next(new AppError('No document found with that ID', 404));
    }

    res.status(204).json({
        status: 'success',
        data: null
    });
});

///////// UPDATE 
// SAMPLE: 
/*
exports.updateTour = catchAsync(async (req, res, next) => {

    // .findByIdAndUpdate() is for patch requests. Cuz it only updates the value/s of specified property/s
    // in the second arg.
    const tour = await Tour.findByIdAndUpdate(req.params.id, req.body, {
        // if new is true then this will return the new document.
        new: true,
        // if this is true then the validators we put in our schema will run again.
        runValidators: true,
    });

    // If there is no tour (tour = null, a falsy value)
    if (!tour) {
        // We said return cuz we don't want to continue this getTour function as
        // there is no tour found.
        return next(new AppError('No tour found with that ID', 404));
    }

    // Simple for learning only - not practical
    res.status(200).json({
        status: 'success',
        data: { tour },
    });

}); */

// ACTUAL 
exports.updateOne = Model => catchAsync(async (req, res, next) => {

    const doc = await Model.findByIdAndUpdate(req.params.id, req.body, {
        new: true,
        runValidators: true,
    });

    if (!doc) {
        return next(new AppError('No document found with that ID', 404));
    }


    res.status(200).json({
        status: 'success',
        data: { doc } // We could give the doc a property name (that's bettter but it is not implemented in the tutorial)
    });

});

////////// CREATE
// From this:
/*
exports.createTour = catchAsync(async (req, res, next) => {
    // Instead of this
    // const newTours = new Tour({});
    // newTour.save();

    // Do this
    const newTour = await Tour.create(req.body);

    // body is the property that is available on the req cuz we used the middleware.
    // Try and set the body of your req in Postman and it will log it in this line of code.
    // console.log(req.body);

    res.status(201).json({
        status: 'success',
        data: { tours: newTour },
    });

    // Try catch block is no longer needed because we have the catchAsync function
    // try {
    //     // Instead of this
    //     // const newTours = new Tour({});
    //     // newTour.save();

    //     // Do this
    //     const newTour = await Tour.create(req.body);

    //     // body is the property that is available on the req cuz we used the middleware.
    //     // Try and set the body of your req in Postman and it will log it in this line of code.
    //     // console.log(req.body);

    //     res.status(201).json({
    //         status: 'success',
    //         data: { tours: newTour },
    //     });
    // } catch (err) {
    //     res.status(400).json({
    //         status: 'fail',
    //         message: err
    //     });
    // }

    // Fictional database - START
    // const newId = tours[tours.length - 1].id + 1;

    // We can also do req.body.id = newId but we didn't want to mutate req.body.
    // This code won't mutate it.
    // const newTour = Object.assign({ id: newId }, req.body);

    // tours.push(newTour);

    // Override
    // fs.writeFile(`${__dirname}/dev-data/data/tours-simple.json`, JSON.stringify(tours), err => {
    //     // 201 means created
    //     res.status(201).json({
    //         status: 'success',
    //         data: { tours: newTour }
    //     });
    // });
    // Fictional database - END
});
*/

// To this:
exports.createOne = Model => catchAsync(async (req, res, next) => {
    const doc = await Model.create(req.body);

    res.status(201).json({
        status: 'success',
        data: { tours: doc },
    });

});

//////////// READ ONE
// From this:
/* 
exports.getOne = (Model, popOptions) => catchAsync(async (req, res, next) => {
    const tour = await Tour.findById(req.params.id).populate('reviews'); // we virtually populate reviews (a virtual field, check tourModel and reviewModel)
    // A problem is that we populated the reviews of the the tour that will be also be populated with users, etc. Basically a chain of populate
    // The solution here is to turn off populating the reviews Iin the reviewModel) with the tours so basically we don't need don't tour's data on each review 

    // is the same as Tour.findOne({ _id: req.params.id })

    // If there is no tour (tour = null, a falsy value)
    if (!tour) {
        // We said return cuz we don't want to continue this getTour function as
        // there is no tour found.
        return next(new AppError('No tour found with that ID', 404));
    }

    res.status(200).json({
        status: 'success',
        data: { tour },
    });


    // logs all the parameters (This logs the id)
    // You could put more variables
    // You can do /tours/:id/:x? for optional variable so user won't need  to specify the value of x
    //   console.log(req.params);

    //   // This will convert a string that looks like a number into a real number.
    //   const id = req.params.id * 1;

    // const tour = tours.find(el => el.id === id);
    // // using the Jsend way
    // res.status(200).json({
    //     status: 'success',
    //     data: {
    //         tour
    //     }
    // });
});
*/
// To this: 
exports.getOne = (Model, popOptions) => catchAsync(async (req, res, next) => {
    // The problem is, in reviewController there is a populate chained.
    // const doc = await Model.findById(req.params.id).populate('reviews'); 

    // This is the solution:
    let query = Model.findById(req.params.id);

    // So if there is a populate options then populate it
    if (popOptions) query = query.populate(popOptions);

    const doc = await query;

    if (!doc) {
        return next(new AppError('No document found with that ID', 404));
    }

    res.status(200).json({
        status: 'success',
        data: doc,
    });

});

/////////// READ ALL
// From this:
/*
exports.getAllTours = catchAsync(async (req, res, next) => {
    // Try adding ?difficulty=easy&duration[gte]=5&price[lt]=1500&limit=5 to the Get All tour URL

    // EXECUTE QUERY
    const features = new APIFeatures(Tour.find(), req.query)
        .filter()
        .sort()
        .limitingFields()
        .paginate();
    // Chaining methods work cuz we return this keyword in the end of every method (so we can chain other methods). 

    const tours = await features.query;

    // 4) SEND RESPONSE
    res.status(200).json({
        status: 'success',
        results: tours.length,
        data: { tours },
    });
    //   console.log(req.requestTime);

    // using the Jsend way
    // res.status(200).json({
    //     status: 'success',
    //     requestedAt: req.requestTime,
    //     // If we are sending an array then it makes sense to also send this
    //     results: tours.length,
    //     // data: { tours: tours }
    //     // is same as
    //     data: { tours }
    // });
});
*/
// To this:
exports.getAll = Model => catchAsync(async (req, res, next) => {

    // To allow for nested GET reviews on tour (hack)
    // Checking if there is the tour id, if there is then we are only going to search for reviews where
    // the tour is equal to the that tour id
    let filter = {};
    if (req.params.tourId) filter = { tour: req.params.tourId }; // If the filter is empty then the URL is for Get All Reviews
    // Otherwise, it is for Checking the reviews of a certain tour (tour id is specified)


    const features = new APIFeatures(Model.find(filter), req.query)
        .filter()
        .sort()
        .limitingFields()
        .paginate();

    const doc = await features.query;


    res.status(200).json({
        status: 'success',
        results: doc.length,
        data: { data: doc },
    });
});

