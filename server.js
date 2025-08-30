const mongoose = require('mongoose');

// These 2 lines of code should be in the top cuz app can only access dotenv if it is already configured.
const dotenv = require('dotenv');

// To fix uncaught exception - SIMILAR TO FIXING UNHANDLED PROMISE REJECTIONS
// THIS CODE SHOULD BE ON THE TOP BEFORE CODES THAT WILL TRIGGER THIS EVENT. Otherwise it won't trigger this.
process.on('uncaughtException', err => {
  console.error('UNCAUGHT EXCEPTION! 💥 Shutting down...');
  console.error(err.name, err.message);

  // We don't need this cuz these uncaughtExceptions don't happen asynchronously
  // server.close(() => {
  //   process.exit(1);
  // });
  // We just go straight crash the application.
  process.exit(1);
});

// This only happen once, other files can access the env variables cuz we are in the same process.
dotenv.config({ path: './config.env' });

const DB = process.env.DATABASE.replace(
  '<PASSWORD>',
  process.env.DATABASE_PASSWORD
);

/* This code is replaced by the code below cuz this can't trigger the event of unhandled promise rejections.
main().catch((err) => console.log(err));

async function main() {
  await mongoose
    .connect(DB, {
      // Don't worry about these as these are just to solve the deprecation warnings.
      useUnifiedTopology: true,
      useNewUrlParser: true,
    });
  // Errors outside express: unhandled promise rejections - SOLUTION (globally handling them)
  // Example when database password in config.env file is not correct.
  // This is not the right way of handling unhandled promise rejections
  // .catch(err => console.log('ERROR'));

  console.log('DB connection successful!');
}
*/

// We use this instead
mongoose
  .connect(DB, {
    useNewUrlParser: true,
    useCreateIndex: true,
    useFindAndModify: false,
    useUnifiedTopology: true,
    useNewUrlParser: true
  })
  .then(() => console.log('DB connection successful!'));

const app = require('./app');

// We will have more code in this file. Codes that aren't related to express but
// still relates to the app like database configurations, error handling, env variables, etc.
// All that will live in the server.js

// Environment variables
// To declare environment variables type, cross-env NODE_ENV=development X=23 nodemon.js in terminal
// But it's better to create config.env file
// And then add another starter script in the package.json (start:prod and start:dev)
// console.log(process.env);
// console.log(app.get('env'));


const port = process.env.PORT || 3000;
const server = app.listen(port, () => {
  console.log(`App running on port ${port}...`);
});

// In unhandledRejection, crashing the application is OPTIONAL.
process.on('unhandledRejection', err => {
  console.error('UNHANDLED REJECTION! 💥 Shutting down...');
  console.error(err.name, err.message);

  // Close the server first. This will finish all the pending requests and then shut down.
  server.close(() => {
    // paramt = 0 if success and 1 if uncaught exception.
    // The app will crash due to the process.exit which is destructive to currently running or pending requests which is a problem.
    // The solution is to first close the server and only then we shut down the application.
    process.exit(1);
  });
});

// In uncaughtException, crashing the application is NEEDED cuz after uncaughtException the node process is in unclean state.
// The process needs to be terminated and be restarted. In production we should have tool to restart the application after
// crashing and many hosting services already do that. 

// Example of uncaught exception
// Code that will trigger errors should be after the event handler.
// Try to put this in app.js - and it will still trigger the uncaughtException event handler
// console.log(x);

// NOTE: In nodejs, it's not a good practice to blindly rely on unhandledRejection and uncaughtException handler
// Ideally, erros should really be handled right where they occur e.g. db connection problem, we need to add catch handler there.
// 

// TEST
