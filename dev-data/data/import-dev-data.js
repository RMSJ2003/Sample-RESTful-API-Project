const fs = require('fs');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const Tour = require('../../models/tourModel');
const Review = require('../../models/reviewModel');
const User = require('../../models/userModel');

dotenv.config({ path: './config.env' });

const DB = process.env.DATABASE.replace(
  '<PASSWORD>',
  process.env.DATABASE_PASSWORD
);

main().catch((err) => console.log(err));

async function main() {
  await mongoose.connect(DB, {
    // Don't worry about these as these are just to solve the deprecation warnings.
    useUnifiedTopology: true,
    useNewUrlParser: true,
  });
  console.log('DB connection successful!');
}

// READ JSON FILE
const tours = JSON.parse(fs.readFileSync(`${__dirname}/tours.json`, 'utf-8'));
const users = JSON.parse(fs.readFileSync(`${__dirname}/tours.json`, 'utf-8'));
const reviews = JSON.parse(fs.readFileSync(`${__dirname}/tours.json`, 'utf-8'));


// IMPORT DATA INTO DB
const importData = async () => {
  try {
    await Tour.create(tours);
    await User.create(users);
    await Review.create(reviews);
    console.log('Data successfully loaded!');
    process.exit();
  } catch (err) {
    console.log(err);
  }
};

// DELETE ALL DATA FROM DB
const deleteData = async () => {
  try {
    // .deleteMany() without arguments will delete all documents
    await Tour.deleteMany();
    await User.deleteMany();
    await Review.deleteMany();
    console.log('Data successfully deleted!');
    process.exit(); // it's like control c in the terminal
  } catch (err) {
    console.log(err);
  }
};

// This will log an array like this:
// *you entered in the terminal: node dev-data/data/import-dev-data.js --import
// [
//   'C:\\Program Files\\nodejs\\node.exe',
//   'D:\\NodeJs Course\\complete-node-bootcamp-master\\4-natours\\start
// er\\dev-data\\data\\import-dev-data.js',
//  '--import'
// ]
console.log(process.argv);

// Example you entered this in the terminal:
// node ./dev-data/data/import-dev-data.js --delete

// Now process.argv[2] can be equal to --delete or --import cuz those 2 strings is from the index 2
if (process.argv[2] === '--import') importData();
if (process.argv[2] === '--delete') deleteData();

