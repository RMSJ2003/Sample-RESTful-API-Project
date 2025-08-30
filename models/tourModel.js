const mongoose = require('mongoose');
const slugify = require('slugify'); // Slug will help turn string values to slug: e.g. Test tour -> test-tour
const User = require('./userModel');
// const validator = require('validator'); 

// Validation 
// - Checking if the entered values are in the right format for each field in the schema.
// - Also checks if the required fields are entered.
// - We are doing the validation in the Model part of the application
// - You should turn on the runValidators in update in controller to revalidate the new entries.

// Sanitization
// - Ensures that the inputted data is basically clean and no malicious code being injected in our database or in the application.

// Golden Rule - NEVER ACCEPT USER INPUT UNSANTIZED AND UNVALIDATED.

const tourSchema = new mongoose.Schema({
    // Schema Object
    name: {
        type: String,
        // required is a built-in data validator.
        required: [true, 'A tour must have a name'],
        unique: true,
        // Removes all the whitespace in the beginning and the end of a string.
        trim: true,
        // more validators
        maxlength: [40, 'A tour name must have less or equal 40 characters'],
        minlength: [10, 'A tour name must have more or equal 10 characters'],
        // validator is from the NPM
        // .isAlpha is a function that will check if the value only contains letters (even spaces aren't allowed).
        // validate: [vali  dator.isAlpha, 'Tour name must only contain characters']
    },
    slug: String,
    duration: {
        type: Number,
        required: [true, 'A tour must have a duration']
    },
    maxGroupSize: {
        type: Number,
        required: [true, 'A tour must have a group size']
    },
    difficulty: {
        type: String,
        required: [true, 'A tour must have a difficutly'],
        // Users can only enter easy, medium, and difficult
        // enum only works with strings
        enum: {
            values: ['easy', 'medium', 'difficult'],
            message: 'Difficulty is either: easy, medium, difficult'
        }
    },
    // We didn't put required in these ratings cuz it's not the front-end but back end of our website.
    ratingsAverage: {
        type: Number,
        // Default value
        default: 4.5,
        // min and max also works for dates
        min: [1, 'Rating must be above 1.0'],
        max: [5, 'Rating must be below 5.0'],
    },
    ratingsQuantity: {
        type: Number,
        default: 0
    },
    price: {
        type: Number,
        required: [true, 'A tour must have price']
    },
    priceDiscount: {
        type: Number,
        // Custom validtor: to validate that this field should be lower than price field.
        // Don't use arrow function for this cuz you won't have access to the this variable.
        // You can use arrow function if you don't need the this variable.
        // val is the user input
        validate: {
            validator: function (val) {
                // returns a boolean
                // this keyword points to the document only when we CREATE a new document.  
                // So this function here will not going to work on UPDATE.  
                return val < this.price;
            },
            // This message here also has access to the value, specifically {VALUE}
            // {VALUE} has nothing to do with JS. It's from mongoDB.
            // {VALUE} have the same value as the val from the function parameter.
            message: 'Discount price should ({VALUE}) be below the regular price.'
        }
    },
    summary: {
        type: String,
        // Removes all the whitespace in the beginning and the end of a string.
        trim: true,
        required: [true, 'A tour must have a summary']
    },
    description: {
        type: String,
        trim: true
    },
    imageCover: {
        // Note: storing the whole image in the database is a bad idea.
        // The name of the image
        type: String,
        required: [true, 'A tour must have a cover image']
    },
    images: [String], // An array of string
    createdAt: {
        type: Date,
        default: Date.now(),
        // If you set this to false then createdAt field will not included in reading data
        select: false
    },
    startDates: [Date],
    secretTour: {
        // These object is Schema type options
        type: Boolean,
        default: false // Usually the tours are not secret
    },
    startLocation: {
        // This object here is not for schema type options as we did in previous properties
        // This is object here is really an embedded object/document. 
        // GeoJSON format (needs to specify a couple of properties which also have their own schema type options)
        type: {
            // Schema type options
            type: String,
            default: 'Point', // can be 'polygons', 'lines', etc. 'Point' is the default
            enum: ['Point'] // we specify an array of all possible options that this field can take. (only 'point' in this case)
        },
        coordinates: [Number], // An array of Number, First element is lng, 2nd is lat
        address: String,
        description: String
    },
    locations: [ // locations contains an array of objects
        {
            type: {
                type: String,
                default: 'Point',
                enum: ['Point']
            },
            coordinates: [Number],
            address: String,
            description: String,
            day: Number
        }
    ],
    guides: [ // Referencing (embedded documents)
        {
            type: mongoose.Schema.ObjectId,
            ref: 'User'
        }
    ],
    // We don't need this, cuz we will use Virtual Populate (view reviewModel.js and below this code)
    // reviews: [
    //     {
    //         type: mongoose.Schema.ObjectId,
    //         ref: 'Review'
    //     }
    // ]
}, {
    // Options
    // When we get data to JSON/Object then virtuals (properties) will also be outputed
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
});


// Virtual Properties - This will not persisted in the database but it is going to be there if we get the data.
// We chained .get (getter) cuz durationWeeks virtual property here will be created each time we get data out of the database.
// You shouldn't pass arrow function in the getter but regular function. Cuz arrow function can't use the this keyword.
tourSchema.virtual('durationWeeks').get(function () {
    // 1 week is 7 days, makes sense.
    // The this keyword is pointing to the current document (duration field)
    return this.duration / 7;
});

// Virtual Populate
tourSchema.virtual('reviews', {
    ref: 'Review',
    foreignField: 'tour', // The name of the field in the review model so the ID of the tour will be stored in that field. 
    localField: '_id' // _id which is how it's actually called in the local model, is called 'tour' in the foreign model.
    // This is how we connect these two models (review and tour) together 
});

// MongoDB middleware happens between saving command, actual saving, and after saving 

// DOCUMENT MIDDLEWARE: runs before .save() and .create() EXCEPT .insertMany()
// .pre is pre-middleware that will run before the actual event which is set to save.
tourSchema.pre('save', function (next) {
    // this is the currently processed document.
    // console.log(this);
    this.slug = slugify(this.name, { lower: true });
    next(); // just like express this is required, this will call the next middlware in the stack
});



// Responsible for inserting embedded documents
// tourSchema.pre('save', async function(next) {
//     const guidesPromises = await this.guides.map(async id => User.findById(id));     
//     this.guides = await Promise.all(guidesPromises); // override ids with arrays of user documents  

//     next();
// });

// tourSchema.pre('save', function (next) {
//     console.log('Will save document...');
//     next();
// });

// // The doc is the document that was just saved in database.
// tourSchema.post('save', function (doc, next) {
//     console.log(doc);
//     next();
// });

// QUERY MIDDLEWARE
// Take note that find is not the same as findOne so this middleware only works for find
// So what we do is to use expression in the first arg. All strings that starts with find will trigger the function
tourSchema.pre(/^find/, function (next) {
    // tourSchema.pre('find', function (next) {
    // The this keyword is the query object
    // Documents with secretTour set to true will be filter out by this filter object inside .find()
    this.find({ secretTour: { $ne: true } });

    // We put start cuz we want to know when exactly middleware is created
    // Then we will use this again in the post query middleware to know how long it takes to execute the whole query.
    this.start = Date.now();

    next();
});

tourSchema.pre(/^find/, function (next) {
    // in query middleware, the this keyword points to the current document

    // .populate() will create a new query
    // -__v -passwordChangedAt will exclude __v and passwordChangedAt
    // with populate, guides array will be filled up by actual data.
    this.populate({ path: 'guides', select: '-__v -passwordChangedAt' });
    // populate will transform guides: [ userids] into guides: [ user details (id refs)]


    next();
});

tourSchema.post(/^find/, function (docs, next) {
    // know how long it takes to execute the whole query.
    console.log(`Query took ${Date.now() - this.start} milliseconds!`);
    // console.log(docs);
    next();
});


// AGGREGATION MIDDLEWARE
// In Query middleware, secret tour is still included in the aggregation like group, 
// tour secrets will still be included in calculations
// The solution is exclude tour secrets from aggregation too by the help of AGGREGATION MIDDLEWARE.
// Sure we can also exclude them in aggregation alone but DRY principle and we might forget to put secretTour = false
tourSchema.pre('aggregate', function (next) {
    // Adding additional aggregation to the aggregation that was used to filter out the secret tours. AND ALSO REMOVE
    // THEM FROM THE AGGREGATION SO THEY WON'T BE INCLUDED IN THE CALCULATIONS.
    // .unshift() let's you add in the beginning of the array. Standard JS array method.
    this.pipeline().unshift({ $match: { secretTour: { $ne: true } } });

    // The this keyword points to the aggregation object.
    // The this.pipeline() points to the pipeline array that was used to aggregate.
    // Now you will here the new aggregation stage that you added (pipline.unshift match above)
    console.log(this);
    next();
});

const Tour = mongoose.model('Tour', tourSchema);

module.exports = Tour;