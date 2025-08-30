class APIFeatures {
    constructor(query, queryString) {
        this.query = query;
        this.queryString = queryString;
    }

    filter() {
        // validating queries entered by user.
        const queryObj = { ...this.queryString };
        const excludedFields = ['page', 'sort', 'limit', 'fields']; // we need these elements.

        // this will modify queryObj and delete all elements that are the same with el
        excludedFields.forEach(el => delete queryObj[el]);

        // 1B) Advanced Filtering
        // replacing operators gte, gt, lte, or lt with it but starts with $
        let queryStr = JSON.stringify(queryObj);
        // we added backslash b cuz we only want to match the exact gte, etc. 
        // we don't want to match a word that contains gte, etc.
        // we added g in the end cuz we want to it to happen multiple times so if we have many operators
        // then it will replace all of them.
        queryStr = queryStr.replace(/\b(gte|gt|lte|lt)\b/g, match => `$${match}`);
        console.log(JSON.parse(queryStr));

        // find (filtered) - 1st way
        // const tours = await Tour.find({
        //     duration: 5,
        //     difficulty: 'easy'
        // });
        // 2nd way
        // const tours = await Tour.find()
        //     .where('duration')
        //     .lt(5)
        //     .where('difficulty')
        //     .equals('easy');

        // Advanced Filtering in mongoDB (lt, gt, etc.)
        // { difficulty: 'easy', duration: { $gte: 5  }}

        // In the URL we add [gte] like this: 127.0.0.1:3000/api/v1/tours?duration[gte]=5&difficulty=easy&page=2&sort=1&limit=10
        this.query = this.query.find(JSON.parse(queryStr));
        // let query = Tour.find(JSON.parse(queryStr));

        return this; // return this object so we can chain other methods
    }

    sort() {
        if (this.queryString.sort) {
            // this.queryString.sort will return an array if user typed this in the request: 127.0.0.1:3000/api/v1/tours?sort=duration&sort=price
            // which is not good cuz in the next code (sortBy) we will split the value by ',' and it will not work with an array
            console.log(this.queryString.sort);
             

            // Returns an array of field names from URL sort values (?sort=price,ratingsAverage)
            const sortBy = this.queryString.sort.split(',').join(' ');
            // console.log(sortBy);

            this.query = this.query.sort(sortBy);

            // Sorting with 2nd criteria (incase at least 2 documents have same values)
            // example: sort('price ratingsAverage') if the URL is 127.0.0.1:3000/api/v1/tours?sort=price,ratingsAverage
            // Inverting sort in the URL: 127.0.0.1:3000/api/v1/tours?sort=-price,-ratingsAverage
        } else {
            // Even when the user don't use sorts we still sort it by -createdAt
            this.query = this.query.sort('-createdAt');
        }
        return this;
    }

    limitingFields() {
        if (this.queryString.fields) {
            const fields = this.queryString.fields.split(',').join(' ');

            // Projecting
            this.query = this.query.select(fields);
        } else {
            // MongoDB documents always have __v field as response. So we will exclude them to our response.
            // By doing this (we put - symbol)
            this.query = this.query.select('-__v');

            // If the URL is like this: 127.0.0.1:3000/api/v1/tours?fields=-name,-duration
            // Then we will respond all tours except for name and duration field
        }
        return this;
    }

    paginate() {
        const page = this.queryString.page * 1; // converts string number (e.g. '2') to integer
        const limit = this.queryString.limit * 1 || 100;
        const skip = (page - 1) * limit

        // page=2$limit=10, 1-10 page 1, 11-20 page 2, 21-30 page 3...
        // .skip(<number of docs to skip>)
        // Example: when page=2 from query then we will .skip(10)
        this.query = this.query.skip(skip).limit(limit);

        return this;
    }
}

module.exports = APIFeatures;