const Tour = require('../models/tourModel');
// const APIFeatures = require('../utils/apiFeatures');
const catchAsync = require('../utils/catchAsync');
const AppError = require('../utils/appError');
const factory = require('./handlerFactory');

// NOTE:
// We will not have any authorization or authentication in any GET Tour requests
// Because this is what we are showing to the world and for other website t0 use our API GET requests 

exports.aliasTopTours = (req, res, next) => {
    // Manipulate the query
    req.query.limit = '5';
    req.query.sort = '-ratingsAverage,price';
    req.query.fields = 'name,price,ratingsAverage,summary,difficulty';
    next();
};


// Using param middleware to check id
// exports.checkID = (req, res, next, val) => {
//     // return statement is a must for middleware functions.
//     console.log(`Tour id is: ${val}`);
//     if (req.params.id * 1 > tours.length) return res.status(404).json({ status: 'fail', message: 'Invalid ID' });
//     next();
// };

// Check if body contains the name and price property
// If not, send back 400 (bad request)
// exports.checkBody = (req, res, next) => {
//     if (!req.body.name || !req.body.price)
//         res.status(400).json({
//             status: 'fail',
//             message: 'no name or price'
//         });
//     next();
// };


// From this: 
/*
// You will notice that we didn't put this code:
// if (!tour) {
//     return next(new AppError('No tour found with that ID', 404));
// }
// in this function because there was no error if this didn't find any record. If 0 records then
// send back 0 record along with 200 statusCode.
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
exports.getAllTours = factory.getAll(Tour);

// From this:
/*
exports.getTour = catchAsync(async (req, res, next) => {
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
// to this:
exports.getTour = factory.getOne(Tour, { path: 'reviews'});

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
exports.createTour = factory.createOne(Tour);


exports.updateTour = factory.updateOne(Tour);

// We used handler factory instead of this. Check the handler factory to check out why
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
// We use this instead (handler factoryh)
// Calling factory.deleteOne(Tour) will return another function which will then will sit here and wait until it is finally called as soon 
// as we hit the correspoding route.
exports.deleteTour = factory.deleteOne(Tour); // The Model parameter from the factory.deleteOne will become the Tour (we passed the Tour to thoe function)

exports.getTourStats = catchAsync(async (req, res, next) => {
    // Aggregation Pipeline
    const stats = await Tour.aggregate([
        {
            // Query
            $match: { ratingsAverage: { $gte: 4.5 } }
        },
        {
            // set _id to the common field of the documents (e.g. '$difficulty', '$ratingsAverage')
            $group: {
                // _id: null, // groupby nothing
                // Actual _id sets to difficulty make return 3 documents cuz we have stats for easy, medium, and difficult.
                // _id: '$difficulty', // groupoby difficulty
                // _id: '$ratingsAverage', // groupby ratingsAverage
                _id: { $toUpper: '$difficulty' }, // makes the difficulty uppercase
                numTours: { $sum: 1 }, // each document 1 will be added to the numTours counter
                numRatings: { $sum: '$ratingsQuantity' },
                avgRating: { $avg: '$ratingsAverage' },
                avgPrice: { $avg: '$price' },
                minPrice: { $min: '$price' },
                maxPrice: { $max: '$price' },
            }
        },
        {
            // Sort with what field/s specified in the $group
            // avgPrice is set to 1 cuz we want it ascending.
            $sort: { avgPrice: 1 }
        },
        // {
        //     // We can repeat stages, we can match again like we do at first.
        //     $match: { _id: { $ne: 'EASY' } }
        // }
    ]);

    res.status(200).json({
        status: 'success',
        data: { stats },
    });

});

exports.getMonthlyPlan = catchAsync(async (req, res, next) => {
    const year = req.params.year * 1; // * 1 to convert it into a number. = 2021

    const plan = await Tour.aggregate([
        {
            // undwind deconstructs an array of fields into multiple documents
            // e.g. undwinding startDates will make a document per element in startDates, each docs will have the 
            // same fields except startDates, each docs will have startDates set to current iteration element from startDates
            $unwind: '$startDates'
        },
        {
            $match: {
                // Between first and last day of the year.
                startDates: {
                    $gte: new Date(`${year}-01-01`),
                    $lte: new Date(`${year}-12-31`)
                }
            }
        },
        {
            $group: {
                // Group by month even docs only have whole date BY THE HELP OF AGGREGATION OPERATORS
                // $month is in a number format
                _id: { $month: '$startDates' },
                numTourStarts: { $sum: 1 }, // how many tours
                tours: { $push: '$name' } // which tours
            }
        },
        {
            // add a field called month that's equal to the value of _id
            $addFields: { month: '$_id' }
        },
        {
            // Project works by setting field names to 0, setting it to 0 will remove the field in the document.
            // If set 1 then it will show up
            $project: {
                _id: 0
            }
        },
        {
            $sort: { numTourStarts: -1 }
        },
        // {
        //     // Limit the number of documents returned
        //     $limit: 6 
        // }
    ]);

    res.status(200).json({
        status: 'success',
        data: { plan },
    });

})